-- ReUseHub Phase 6 — Migration 0006: Atomic Approval & Handover RPCs
-- All multi-table mutations run inside ONE Postgres transaction with FOR UPDATE row locks
-- so concurrent approvals for the same item can never both succeed.

-- Allow trusted SECURITY DEFINER RPCs to bypass client-facing guard triggers cleanly
create or replace function public.is_trusted_sync()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    public.is_privileged_context()
    or current_setting('reusehub.in_trusted_rpc', true) = '1'
    or (pg_trigger_depth() > 1 and current_setting('reusehub.internal_sync', true) = '1')
  );
$$;

revoke execute on function public.is_trusted_sync() from public, anon;
grant execute on function public.is_trusted_sync() to authenticated, service_role;

-- Update guard triggers to accept is_trusted_sync()
create or replace function public.guard_item_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_trusted_sync() then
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
  if public.is_trusted_sync() then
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

    if not public.is_trusted_sync() then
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

  if not public.is_trusted_sync() then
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

    new.completed_at := old.completed_at;
  end if;

  if new.owner_confirmed_at is not null
    and new.requester_confirmed_at is not null
    and new.completed_at is null
  then
    new.completed_at := now();
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_item_mutation() from public, anon, authenticated;
revoke execute on function public.guard_request_mutation() from public, anon, authenticated;
revoke execute on function public.guard_handover_mutation() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. approve_request(p_request_id uuid)
--    Race-safe: locks BOTH item and request rows FOR UPDATE in consistent order.
-- ---------------------------------------------------------------------------
create or replace function public.approve_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item_id uuid;
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
  v_declined_count int := 0;
  v_other record;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  -- Locate item_id first so we always lock item BEFORE request (deadlock prevention)
  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  -- Exclusive lock on item row prevents two concurrent approvals from both succeeding
  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if v_item.owner_id <> v_user_id and not public.is_admin() then
    raise exception 'FORBIDDEN: Only the item owner can approve requests.';
  end if;

  if v_item.status <> 'available' then
    raise exception 'CONFLICT: This item is no longer available to approve.';
  end if;

  if v_req.status <> 'pending' then
    raise exception 'CONFLICT: Only pending requests can be approved.';
  end if;

  perform set_config('reusehub.in_trusted_rpc', '1', true);

  update public.requests
  set status = 'approved'
  where id = v_req.id;

  update public.items
  set status = 'reserved'
  where id = v_item.id;

  -- Create handover tracking row
  insert into public.handovers (request_id, item_id)
  values (v_req.id, v_item.id)
  on conflict (request_id) do nothing;

  -- Notify approved requester
  insert into public.notifications (user_id, type, payload)
  values (
    v_req.requester_id,
    'request_approved',
    jsonb_build_object(
      'item_id', v_item.id,
      'item_title', v_item.title,
      'request_id', v_req.id,
      'pickup_spot', v_item.pickup_spot
    )
  );

  -- Auto-decline all other pending requests for this item and notify each requester
  for v_other in
    update public.requests
    set status = 'declined'
    where item_id = v_item.id
      and id <> v_req.id
      and status = 'pending'
    returning id, requester_id
  loop
    v_declined_count := v_declined_count + 1;
    insert into public.notifications (user_id, type, payload)
    values (
      v_other.requester_id,
      'request_declined',
      jsonb_build_object(
        'item_id', v_item.id,
        'item_title', v_item.title,
        'request_id', v_other.id,
        'reason', 'Another request was approved for this item.'
      )
    );
  end loop;

  perform set_config('reusehub.in_trusted_rpc', '0', true);

  return jsonb_build_object(
    'request_id', v_req.id,
    'item_id', v_item.id,
    'status', 'approved',
    'declined_count', v_declined_count
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. decline_request(p_request_id uuid)
-- ---------------------------------------------------------------------------
create or replace function public.decline_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item_id uuid;
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
  v_reopened boolean := false;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if v_item.owner_id <> v_user_id and not public.is_admin() then
    raise exception 'FORBIDDEN: Only the item owner can decline requests.';
  end if;

  if v_req.status not in ('pending', 'approved') then
    raise exception 'CONFLICT: This request can no longer be declined.';
  end if;

  perform set_config('reusehub.in_trusted_rpc', '1', true);

  update public.requests
  set status = 'declined'
  where id = v_req.id;

  -- If declining an already-approved request, re-open the reserved item
  if v_req.status = 'approved' and v_item.status = 'reserved' then
    update public.items
    set status = 'available'
    where id = v_item.id;
    v_reopened := true;
  end if;

  insert into public.notifications (user_id, type, payload)
  values (
    v_req.requester_id,
    'request_declined',
    jsonb_build_object(
      'item_id', v_item.id,
      'item_title', v_item.title,
      'request_id', v_req.id
    )
  );

  perform set_config('reusehub.in_trusted_rpc', '0', true);

  return jsonb_build_object(
    'request_id', v_req.id,
    'item_id', v_item.id,
    'status', 'declined',
    'item_reopened', v_reopened
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. cancel_request(p_request_id uuid)
--    If an approved request is cancelled, returns item to available & notifies owner.
-- ---------------------------------------------------------------------------
create or replace function public.cancel_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item_id uuid;
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
  v_requester_name text;
  v_reopened boolean := false;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if v_req.requester_id <> v_user_id and not public.is_admin() then
    raise exception 'FORBIDDEN: You can only cancel your own request.';
  end if;

  if v_req.status not in ('pending', 'approved') then
    raise exception 'CONFLICT: This request can no longer be cancelled.';
  end if;

  select full_name into v_requester_name
  from public.profiles
  where id = v_req.requester_id;

  perform set_config('reusehub.in_trusted_rpc', '1', true);

  update public.requests
  set status = 'cancelled'
  where id = v_req.id;

  if v_req.status = 'approved' and v_item.status = 'reserved' then
    update public.items
    set status = 'available'
    where id = v_item.id;
    v_reopened := true;
  end if;

  insert into public.notifications (user_id, type, payload)
  values (
    v_item.owner_id,
    'request_cancelled',
    jsonb_build_object(
      'item_id', v_item.id,
      'item_title', v_item.title,
      'request_id', v_req.id,
      'requester_name', coalesce(v_requester_name, 'A campus member'),
      'item_reopened', v_reopened
    )
  );

  perform set_config('reusehub.in_trusted_rpc', '0', true);

  return jsonb_build_object(
    'request_id', v_req.id,
    'item_id', v_item.id,
    'status', 'cancelled',
    'item_reopened', v_reopened
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. confirm_handover(p_request_id uuid)
--    Both parties must confirm. When both have: completed_at set,
--    request -> completed, item -> handed_over, both notified.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_handover(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item_id uuid;
  v_req public.requests%rowtype;
  v_item public.items%rowtype;
  v_handover public.handovers%rowtype;
  v_is_owner boolean;
  v_is_requester boolean;
  v_completed boolean := false;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  v_is_owner := (v_item.owner_id = v_user_id);
  v_is_requester := (v_req.requester_id = v_user_id);

  if not v_is_owner and not v_is_requester then
    raise exception 'FORBIDDEN: Only the item owner or approved requester can confirm handover.';
  end if;

  if v_req.status = 'completed' then
    return jsonb_build_object(
      'request_id', v_req.id,
      'item_id', v_item.id,
      'completed', true,
      'owner_confirmed', true,
      'requester_confirmed', true
    );
  end if;

  if v_req.status <> 'approved' then
    raise exception 'CONFLICT: Handover can only be confirmed for an approved request.';
  end if;

  perform set_config('reusehub.in_trusted_rpc', '1', true);

  insert into public.handovers (request_id, item_id)
  values (v_req.id, v_item.id)
  on conflict (request_id) do nothing;

  select * into v_handover
  from public.handovers
  where request_id = v_req.id
  for update;

  if v_is_owner and v_handover.owner_confirmed_at is null then
    update public.handovers
    set owner_confirmed_at = now()
    where id = v_handover.id
    returning * into v_handover;
  elsif v_is_requester and v_handover.requester_confirmed_at is null then
    update public.handovers
    set requester_confirmed_at = now()
    where id = v_handover.id
    returning * into v_handover;
  end if;

  if v_handover.owner_confirmed_at is not null and v_handover.requester_confirmed_at is not null then
    update public.handovers
    set completed_at = coalesce(completed_at, now())
    where id = v_handover.id
    returning * into v_handover;

    update public.requests
    set status = 'completed'
    where id = v_req.id;

    update public.items
    set status = 'handed_over'
    where id = v_item.id;

    v_completed := true;

    insert into public.notifications (user_id, type, payload)
    values
      (
        v_item.owner_id,
        'handover_completed',
        jsonb_build_object('item_id', v_item.id, 'item_title', v_item.title, 'request_id', v_req.id)
      ),
      (
        v_req.requester_id,
        'handover_completed',
        jsonb_build_object('item_id', v_item.id, 'item_title', v_item.title, 'request_id', v_req.id)
      );
  else
    -- Notify the other party that confirmation is waiting
    insert into public.notifications (user_id, type, payload)
    values (
      case when v_is_owner then v_req.requester_id else v_item.owner_id end,
      'handover_confirmation_needed',
      jsonb_build_object('item_id', v_item.id, 'item_title', v_item.title, 'request_id', v_req.id)
    );
  end if;

  perform set_config('reusehub.in_trusted_rpc', '0', true);

  return jsonb_build_object(
    'request_id', v_req.id,
    'item_id', v_item.id,
    'completed', v_completed,
    'owner_confirmed', v_handover.owner_confirmed_at is not null,
    'requester_confirmed', v_handover.requester_confirmed_at is not null
  );
end;
$$;

-- Restrict RPC execution strictly to authenticated users
revoke execute on function public.approve_request(uuid) from public, anon;
revoke execute on function public.decline_request(uuid) from public, anon;
revoke execute on function public.cancel_request(uuid) from public, anon;
revoke execute on function public.confirm_handover(uuid) from public, anon;

grant execute on function public.approve_request(uuid) to authenticated;
grant execute on function public.decline_request(uuid) to authenticated;
grant execute on function public.cancel_request(uuid) to authenticated;
grant execute on function public.confirm_handover(uuid) to authenticated;
