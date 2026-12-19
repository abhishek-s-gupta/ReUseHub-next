-- ReUseHub Phase 2 — Migration 0003: Senior Security Audit Hardening
-- Fixes every RLS, column-tampering, cross-table linking, and storage path hole
-- identified during the security review. See docs/SECURITY_AUDIT.md.

-- ---------------------------------------------------------------------------
-- 1. Defense-in-depth table grants
-- ---------------------------------------------------------------------------
revoke all on table
  public.profiles,
  public.items,
  public.item_images,
  public.requests,
  public.handovers,
  public.saved_items,
  public.notifications
from anon;

grant select on table public.departments, public.categories to anon;

-- ---------------------------------------------------------------------------
-- 2. Limit description length to prevent oversized payload abuse
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'items_description_max_len'
      and conrelid = 'public.items'::regclass
  ) then
    alter table public.items
      add constraint items_description_max_len
      check (description is null or char_length(description) <= 2000);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Lock down SECURITY DEFINER helper privileges
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- Helper: true when executing as a trusted server/admin context (service_role, admin, or DB migration owner)
create or replace function public.is_privileged_context()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    coalesce(auth.role(), '') = 'service_role'
    or (auth.uid() is null and session_user in ('postgres', 'supabase_admin'))
    or public.is_admin()
  );
$$;

revoke execute on function public.is_privileged_context() from public, anon;
grant execute on function public.is_privileged_context() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Guard triggers for column-level immutability & state-machine integrity
--    (RLS controls WHICH rows can be touched; triggers control WHICH columns.)
-- ---------------------------------------------------------------------------

-- 4a. profiles: block non-admins from changing id, role, or created_at
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id then
      raise exception 'Profile id is immutable.';
    end if;
    if new.role is distinct from old.role then
      raise exception 'Only administrators may change user roles.';
    end if;
    if new.created_at is distinct from old.created_at then
      raise exception 'Profile created_at is immutable.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
drop trigger if exists trg_guard_profile_update on public.profiles;

create trigger trg_guard_profile_update
  before update on public.profiles
  for each row
  execute function public.guard_profile_update();

-- 4b. items: block ownership theft, faked handed_over status, and history erasure
create or replace function public.guard_item_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_privileged_context()
    or (pg_trigger_depth() > 1 and current_setting('reusehub.internal_sync', true) = '1')
  then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.owner_id <> auth.uid() then
      raise exception 'Cannot create an item owned by another user.';
    end if;
    if new.status <> 'available' then
      raise exception 'New items must start with status available.';
    end if;
    return new;
  end if;

  -- UPDATE
  if new.id is distinct from old.id then
    raise exception 'Item id is immutable.';
  end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Item owner_id is immutable.';
  end if;
  if new.created_at is distinct from old.created_at then
    raise exception 'Item created_at is immutable.';
  end if;
  if old.status = 'handed_over' and new.status is distinct from old.status then
    raise exception 'Handed-over items cannot be modified back to another status.';
  end if;
  if old.status <> 'handed_over' and new.status = 'handed_over' then
    raise exception 'Items can only become handed_over via a confirmed handover.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_item_mutation on public.items;

create trigger trg_guard_item_mutation
  before insert or update on public.items
  for each row
  execute function public.guard_item_mutation();

-- 4c. requests: block cross-item reassignment, message spoofing, and forged completion
create or replace function public.guard_request_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item_owner uuid;
  v_is_owner boolean;
  v_is_requester boolean;
begin
  if public.is_privileged_context()
    or (pg_trigger_depth() > 1 and current_setting('reusehub.internal_sync', true) = '1')
  then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
      or new.item_id is distinct from old.item_id
      or new.requester_id is distinct from old.requester_id
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Request identity columns are immutable.';
    end if;

    if new.message is distinct from old.message then
      raise exception 'Request message cannot be edited after submission.';
    end if;

    select owner_id into v_item_owner
    from public.items
    where id = old.item_id;

    v_is_owner := (v_item_owner = auth.uid());
    v_is_requester := (old.requester_id = auth.uid());

    if v_is_requester and not v_is_owner then
      if not (old.status in ('pending', 'approved') and new.status = 'cancelled') then
        raise exception 'Requesters may only cancel pending or approved requests.';
      end if;
      return new;
    end if;

    if v_is_owner then
      if new.status = 'completed' then
        raise exception 'Requests can only be marked completed via a confirmed handover.';
      end if;
      if old.status = 'pending' and new.status in ('approved', 'declined') then
        return new;
      end if;
      if old.status = 'approved' and new.status in ('declined', 'cancelled') then
        return new;
      end if;
      raise exception 'Invalid request status transition for owner.';
    end if;

    raise exception 'Not authorized to update this request.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_request_mutation on public.requests;

create trigger trg_guard_request_mutation
  before update on public.requests
  for each row
  execute function public.guard_request_mutation();

-- 4d. handovers: enforce request<->item match, prevent cross-party confirmation forgery,
--     and auto-complete request + item only when BOTH confirmations exist.
create or replace function public.guard_handover_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req_item_id uuid;
  v_req_requester_id uuid;
  v_req_status public.request_status;
  v_item_owner_id uuid;
  v_is_owner boolean;
  v_is_requester boolean;
begin
  select r.item_id, r.requester_id, r.status, i.owner_id
    into v_req_item_id, v_req_requester_id, v_req_status, v_item_owner_id
  from public.requests r
  join public.items i on i.id = r.item_id
  where r.id = new.request_id;

  if v_req_item_id is null then
    raise exception 'Referenced request does not exist.';
  end if;

  if new.item_id <> v_req_item_id then
    raise exception 'Handover item_id must match request item_id.';
  end if;

  if tg_op = 'INSERT' then
    if v_req_status <> 'approved' then
      raise exception 'Handover can only be created for an approved request.';
    end if;

    if not public.is_privileged_context() then
      if v_item_owner_id <> auth.uid() then
        raise exception 'Only the item owner can initiate a handover.';
      end if;
      if new.requester_confirmed_at is not null then
        raise exception 'Owner cannot confirm on behalf of the requester.';
      end if;
      new.completed_at := null;
    end if;

    return new;
  end if;

  -- UPDATE
  if not public.is_privileged_context() then
    if old.completed_at is not null then
      raise exception 'Completed handovers are immutable audit records.';
    end if;

    if new.id is distinct from old.id
      or new.request_id is distinct from old.request_id
      or new.item_id is distinct from old.item_id
    then
      raise exception 'Handover identity columns are immutable.';
    end if;

    v_is_owner := (v_item_owner_id = auth.uid());
    v_is_requester := (v_req_requester_id = auth.uid());

    if v_is_owner and not v_is_requester then
      if new.requester_confirmed_at is distinct from old.requester_confirmed_at then
        raise exception 'Owner cannot modify requester confirmation.';
      end if;
    elsif v_is_requester and not v_is_owner then
      if new.owner_confirmed_at is distinct from old.owner_confirmed_at then
        raise exception 'Requester cannot modify owner confirmation.';
      end if;
    else
      raise exception 'Not authorized to confirm this handover.';
    end if;

    -- Prevent manual spoofing of completed_at
    new.completed_at := old.completed_at;
  end if;

  -- Auto-complete once both parties have confirmed
  if new.owner_confirmed_at is not null
    and new.requester_confirmed_at is not null
    and new.completed_at is null
  then
    new.completed_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_handover_mutation on public.handovers;

create trigger trg_guard_handover_mutation
  before insert or update on public.handovers
  for each row
  execute function public.guard_handover_mutation();

-- Sync item & request statuses automatically when handover completes
create or replace function public.sync_completed_handover()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.completed_at is not null and (tg_op = 'INSERT' or old.completed_at is null) then
    perform set_config('reusehub.internal_sync', '1', true);

    update public.requests
    set status = 'completed'
    where id = new.request_id and status <> 'completed';

    update public.items
    set status = 'handed_over'
    where id = new.item_id and status <> 'handed_over';

    perform set_config('reusehub.internal_sync', '0', true);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_completed_handover on public.handovers;

create trigger trg_sync_completed_handover
  after insert or update on public.handovers
  for each row
  execute function public.sync_completed_handover();

-- 4e. notifications: users may ONLY update read_at on their own notifications
create or replace function public.guard_notification_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id
      or new.user_id is distinct from old.user_id
      or new.type is distinct from old.type
      or new.payload is distinct from old.payload
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Only read_at may be updated on notifications.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_notification_update on public.notifications;

create trigger trg_guard_notification_update
  before update on public.notifications
  for each row
  execute function public.guard_notification_update();

-- Revoke direct RPC execution on all trigger functions
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
revoke execute on function public.guard_item_mutation() from public, anon, authenticated;
revoke execute on function public.guard_request_mutation() from public, anon, authenticated;
revoke execute on function public.guard_handover_mutation() from public, anon, authenticated;
revoke execute on function public.sync_completed_handover() from public, anon, authenticated;
revoke execute on function public.guard_notification_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Tighten RLS policies on tables with holes
-- ---------------------------------------------------------------------------

-- departments & categories: split admin write into explicit insert/update/delete
drop policy if exists "departments_admin_write" on public.departments;
drop policy if exists "departments_admin_insert" on public.departments;
drop policy if exists "departments_admin_update" on public.departments;
drop policy if exists "departments_admin_delete" on public.departments;

create policy "departments_admin_insert"
  on public.departments for insert to authenticated with check (public.is_admin());
create policy "departments_admin_update"
  on public.departments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "departments_admin_delete"
  on public.departments for delete to authenticated using (public.is_admin());

drop policy if exists "categories_admin_write" on public.categories;
drop policy if exists "categories_admin_insert" on public.categories;
drop policy if exists "categories_admin_update" on public.categories;
drop policy if exists "categories_admin_delete" on public.categories;

create policy "categories_admin_insert"
  on public.categories for insert to authenticated with check (public.is_admin());
create policy "categories_admin_update"
  on public.categories for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "categories_admin_delete"
  on public.categories for delete to authenticated using (public.is_admin());

-- items: new non-admin listings must start as 'available'
drop policy if exists "items_insert_own" on public.items;
create policy "items_insert_own"
  on public.items for insert
  to authenticated
  with check (
    public.is_admin()
    or (owner_id = auth.uid() and status = 'available')
  );

-- item_images: block external URLs and other users' storage folder paths
drop policy if exists "item_images_insert_owner_or_admin" on public.item_images;
create policy "item_images_insert_owner_or_admin"
  on public.item_images for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      path like (auth.uid()::text || '/%')
      and path not like '%..%'
      and position(chr(92) in path) = 0
      and path not like '%://%'
      and exists (
        select 1
        from public.items i
        where i.id = item_images.item_id
          and i.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "item_images_update_owner_or_admin" on public.item_images;
create policy "item_images_update_owner_or_admin"
  on public.item_images for update
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and i.owner_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or (
      path like (auth.uid()::text || '/%')
      and path not like '%..%'
      and position(chr(92) in path) = 0
      and path not like '%://%'
      and exists (
        select 1
        from public.items i
        where i.id = item_images.item_id
          and i.owner_id = auth.uid()
      )
    )
  );

-- handovers: require request_id <-> item_id match AND approved status on insert
drop policy if exists "handovers_insert_owner_or_admin" on public.handovers;
create policy "handovers_insert_owner_or_admin"
  on public.handovers for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      requester_confirmed_at is null
      and completed_at is null
      and exists (
        select 1
        from public.requests r
        join public.items i on i.id = r.item_id
        where r.id = handovers.request_id
          and r.item_id = handovers.item_id
          and r.status = 'approved'
          and i.owner_id = auth.uid()
      )
    )
  );

-- saved_items: prevent probing/saving another user's archived item
drop policy if exists "saved_items_insert_own" on public.saved_items;
create policy "saved_items_insert_own"
  on public.saved_items for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.items i
      where i.id = saved_items.item_id
        and (
          i.status <> 'archived'
          or i.owner_id = auth.uid()
          or public.is_admin()
        )
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Tighten storage.objects policies for item-images (block traversal & bad extensions)
-- ---------------------------------------------------------------------------
drop policy if exists "item_images_bucket_insert_own_folder" on storage.objects;
create policy "item_images_bucket_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "item_images_bucket_update_own_folder" on storage.objects;
create policy "item_images_bucket_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'item-images'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
  )
  with check (
    bucket_id = 'item-images'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "item_images_bucket_delete_own_folder" on storage.objects;
create policy "item_images_bucket_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
  );
