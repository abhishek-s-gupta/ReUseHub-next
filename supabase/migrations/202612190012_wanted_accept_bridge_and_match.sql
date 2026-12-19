-- ReUseHub Phase 14 — Migration 0012: Wanted Board Accept→Handover Bridge & Match Notifications

-- ---------------------------------------------------------------------------
-- 1. Upgrade accept_wanted_offer to bridge chosen item into requests/handovers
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

  -- If the offer links one of the responder's items, reserve it via existing request/handover flow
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

    if v_item.status is distinct from 'available' then
      raise exception 'The offered item is no longer available';
    end if;

    -- Reserve item for the wanted-post author
    update public.items
    set status = 'reserved'
    where id = v_item.id;

    -- Auto-decline any competing pending requests on the offered item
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

    -- Create or upgrade the author's request on the item to approved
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

    -- Ensure handover record exists so both parties confirm pickup via Phase 6 flow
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

-- ---------------------------------------------------------------------------
-- 2. Match notification trigger on new items (type = 'match')
-- ---------------------------------------------------------------------------
create or replace function public.notify_wanted_matches_on_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status <> 'available' then
    return new;
  end if;

  insert into public.notifications (user_id, type, payload)
  select distinct on (wp.author_id)
    wp.author_id,
    'match',
    jsonb_build_object(
      'item_id', new.id,
      'item_title', new.title,
      'wanted_id', wp.id,
      'wanted_title', wp.title
    )
  from public.wanted_posts wp
  where wp.status = 'open'
    and wp.expires_at > now()
    and wp.author_id <> new.owner_id
    and (
      (new.category_id is not null and wp.category_id = new.category_id)
      or to_tsvector('english', wp.title || ' ' || coalesce(wp.description, ''))
         @@ plainto_tsquery('english', new.title)
    )
  order by wp.author_id, wp.created_at desc
  limit 25;

  return new;
end;
$$;

revoke execute on function public.notify_wanted_matches_on_item() from public, anon, authenticated;

drop trigger if exists trg_notify_wanted_matches on public.items;
create trigger trg_notify_wanted_matches
  after insert on public.items
  for each row execute function public.notify_wanted_matches_on_item();
