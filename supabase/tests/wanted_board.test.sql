-- ReUseHub Phase 14 — Wanted Board Accept Transaction & Match Trigger Test
-- Run against seeded local DB (all changes roll back):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/wanted_board.test.sql

begin;

do $$
declare
  v_aarav uuid := '11111111-1111-4111-8111-111111111111';
  v_meera uuid := '22222222-2222-4222-8222-222222222222';
  v_cat_id int;
  v_wanted_id uuid;
  v_item_id uuid;
  v_offer_id uuid;
  v_match_count int;
  v_item_status text;
  v_post_status text;
  v_handover_count int;
begin
  select id into v_cat_id from public.categories limit 1;

  -- 1. Aarav creates an open wanted post for "Quantum Sensor Kit"
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);

  insert into public.wanted_posts (author_id, title, description, category_id)
  values (v_aarav, 'Quantum Sensor Kit', 'Looking for an Arduino sensor kit for lab.', v_cat_id)
  returning id into v_wanted_id;

  -- 2. Meera lists a matching item -> trg_notify_wanted_matches MUST notify Aarav with type='match'
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);

  insert into public.items (owner_id, title, condition, pickup_spot, category_id, status)
  values (v_meera, 'Quantum Sensor Demo Board', 'like_new', 'Hostel A', v_cat_id, 'available')
  returning id into v_item_id;

  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);
  select count(*) into v_match_count
  from public.notifications
  where user_id = v_aarav
    and type = 'match'
    and payload->>'item_id' = v_item_id::text;

  if v_match_count <> 1 then
    raise exception 'FAIL: Expected 1 match notification for Aarav, found %', v_match_count;
  end if;

  -- 3. Meera submits an offer linking her available item
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);
  insert into public.wanted_offers (wanted_id, responder_id, item_id, message)
  values (v_wanted_id, v_meera, v_item_id, 'Happy to pass this along!')
  returning id into v_offer_id;

  -- 4. Aarav accepts offer -> item becomes reserved, post fulfilled, handover row created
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

  raise notice 'PASS: Phase 14 wanted board match trigger & accept→handover bridge succeeded.';
end $$;

rollback;
