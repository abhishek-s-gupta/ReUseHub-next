-- ReUseHub Phase 16 — Trust, Safety, Privacy & Feedback RLS Test Suite
-- Run against seeded local DB (all changes roll back):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/trust_safety.test.sql

begin;

do $$
declare
  v_aarav uuid := '11111111-1111-4111-8111-111111111111';
  v_meera uuid := '22222222-2222-4222-8222-222222222222';
  v_rohan uuid := '33333333-3333-4333-8333-333333333333';
  v_item_id uuid;
  v_handover_id uuid;
  v_req_id uuid;
  v_visible_count int;
  v_blocked boolean;
  v_summary jsonb;
begin
  -- 1. Block test: Aarav blocks Meera -> Meera CANNOT request Aarav's item
  select id into v_item_id from public.items where owner_id = v_aarav and status = 'available' limit 1;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);

  insert into public.user_blocks (blocker_id, blocked_id) values (v_aarav, v_meera);

  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);
  v_blocked := false;
  begin
    insert into public.requests (item_id, requester_id, message) values (v_item_id, v_meera, 'Should fail');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Blocked user was able to request blocker item';
  end if;

  -- Unblock for remaining checks
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);
  delete from public.user_blocks where blocker_id = v_aarav and blocked_id = v_meera;

  -- 2. Private handover feedback test: Meera writes private feedback about Aarav
  perform set_config('reusehub.internal_sync', '1', true);
  insert into public.requests (item_id, requester_id, message, status)
  values (v_item_id, v_meera, 'Test completed', 'completed')
  on conflict (item_id, requester_id) do update set status = 'completed'
  returning id into v_req_id;

  insert into public.handovers (request_id, item_id, owner_confirmed_at, requester_confirmed_at, completed_at)
  values (v_req_id, v_item_id, now(), now(), now())
  on conflict (request_id) do update set completed_at = now()
  returning id into v_handover_id;
  perform set_config('reusehub.internal_sync', '0', true);

  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);
  insert into public.handover_feedback (handover_id, author_id, target_user_id, rating, comment)
  values (v_handover_id, v_meera, v_aarav, 'no', 'Private comment only author/admin may read');

  -- Aarav (rated owner) MUST NOT see Meera's private feedback comment!
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);
  select count(*) into v_visible_count from public.handover_feedback where handover_id = v_handover_id;
  if v_visible_count <> 0 then
    raise exception 'FAIL: Rated owner read % private feedback rows', v_visible_count;
  end if;

  -- Admin (Rohan) CAN read feedback row
  perform set_config('request.jwt.claims', json_build_object('sub', v_rohan, 'role', 'authenticated')::text, true);
  select count(*) into v_visible_count from public.handover_feedback where handover_id = v_handover_id;
  if v_visible_count <> 1 then
    raise exception 'FAIL: Admin could not read feedback row';
  end if;

  -- Aggregate RPC hides percentage below 3 ratings
  v_summary := public.get_owner_feedback_summary(v_aarav);
  if (v_summary->>'asDescribedPercent') is not null then
    raise exception 'FAIL: Aggregate percentage exposed before 3 ratings: %', v_summary;
  end if;

  -- 3. DB rate limit check (2 allowed, 3rd rejected)
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);
  if not public.check_db_rate_limit('test_phase16', 2, 3600) then
    raise exception 'FAIL: First rate limit call denied';
  end if;
  if not public.check_db_rate_limit('test_phase16', 2, 3600) then
    raise exception 'FAIL: Second rate limit call denied';
  end if;
  if public.check_db_rate_limit('test_phase16', 2, 3600) then
    raise exception 'FAIL: Third rate limit call should be denied';
  end if;

  raise notice 'PASS: Phase 16 trust, safety, private feedback RLS, and DB rate-limit checks succeeded.';
end $$;

rollback;
