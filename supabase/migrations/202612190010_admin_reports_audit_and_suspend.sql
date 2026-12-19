-- ReUseHub Phase 9 — Migration 0010: Admin Moderation, Reports, Audit Logs & User Suspension

-- ---------------------------------------------------------------------------
-- 1. Profile suspension columns
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_suspended_reason_len'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_suspended_reason_len
      check (suspended_reason is null or char_length(suspended_reason) <= 300);
  end if;
end $$;

-- Update guard_profile_update so only privileged context (admin or SECURITY DEFINER RPC)
-- can alter role or suspension columns.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id then
      raise exception 'Cannot change profile id';
    end if;
    if new.role is distinct from old.role then
      raise exception 'Only admins can change profile role';
    end if;
    if new.created_at is distinct from old.created_at then
      raise exception 'Cannot change profile created_at';
    end if;
    if new.is_suspended is distinct from old.is_suspended
      or new.suspended_at is distinct from old.suspended_at
      or new.suspended_reason is distinct from old.suspended_reason
    then
      raise exception 'Only admins can change suspension status';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_profile_update() from public, anon, authenticated;

-- Prevent suspended members from inserting new listings or requests directly via API
create or replace function public.block_suspended_member_action()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if exists (
      select 1
      from public.profiles
      where id = auth.uid()
        and is_suspended = true
    ) then
      raise exception 'Your account is suspended and cannot perform this action';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.block_suspended_member_action() from public, anon, authenticated;

drop trigger if exists trg_block_suspended_item_insert on public.items;
create trigger trg_block_suspended_item_insert
  before insert on public.items
  for each row execute function public.block_suspended_member_action();

drop trigger if exists trg_block_suspended_request_insert on public.requests;
create trigger trg_block_suspended_request_insert
  before insert on public.requests
  for each row execute function public.block_suspended_member_action();

-- ---------------------------------------------------------------------------
-- 2. Table: public.reports
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 10 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 500),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_reports_unique_open_per_user_item
  on public.reports (item_id, reporter_id)
  where status = 'open';

create index if not exists idx_reports_status_created_at
  on public.reports (status, created_at desc);

alter table public.reports enable row level security;

revoke all on table public.reports from anon;
revoke all on table public.reports from authenticated;
grant select, insert, update, delete on table public.reports to authenticated;

drop policy if exists "reports_insert_own_open" on public.reports;
create policy "reports_insert_own_open"
  on public.reports for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and status = 'open'
    and resolved_by is null
    and resolved_at is null
    and resolution_note is null
    and exists (
      select 1
      from public.items i
      where i.id = reports.item_id
        and i.owner_id <> auth.uid()
        and i.status <> 'archived'
    )
    and not exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_suspended = true
    )
  );

drop policy if exists "reports_select_admin_only" on public.reports;
create policy "reports_select_admin_only"
  on public.reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "reports_update_admin_only" on public.reports;
create policy "reports_update_admin_only"
  on public.reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "reports_delete_admin_only" on public.reports;
create policy "reports_delete_admin_only"
  on public.reports for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Table: public.audit_logs (append-only, admin SELECT only)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(trim(action)) between 2 and 64),
  target_type text not null check (target_type in ('item', 'user', 'report')),
  target_id uuid not null,
  summary text not null check (char_length(trim(summary)) between 2 and 300),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.audit_logs (created_at desc);

create index if not exists idx_audit_logs_target
  on public.audit_logs (target_type, target_id);

alter table public.audit_logs enable row level security;

revoke all on table public.audit_logs from anon;
revoke all on table public.audit_logs from authenticated;
grant select on table public.audit_logs to authenticated;

drop policy if exists "audit_logs_select_admin_only" on public.audit_logs;
create policy "audit_logs_select_admin_only"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  raise exception 'Audit logs are immutable and cannot be modified or deleted';
end;
$$;

revoke execute on function public.prevent_audit_log_mutation() from public, anon, authenticated;

drop trigger if exists trg_immutable_audit_logs on public.audit_logs;
create trigger trg_immutable_audit_logs
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------------------------------------------------------------------------
-- 4. Transactional Admin RPCs (all require public.is_admin() + write audit_logs)
-- ---------------------------------------------------------------------------
create or replace function public.admin_archive_item(
  p_item_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_item record;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  if v_clean_reason is not null and char_length(v_clean_reason) > 300 then
    raise exception 'Reason must be 300 characters or fewer';
  end if;

  select * into v_item
  from public.items
  where id = p_item_id
  for update;

  if not found then
    raise exception 'Item not found';
  end if;

  if v_item.status = 'archived' then
    return jsonb_build_object('ok', true, 'item_id', p_item_id, 'status', 'archived', 'already_archived', true);
  end if;

  perform set_config('reusehub.internal_sync', '1', true);

  update public.items
  set status = 'archived'
  where id = p_item_id;

  insert into public.notifications (user_id, type, payload)
  values (
    v_item.owner_id,
    'listing_moderated',
    jsonb_build_object(
      'item_id', v_item.id,
      'item_title', v_item.title,
      'action', 'archived',
      'reason', v_clean_reason
    )
  );

  insert into public.audit_logs (actor_id, action, target_type, target_id, summary, metadata)
  values (
    v_actor,
    'archive_item',
    'item',
    v_item.id,
    left('Archived listing "' || v_item.title || '"' || coalesce(': ' || v_clean_reason, ''), 300),
    jsonb_build_object(
      'item_title', v_item.title,
      'previous_status', v_item.status,
      'owner_id', v_item.owner_id,
      'reason', v_clean_reason
    )
  );

  return jsonb_build_object('ok', true, 'item_id', p_item_id, 'status', 'archived');
end;
$$;

revoke execute on function public.admin_archive_item(uuid, text) from public, anon;
grant execute on function public.admin_archive_item(uuid, text) to authenticated;

create or replace function public.admin_remove_item(
  p_item_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_item record;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_image_paths text[];
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  if v_clean_reason is not null and char_length(v_clean_reason) > 300 then
    raise exception 'Reason must be 300 characters or fewer';
  end if;

  select * into v_item
  from public.items
  where id = p_item_id
  for update;

  if not found then
    raise exception 'Item not found';
  end if;

  select coalesce(array_agg(path), '{}'::text[]) into v_image_paths
  from public.item_images
  where item_id = p_item_id;

  insert into public.notifications (user_id, type, payload)
  values (
    v_item.owner_id,
    'listing_moderated',
    jsonb_build_object(
      'item_title', v_item.title,
      'action', 'removed',
      'reason', v_clean_reason
    )
  );

  insert into public.audit_logs (actor_id, action, target_type, target_id, summary, metadata)
  values (
    v_actor,
    'remove_item',
    'item',
    v_item.id,
    left('Removed listing "' || v_item.title || '"' || coalesce(': ' || v_clean_reason, ''), 300),
    jsonb_build_object(
      'item_title', v_item.title,
      'previous_status', v_item.status,
      'owner_id', v_item.owner_id,
      'reason', v_clean_reason
    )
  );

  delete from public.items where id = p_item_id;

  return jsonb_build_object('ok', true, 'item_id', p_item_id, 'image_paths', v_image_paths);
end;
$$;

revoke execute on function public.admin_remove_item(uuid, text) from public, anon;
grant execute on function public.admin_remove_item(uuid, text) to authenticated;

create or replace function public.admin_set_user_suspended(
  p_user_id uuid,
  p_suspend boolean,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_target record;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  if p_user_id = v_actor then
    raise exception 'Admins cannot suspend or unsuspend their own account';
  end if;

  if v_clean_reason is not null and char_length(v_clean_reason) > 300 then
    raise exception 'Reason must be 300 characters or fewer';
  end if;

  select * into v_target
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'User not found';
  end if;

  if v_target.role = 'admin' and p_suspend then
    raise exception 'Cannot suspend another admin account';
  end if;

  if v_target.is_suspended = p_suspend then
    return jsonb_build_object('ok', true, 'user_id', p_user_id, 'is_suspended', p_suspend, 'unchanged', true);
  end if;

  update public.profiles
  set
    is_suspended = p_suspend,
    suspended_at = case when p_suspend then now() else null end,
    suspended_reason = case when p_suspend then v_clean_reason else null end
  where id = p_user_id;

  insert into public.notifications (user_id, type, payload)
  values (
    p_user_id,
    case when p_suspend then 'account_suspended' else 'account_restored' end,
    jsonb_build_object('reason', v_clean_reason)
  );

  insert into public.audit_logs (actor_id, action, target_type, target_id, summary, metadata)
  values (
    v_actor,
    case when p_suspend then 'suspend_user' else 'unsuspend_user' end,
    'user',
    p_user_id,
    left(
      (case when p_suspend then 'Suspended ' else 'Unsuspended ' end)
      || v_target.full_name
      || coalesce(': ' || v_clean_reason, ''),
      300
    ),
    jsonb_build_object(
      'full_name', v_target.full_name,
      'is_suspended', p_suspend,
      'reason', v_clean_reason
    )
  );

  return jsonb_build_object('ok', true, 'user_id', p_user_id, 'is_suspended', p_suspend);
end;
$$;

revoke execute on function public.admin_set_user_suspended(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_user_suspended(uuid, boolean, text) to authenticated;

create or replace function public.admin_resolve_report(
  p_report_id uuid,
  p_resolution text,
  p_note text default null,
  p_archive_item boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_report record;
  v_item record;
  v_clean_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if v_actor is null or not public.is_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  if p_resolution not in ('resolved', 'dismissed') then
    raise exception 'Invalid report resolution';
  end if;

  if v_clean_note is not null and char_length(v_clean_note) > 500 then
    raise exception 'Resolution note must be 500 characters or fewer';
  end if;

  select * into v_report
  from public.reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'Report not found';
  end if;

  if v_report.status is distinct from 'open' then
    raise exception 'Report is already closed';
  end if;

  select * into v_item
  from public.items
  where id = v_report.item_id
  for update;

  if p_resolution = 'resolved' and p_archive_item and found and v_item.status <> 'archived' then
    perform set_config('reusehub.internal_sync', '1', true);
    update public.items
    set status = 'archived'
    where id = v_item.id;

    insert into public.notifications (user_id, type, payload)
    values (
      v_item.owner_id,
      'listing_moderated',
      jsonb_build_object(
        'item_id', v_item.id,
        'item_title', v_item.title,
        'action', 'archived',
        'reason', v_clean_note
      )
    );
  end if;

  update public.reports
  set
    status = p_resolution,
    resolution_note = v_clean_note,
    resolved_by = v_actor,
    resolved_at = now()
  where id = p_report_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, summary, metadata)
  values (
    v_actor,
    case when p_resolution = 'resolved' then 'resolve_report' else 'dismiss_report' end,
    'report',
    p_report_id,
    left(
      (case when p_resolution = 'resolved' then 'Resolved report on "' else 'Dismissed report on "' end)
      || coalesce(v_item.title, 'item')
      || '"'
      || case when p_resolution = 'resolved' and p_archive_item then ' (listing archived)' else '' end,
      300
    ),
    jsonb_build_object(
      'item_id', v_report.item_id,
      'item_title', coalesce(v_item.title, 'item'),
      'archived_item', (p_resolution = 'resolved' and p_archive_item),
      'note', v_clean_note
    )
  );

  return jsonb_build_object('ok', true, 'report_id', p_report_id, 'status', p_resolution);
end;
$$;

revoke execute on function public.admin_resolve_report(uuid, text, text, boolean) from public, anon;
grant execute on function public.admin_resolve_report(uuid, text, text, boolean) to authenticated;

create or replace function public.get_admin_platform_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  return jsonb_build_object(
    'totalItems', (select count(*)::int from public.items),
    'availableItems', (select count(*)::int from public.items where status = 'available'),
    'reservedItems', (select count(*)::int from public.items where status = 'reserved'),
    'handedOverItems', (select count(*)::int from public.items where status = 'handed_over'),
    'archivedItems', (select count(*)::int from public.items where status = 'archived'),
    'totalUsers', (select count(*)::int from public.profiles),
    'suspendedUsers', (select count(*)::int from public.profiles where is_suspended = true),
    'totalRequests', (select count(*)::int from public.requests),
    'completedHandovers', (select count(*)::int from public.handovers where completed_at is not null),
    'openReports', (select count(*)::int from public.reports where status = 'open'),
    'auditLogCount', (select count(*)::int from public.audit_logs)
  );
end;
$$;

revoke execute on function public.get_admin_platform_stats() from public, anon;
grant execute on function public.get_admin_platform_stats() to authenticated;
