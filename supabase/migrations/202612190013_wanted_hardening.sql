-- ReUseHub — Migration 0013: Wanted Board Adversarial Hardening
-- Fixes findings from break-it review:
--   1. Lock item_id immutable on wanted_offers UPDATE & restrict message edits to pending responder
--   2. Require offered item status = 'available' (not merely <> 'archived') in INSERT RLS
--   3. Require open & unexpired parent post when author updates offer status directly
--   4. Cap wanted_posts.expires_at <= now() + interval '31 days' for non-privileged updates
--   5. Block suspended authors and self-item collisions in accept_wanted_offer

-- ---------------------------------------------------------------------------
-- 1. Tighten wanted_offers INSERT RLS to require item status = 'available'
-- ---------------------------------------------------------------------------
drop policy if exists "wanted_offers_insert_responder" on public.wanted_offers;
create policy "wanted_offers_insert_responder"
  on public.wanted_offers for insert
  to authenticated
  with check (
    responder_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1
      from public.wanted_posts wp
      where wp.id = wanted_offers.wanted_id
        and wp.status = 'open'
        and wp.expires_at > now()
        and wp.author_id <> auth.uid()
    )
    and (
      wanted_offers.item_id is null
      or exists (
        select 1
        from public.items i
        where i.id = wanted_offers.item_id
          and i.owner_id = auth.uid()
          and i.status = 'available'
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Harden guard_wanted_post_update (cap expires_at & block reopening fulfilled)
-- ---------------------------------------------------------------------------
create or replace function public.guard_wanted_post_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id
      or new.author_id is distinct from old.author_id
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Cannot change immutable wanted_post fields';
    end if;

    if old.status = 'fulfilled' and new.status <> 'fulfilled' then
      raise exception 'Fulfilled wanted posts cannot be reopened';
    end if;

    if new.expires_at is distinct from old.expires_at
      and new.expires_at > now() + interval '31 days'
    then
      raise exception 'Wanted post expiry cannot exceed 31 days from now';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_wanted_post_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Harden guard_wanted_offer_update (immutable item_id + open/unexpired check)
-- ---------------------------------------------------------------------------
create or replace function public.guard_wanted_offer_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post record;
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id
      or new.wanted_id is distinct from old.wanted_id
      or new.responder_id is distinct from old.responder_id
      or new.item_id is distinct from old.item_id
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Cannot change immutable wanted_offer fields';
    end if;

    if new.message is distinct from old.message then
      if auth.uid() is distinct from old.responder_id or old.status is distinct from 'pending' then
        raise exception 'Only the responder can edit a pending offer message';
      end if;
    end if;

    if old.status is distinct from new.status then
      select author_id, status, expires_at into v_post
      from public.wanted_posts
      where id = old.wanted_id;

      if not found then
        raise exception 'Wanted post not found';
      end if;

      if auth.uid() = old.responder_id then
        if not (old.status = 'pending' and new.status = 'withdrawn') then
          raise exception 'Responders can only withdraw their own pending offers';
        end if;
      elsif auth.uid() = v_post.author_id then
        if v_post.status is distinct from 'open' or v_post.expires_at <= now() then
          raise exception 'Cannot decide offers on a closed, fulfilled, or expired post';
        end if;
        if not (old.status = 'pending' and new.status in ('accepted', 'declined')) then
          raise exception 'Authors can only accept or decline pending offers';
        end if;
      else
        raise exception 'Forbidden: cannot update offer status';
      end if;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_wanted_offer_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Harden accept_wanted_offer (suspended check + self-item collision check)
-- ---------------------------------------------------------------------------
create or replace function public.accept_wanted_offer(p_offer_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_offer record;
  v_post record;
  v_item record;
  v_request_id uuid;
  v_declined_offers int := 0;
  v_declined_requests int := 0;
begin
  if v_actor is null then
    raise exception 'Unauthorized';
  end if;

  if exists (
    select 1 from public.profiles where id = v_actor and is_suspended = true
  ) then
    raise exception 'Your account is suspended and cannot accept offers';
  end if;

  select * into v_offer
  from public.wanted_offers
  where id = p_offer_id;

  if not found then
    raise exception 'Offer not found';
  end if;

  -- Lock parent post first to prevent concurrent accept races
  select * into v_post
  from public.wanted_posts
  where id = v_offer.wanted_id
  for update;

  if not found then
    raise exception 'Wanted post not found';
  end if;

  if v_post.author_id is distinct from v_actor then
    raise exception 'Forbidden: only the post author can accept an offer';
  end if;

  if v_post.status is distinct from 'open' or v_post.expires_at <= now() then
    raise exception 'This wanted post is no longer open';
  end if;

  select * into v_offer
  from public.wanted_offers
  where id = p_offer_id
  for update;

  if not found or v_offer.status is distinct from 'pending' then
    raise exception 'Only pending offers can be accepted';
  end if;

  perform set_config('reusehub.internal_sync', '1', true);

  if v_offer.item_id is not null then
    select * into v_item
    from public.items
    where id = v_offer.item_id
    for update;

    if not found then
      raise exception 'The offered item no longer exists';
    end if;

    if v_item.owner_id is distinct from v_offer.responder_id then
      raise exception 'The offered item no longer belongs to the responder';
    end if;

    if v_item.owner_id = v_post.author_id then
      raise exception 'Cannot match your own item to your wanted post';
    end if;

    if v_item.status is distinct from 'available' then
      raise exception 'The offered item is no longer available';
    end if;

    update public.items
    set status = 'reserved'
    where id = v_item.id;

    with declined_reqs as (
      update public.requests
      set status = 'declined'
      where item_id = v_item.id
        and requester_id <> v_post.author_id
        and status = 'pending'
      returning requester_id
    )
    insert into public.notifications (user_id, type, payload)
    select
      requester_id,
      'request_declined',
      jsonb_build_object(
        'item_id', v_item.id,
        'item_title', v_item.title,
        'reason', 'Item was matched via the Wanted board.'
      )
    from declined_reqs;

    get diagnostics v_declined_requests = row_count;

    insert into public.requests (item_id, requester_id, message, status)
    values (
      v_item.id,
      v_post.author_id,
      coalesce(v_offer.message, 'Matched from Wanted post: ' || v_post.title),
      'approved'
    )
    on conflict (item_id, requester_id) do update
      set status = 'approved',
          message = excluded.message
    returning id into v_request_id;

    insert into public.handovers (request_id, item_id)
    values (v_request_id, v_item.id)
    on conflict (request_id) do nothing;

    insert into public.notifications (user_id, type, payload)
    values (
      v_post.author_id,
      'request_approved',
      jsonb_build_object(
        'item_id', v_item.id,
        'item_title', v_item.title,
        'pickup_spot', v_item.pickup_spot
      )
    );
  end if;

  update public.wanted_offers
  set status = 'accepted'
  where id = p_offer_id;

  update public.wanted_posts
  set status = 'fulfilled'
  where id = v_post.id;

  with declined as (
    update public.wanted_offers
    set status = 'declined'
    where wanted_id = v_post.id
      and id <> p_offer_id
      and status = 'pending'
    returning responder_id
  )
  insert into public.notifications (user_id, type, payload)
  select
    responder_id,
    'wanted_offer_declined',
    jsonb_build_object('wanted_id', v_post.id, 'title', v_post.title)
  from declined;

  get diagnostics v_declined_offers = row_count;

  insert into public.notifications (user_id, type, payload)
  values (
    v_offer.responder_id,
    'wanted_offer_accepted',
    jsonb_build_object(
      'wanted_id', v_post.id,
      'title', v_post.title,
      'item_id', v_offer.item_id
    )
  );

  return jsonb_build_object(
    'ok', true,
    'wanted_id', v_post.id,
    'offer_id', p_offer_id,
    'item_id', v_offer.item_id,
    'request_id', v_request_id,
    'declined_offers', v_declined_offers,
    'declined_requests', v_declined_requests
  );
end;
$$;

revoke execute on function public.accept_wanted_offer(uuid) from public, anon;
grant execute on function public.accept_wanted_offer(uuid) to authenticated;
