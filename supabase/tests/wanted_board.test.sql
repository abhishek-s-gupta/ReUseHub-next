-- ReUseHub Phase 14 — Wanted Board Break-It / Adversarial Test Suite
-- Run against seeded local DB (all changes roll back):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/wanted_board.test.sql

begin;

do $$
declare
  v_aarav uuid := '11111111-1111-4111-8111-111111111111';
  v_meera uuid := '22222222-2222-4222-8222-222222222222';
  v_rohan uuid := '33333333-3333-4333-8333-333333333333';
  v_cat_id int;
  v_wanted_id uuid;
  v_expired_wanted_id uuid;
  v_item_id uuid;
  v_archived_item_id uuid;
  v_reserved_item_id uuid;
  v_offer_id uuid;
  v_offer_2_id uuid;
  v_match_count int;
  v_item_status text;
  v_post_status text;
  v_handover_count int;
  v_blocked boolean;
begin
  select id into v_cat_id from public.categories limit 1;

  -- Setup: Aarav creates an open wanted post and an already-expired wanted post
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);

  insert into public.wanted_posts (author_id, title, description, category_id)
  values (v_aarav, 'Quantum Sensor Kit', 'Looking for an Arduino sensor kit for lab.', v_cat_id)
  returning id into v_wanted_id;

  insert into public.wanted_posts (author_id, title, description, category_id, expires_at)
  values (v_aarav, 'Expired Wanted Test', 'Already expired post.', v_cat_id, now() - interval '1 day')
  returning id into v_expired_wanted_id;

  -- Create Aarav's own item (for "offer someone else's item" attack)
  -- Meera lists a matching available item -> verifies match trigger
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);

  insert into public.items (owner_id, title, condition, pickup_spot, category_id, status)
  values (v_meera, 'Quantum Sensor Demo Board', 'like_new', 'Hostel A', v_cat_id, 'available')
  returning id into v_item_id;

  insert into public.items (owner_id, title, condition, pickup_spot, category_id, status)
  values (v_meera, 'Archived Test Item', 'fair', 'Hostel A', v_cat_id, 'archived')
  returning id into v_archived_item_id;

  insert into public.items (owner_id, title, condition, pickup_spot, category_id, status)
  values (v_meera, 'Reserved Test Item', 'good', 'Hostel A', v_cat_id, 'available')
  returning id into v_reserved_item_id;

  -- Force reserved status via privileged config
  perform set_config('reusehub.internal_sync', '1', true);
  update public.items set status = 'reserved' where id = v_reserved_item_id;
  perform set_config('reusehub.internal_sync', '0', true);

  -- TEST 1: Match trigger emitted type='match' for Aarav
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);
  select count(*) into v_match_count
  from public.notifications
  where user_id = v_aarav and type = 'match' and payload->>'item_id' = v_item_id::text;
  if v_match_count <> 1 then
    raise exception 'FAIL: Expected 1 match notification for Aarav, found %', v_match_count;
  end if;

  -- TEST 2: Offer an ARCHIVED item MUST fail
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);
  v_blocked := false;
  begin
    insert into public.wanted_offers (wanted_id, responder_id, item_id, message)
    values (v_wanted_id, v_meera, v_archived_item_id, 'Trying archived item');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Allowed offering an archived item';
  end if;

  -- TEST 3: Offer a RESERVED item MUST fail (caught in migration 0013!)
  v_blocked := false;
  begin
    insert into public.wanted_offers (wanted_id, responder_id, item_id, message)
    values (v_wanted_id, v_meera, v_reserved_item_id, 'Trying reserved item');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Allowed offering a reserved item';
  end if;

  -- TEST 4: Offer SOMEONE ELSE'S item MUST fail
  perform set_config('request.jwt.claims', json_build_object('sub', v_rohan, 'role', 'authenticated')::text, true);
  v_blocked := false;
  begin
    insert into public.wanted_offers (wanted_id, responder_id, item_id, message)
    values (v_wanted_id, v_rohan, v_item_id, 'Trying Meera item as Rohan');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Allowed offering someone else item';
  end if;

  -- Valid offers from Meera (item) and Rohan (message-only)
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);
  insert into public.wanted_offers (wanted_id, responder_id, item_id, message)
  values (v_wanted_id, v_meera, v_item_id, 'Happy to pass this along!')
  returning id into v_offer_id;

  -- TEST 5: Swapping item_id on existing offer via UPDATE MUST fail (caught in migration 0013!)
  v_blocked := false;
  begin
    update public.wanted_offers set item_id = v_archived_item_id where id = v_offer_id;
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Allowed mutating item_id on an existing offer';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_rohan, 'role', 'authenticated')::text, true);
  insert into public.wanted_offers (wanted_id, responder_id, message)
  values (v_wanted_id, v_rohan, 'I have a spare unit next week.')
  returning id into v_offer_2_id;

  -- TEST 6: Offer on an EXPIRED wanted post MUST fail
  v_blocked := false;
  begin
    insert into public.wanted_offers (wanted_id, responder_id, message)
    values (v_expired_wanted_id, v_rohan, 'Too late offer');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Allowed offering on an expired post';
  end if;

  -- TEST 7: Accept first offer -> succeeds, reserves item, creates handover, declines second offer
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);
  perform public.accept_wanted_offer(v_offer_id);

  select status::text into v_item_status from public.items where id = v_item_id;
  select status::text into v_post_status from public.wanted_posts where id = v_wanted_id;
  select count(*) into v_handover_count from public.handovers where item_id = v_item_id;

  if v_item_status <> 'reserved' then
    raise exception 'FAIL: Expected offered item to be reserved, got %', v_item_status;
  end if;
  if v_post_status <> 'fulfilled' then
    raise exception 'FAIL: Expected wanted post to be fulfilled, got %', v_post_status;
  end if;
  if v_handover_count <> 1 then
    raise exception 'FAIL: Expected handover row to be created, found %', v_handover_count;
  end if;

  -- TEST 8: Accepting second offer on same post MUST fail
  v_blocked := false;
  begin
    perform public.accept_wanted_offer(v_offer_2_id);
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Second accept on fulfilled wanted post succeeded';
  end if;

  -- TEST 9: Setting expires_at beyond 31 days MUST fail (caught in migration 0013!)
  v_blocked := false;
  begin
    update public.wanted_posts set expires_at = now() + interval '365 days' where id = v_expired_wanted_id;
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Allowed setting wanted_posts.expires_at > 31 days';
  end if;

  raise notice 'PASS: All 9 Wanted Board break-it checks succeeded.';
end $$;

rollback;
