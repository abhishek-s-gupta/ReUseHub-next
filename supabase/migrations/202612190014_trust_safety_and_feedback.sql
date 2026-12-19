-- ReUseHub Phase 16 — Migration 0014: Trust, Safety, Rate Limits & Post-Handover Feedback

-- ---------------------------------------------------------------------------
-- 1. Admin-managed public campus pickup_spots
-- ---------------------------------------------------------------------------
create table if not exists public.pickup_spots (
  id serial primary key,
  name text unique not null check (char_length(trim(name)) between 3 and 80),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.pickup_spots (name) values
  ('Central Library Desk'),
  ('Main Canteen Plaza'),
  ('ECS Department Office'),
  ('Mechanical Lab Block'),
  ('Civil Atrium Bench'),
  ('IDEA Lab Desk')
on conflict (name) do nothing;

alter table public.pickup_spots enable row level security;

revoke all on table public.pickup_spots from anon;
grant select on table public.pickup_spots to authenticated;
grant insert, update, delete on table public.pickup_spots to authenticated;

drop policy if exists "pickup_spots_select_active_or_admin" on public.pickup_spots;
create policy "pickup_spots_select_active_or_admin"
  on public.pickup_spots for select
  to authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "pickup_spots_manage_admin_only" on public.pickup_spots;
create policy "pickup_spots_manage_admin_only"
  on public.pickup_spots for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 2. User flagging columns on public.profiles (admin review)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists flagged_for_review boolean not null default false,
  add column if not exists flag_reason text;

-- ---------------------------------------------------------------------------
-- 3. user_blocks (blocked users cannot request items)
-- ---------------------------------------------------------------------------
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.user_blocks enable row level security;

revoke all on table public.user_blocks from anon;
grant select, insert, delete on table public.user_blocks to authenticated;

drop policy if exists "user_blocks_select_own_or_admin" on public.user_blocks;
create policy "user_blocks_select_own_or_admin"
  on public.user_blocks for select
  to authenticated
  using (blocker_id = auth.uid() or public.is_admin());

drop policy if exists "user_blocks_insert_own" on public.user_blocks;
create policy "user_blocks_insert_own"
  on public.user_blocks for insert
  to authenticated
  with check (blocker_id = auth.uid() and blocked_id <> auth.uid());

drop policy if exists "user_blocks_delete_own" on public.user_blocks;
create policy "user_blocks_delete_own"
  on public.user_blocks for delete
  to authenticated
  using (blocker_id = auth.uid() or public.is_admin());

-- Enforce block check on incoming requests
create or replace function public.block_blocked_user_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id from public.items where id = new.item_id;
  if v_owner_id is not null and exists (
    select 1
    from public.user_blocks
    where (blocker_id = v_owner_id and blocked_id = new.requester_id)
       or (blocker_id = new.requester_id and blocked_id = v_owner_id)
  ) then
    raise exception 'Request blocked due to user block settings';
  end if;
  return new;
end;
$$;

revoke execute on function public.block_blocked_user_request() from public, anon, authenticated;

drop trigger if exists trg_block_blocked_user_request on public.requests;
create trigger trg_block_blocked_user_request
  before insert on public.requests
  for each row execute function public.block_blocked_user_request();

-- ---------------------------------------------------------------------------
-- 4. Extend public.reports to support reporting users as well as listings
-- ---------------------------------------------------------------------------
alter table public.reports
  alter column item_id drop not null,
  add column if not exists target_user_id uuid references public.profiles (id) on delete cascade;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_target_present'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_target_present
      check (item_id is not null or target_user_id is not null);
  end if;
end $$;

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
    and not exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_suspended = true
    )
    and (
      (
        item_id is not null
        and exists (
          select 1 from public.items i
          where i.id = reports.item_id
            and i.owner_id <> auth.uid()
            and i.status <> 'archived'
        )
      )
      or (
        target_user_id is not null
        and target_user_id <> auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Post-handover feedback (private comments; aggregate >= 3 ratings via RPC)
-- ---------------------------------------------------------------------------
create table if not exists public.handover_feedback (
  id uuid primary key default gen_random_uuid(),
  handover_id uuid not null references public.handovers (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  rating text not null check (rating in ('yes', 'mostly', 'no')),
  comment text check (comment is null or char_length(comment) <= 200),
  created_at timestamptz not null default now(),
  unique (handover_id, author_id),
  check (author_id <> target_user_id)
);

create index if not exists idx_handover_feedback_target
  on public.handover_feedback (target_user_id, rating);

alter table public.handover_feedback enable row level security;

revoke all on table public.handover_feedback from anon;
revoke all on table public.handover_feedback from authenticated;
grant select, insert on table public.handover_feedback to authenticated;

-- Private feedback: only the author or an admin can read individual feedback rows/comments
drop policy if exists "handover_feedback_select_author_or_admin" on public.handover_feedback;
create policy "handover_feedback_select_author_or_admin"
  on public.handover_feedback for select
  to authenticated
  using (author_id = auth.uid() or public.is_admin());

drop policy if exists "handover_feedback_insert_participant" on public.handover_feedback;
create policy "handover_feedback_insert_participant"
  on public.handover_feedback for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and author_id <> target_user_id
    and exists (
      select 1
      from public.handovers h
      join public.requests r on r.id = h.request_id
      join public.items i on i.id = h.item_id
      where h.id = handover_feedback.handover_id
        and h.completed_at is not null
        and (
          (auth.uid() = i.owner_id and handover_feedback.target_user_id = r.requester_id)
          or (auth.uid() = r.requester_id and handover_feedback.target_user_id = i.owner_id)
        )
    )
  );

-- Aggregate-only RPC: shows % "as described" only once >= 3 ratings exist (never exposes comments)
create or replace function public.get_owner_feedback_summary(p_owner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
  v_positive int;
begin
  select
    count(*)::int,
    count(*) filter (where rating in ('yes', 'mostly'))::int
  into v_total, v_positive
  from public.handover_feedback
  where target_user_id = p_owner_id;

  return jsonb_build_object(
    'totalRatings', v_total,
    'asDescribedPercent',
      case when v_total >= 3 then round((v_positive::numeric / v_total::numeric) * 100)::int else null end
  );
end;
$$;

revoke execute on function public.get_owner_feedback_summary(uuid) from public, anon;
grant execute on function public.get_owner_feedback_summary(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Auto-flag users for admin review on repeated 'no' ratings or reports
-- ---------------------------------------------------------------------------
create or replace function public.flag_user_on_negative_feedback()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_no_count int;
begin
  if new.rating = 'no' then
    select count(*)::int into v_no_count
    from public.handover_feedback
    where target_user_id = new.target_user_id
      and rating = 'no';

    if v_no_count >= 2 then
      update public.profiles
      set flagged_for_review = true,
          flag_reason = 'Repeated "no" handover feedback ratings (' || v_no_count || ')'
      where id = new.target_user_id;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.flag_user_on_negative_feedback() from public, anon, authenticated;

drop trigger if exists trg_flag_user_on_feedback on public.handover_feedback;
create trigger trg_flag_user_on_feedback
  after insert on public.handover_feedback
  for each row execute function public.flag_user_on_negative_feedback();

create or replace function public.flag_user_on_multiple_reports()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid := new.target_user_id;
  v_report_count int;
begin
  if v_target is null and new.item_id is not null then
    select owner_id into v_target from public.items where id = new.item_id;
  end if;

  if v_target is not null then
    select count(*)::int into v_report_count
    from public.reports r
    left join public.items i on i.id = r.item_id
    where r.target_user_id = v_target or i.owner_id = v_target;

    if v_report_count >= 2 then
      update public.profiles
      set flagged_for_review = true,
          flag_reason = 'Multiple safety reports (' || v_report_count || ')'
      where id = v_target;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.flag_user_on_multiple_reports() from public, anon, authenticated;

drop trigger if exists trg_flag_user_on_report on public.reports;
create trigger trg_flag_user_on_report
  after insert on public.reports
  for each row execute function public.flag_user_on_multiple_reports();

-- ---------------------------------------------------------------------------
-- 7. Database-backed hourly rate limit counter
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limit_events (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rate_limit_events_lookup
  on public.rate_limit_events (user_id, action, created_at desc);

alter table public.rate_limit_events enable row level security;
revoke all on table public.rate_limit_events from anon, authenticated;

create or replace function public.check_db_rate_limit(
  p_action text,
  p_limit int,
  p_window_seconds int default 3600
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_count int;
begin
  if v_user is null then
    return false;
  end if;

  select count(*)::int into v_count
  from public.rate_limit_events
  where user_id = v_user
    and action = p_action
    and created_at >= now() - make_interval(secs => p_window_seconds);

  if v_count >= p_limit then
    return false;
  end if;

  insert into public.rate_limit_events (user_id, action)
  values (v_user, p_action);

  return true;
end;
$$;

revoke execute on function public.check_db_rate_limit(text, int, int) from public, anon;
grant execute on function public.check_db_rate_limit(text, int, int) to authenticated;
