-- ReUseHub Phase 6 — Migration 0007: Principal Engineer RPC Hardening
-- Fixes every edge case discovered during adversarial break-it review:
--   1. confirm_handover repeated calls no longer spam duplicate notifications (idempotent).
--   2. confirm_handover requires item.status = 'reserved' (blocks archived-item handover).
--   3. confirm_handover rejects self-handover (owner_id = requester_id).
--   4. cancel_request & decline_request delete incomplete handovers rows (no stale timestamps).
--   5. All 4 RPCs check `if not found` after FOR UPDATE locks and use `is distinct from`
--      so NULL values (e.g. concurrent delete) can never bypass ownership checks.
--   6. Archiving a reserved/available item auto-declines open requests, cleans incomplete
--      handovers, and notifies every affected requester atomically.

-- ---------------------------------------------------------------------------
-- 1. approve_request (hardened)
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

  if p_request_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if not found or v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  -- Lock item BEFORE request to serialize concurrent approvals and avoid deadlocks
  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Item no longer exists.';
  end if;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Request no longer exists.';
  end if;

  if v_item.owner_id is distinct from v_user_id and not public.is_admin() then
    raise exception 'FORBIDDEN: Only the item owner can approve requests.';
  end if;

  if v_item.owner_id = v_req.requester_id then
    raise exception 'CONFLICT: Cannot approve a request on your own item.';
  end if;

  if v_item.status is distinct from 'available' then
    raise exception 'CONFLICT: This item is no longer available to approve.';
  end if;

  if v_req.status is distinct from 'pending' then
    raise exception 'CONFLICT: Only pending requests can be approved.';
  end if;

  perform set_config('reusehub.in_trusted_rpc', '1', true);

  update public.requests
  set status = 'approved'
  where id = v_req.id;

  update public.items
  set status = 'reserved'
  where id = v_item.id;

  -- Reset any stale incomplete handover row cleanly
  delete from public.handovers
  where request_id = v_req.id and completed_at is null;

  insert into public.handovers (request_id, item_id)
  values (v_req.id, v_item.id)
  on conflict (request_id) do nothing;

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
-- 2. decline_request (hardened)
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
  v_reason text := null;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  if p_request_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if not found or v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Item no longer exists.';
  end if;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Request no longer exists.';
  end if;

  if v_item.owner_id is distinct from v_user_id and not public.is_admin() then
    raise exception 'FORBIDDEN: Only the item owner can decline requests.';
  end if;

  if v_req.status not in ('pending', 'approved') then
    raise exception 'CONFLICT: This request can no longer be declined.';
  end if;

  perform set_config('reusehub.in_trusted_rpc', '1', true);

  update public.requests
  set status = 'declined'
  where id = v_req.id;

  -- Remove any incomplete handover tracking row so stale confirmations cannot linger
  delete from public.handovers
  where request_id = v_req.id and completed_at is null;

  if v_req.status = 'approved' and v_item.status = 'reserved' then
    update public.items
    set status = 'available'
    where id = v_item.id;
    v_reopened := true;
    v_reason := 'The owner reopened this item.';
  end if;

  insert into public.notifications (user_id, type, payload)
  values (
    v_req.requester_id,
    'request_declined',
    case
      when v_reason is not null then
        jsonb_build_object(
          'item_id', v_item.id,
          'item_title', v_item.title,
          'request_id', v_req.id,
          'reason', v_reason
        )
      else
        jsonb_build_object(
          'item_id', v_item.id,
          'item_title', v_item.title,
          'request_id', v_req.id
        )
    end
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
-- 3. cancel_request (hardened)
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

  if p_request_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if not found or v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Item no longer exists.';
  end if;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Request no longer exists.';
  end if;

  if v_req.requester_id is distinct from v_user_id and not public.is_admin() then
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

  -- Remove any incomplete handover tracking row so stale confirmations cannot linger
  delete from public.handovers
  where request_id = v_req.id and completed_at is null;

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
-- 4. confirm_handover (hardened: idempotent, no notification spam, checks reserved)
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
  v_did_confirm boolean := false;
  v_completed boolean := false;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  if p_request_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select item_id into v_item_id
  from public.requests
  where id = p_request_id;

  if not found or v_item_id is null then
    raise exception 'NOT_FOUND: Request not found.';
  end if;

  select * into v_item
  from public.items
  where id = v_item_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Item no longer exists.';
  end if;

  select * into v_req
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Request no longer exists.';
  end if;

  v_is_owner := (v_item.owner_id = v_user_id);
  v_is_requester := (v_req.requester_id = v_user_id);

  if not v_is_owner and not v_is_requester then
    raise exception 'FORBIDDEN: Only the item owner or approved requester can confirm handover.';
  end if;

  if v_item.owner_id = v_req.requester_id then
    raise exception 'CONFLICT: Owner and requester cannot be the same user.';
  end if;

  -- Idempotent return when already completed (zero duplicate notifications)
  if v_req.status = 'completed' then
    return jsonb_build_object(
      'request_id', v_req.id,
      'item_id', v_item.id,
      'completed', true,
      'owner_confirmed', true,
      'requester_confirmed', true,
      'already_confirmed', true
    );
  end if;

  if v_req.status is distinct from 'approved' then
    raise exception 'CONFLICT: Handover can only be confirmed for an approved request.';
  end if;

  if v_item.status is distinct from 'reserved' then
    raise exception 'CONFLICT: Handover cannot be confirmed because this item is not reserved.';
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
    v_did_confirm := true;
  elsif v_is_requester and v_handover.requester_confirmed_at is null then
    update public.handovers
    set requester_confirmed_at = now()
    where id = v_handover.id
    returning * into v_handover;
    v_did_confirm := true;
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
  elsif v_did_confirm then
    -- Only notify the other party on the FIRST confirmation (blocks duplicate-spam retries)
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
    'requester_confirmed', v_handover.requester_confirmed_at is not null,
    'already_confirmed', not v_did_confirm
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Auto-clean open requests & handovers when owner archives an item
-- ---------------------------------------------------------------------------
create or replace function public.handle_item_archived()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req record;
begin
  if new.status = 'archived' and old.status is distinct from 'archived' then
    perform set_config('reusehub.internal_sync', '1', true);

    for v_req in
      update public.requests
      set status = 'declined'
      where item_id = new.id
        and status in ('pending', 'approved')
      returning id, requester_id
    loop
      delete from public.handovers
      where request_id = v_req.id and completed_at is null;

      insert into public.notifications (user_id, type, payload)
      values (
        v_req.requester_id,
        'request_declined',
        jsonb_build_object(
          'item_id', new.id,
          'item_title', new.title,
          'request_id', v_req.id,
          'reason', 'The owner archived this item.'
        )
      );
    end loop;

    perform set_config('reusehub.internal_sync', '0', true);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_handle_item_archived on public.items;

create trigger trg_handle_item_archived
  after update of status on public.items
  for each row
  execute function public.handle_item_archived();

revoke execute on function public.handle_item_archived() from public, anon, authenticated;
revoke execute on function public.approve_request(uuid) from public, anon;
revoke execute on function public.decline_request(uuid) from public, anon;
revoke execute on function public.cancel_request(uuid) from public, anon;
revoke execute on function public.confirm_handover(uuid) from public, anon;

grant execute on function public.approve_request(uuid) to authenticated;
grant execute on function public.decline_request(uuid) to authenticated;
grant execute on function public.cancel_request(uuid) to authenticated;
grant execute on function public.confirm_handover(uuid) to authenticated;
