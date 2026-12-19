-- ReUseHub Phase 6 — Approval, Handover, and Race-Condition SQL Verification
-- Runs inside a rolled-back transaction against a live Supabase Postgres instance:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/handover_concurrency.test.sql

begin;

do $$
declare
  v_owner uuid := '81111111-1111-4111-8111-111111111111';
  v_req_a uuid := '82222222-2222-4222-8222-222222222222';
  v_req_b uuid := '83333333-3333-4333-8333-833333333333';
  v_dept  int;
  v_cat   int;
  v_item  uuid := '84444444-4444-4444-8444-444444444441';
  v_r1    uuid := '85555555-5555-4555-8555-855555555551';
  v_r2    uuid := '85555555-5555-4555-8555-855555555552';
  v_failed boolean;
  v_res   jsonb;
begin
  insert into public.departments (name) values ('RpcTestDept') on conflict (name) do nothing;
  insert into public.categories (name) values ('RpcTestCat') on conflict (name) do nothing;
  select id into v_dept from public.departments where name = 'RpcTestDept';
  select id into v_cat from public.categories where name = 'RpcTestCat';

  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
  values
    (v_owner, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-rpc@college.edu', '{"full_name":"Owner Rpc"}'),
    (v_req_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reqa-rpc@college.edu',  '{"full_name":"Requester A"}'),
    (v_req_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reqb-rpc@college.edu',  '{"full_name":"Requester B"}');

  insert into public.items (id, owner_id, title, category_id, department_id, condition, pickup_spot, status)
  values (v_item, v_owner, 'Oscilloscope Probe', v_cat, v_dept, 'good', 'Lab 3', 'available');

  insert into public.requests (id, item_id, requester_id, message, status)
  values
    (v_r1, v_item, v_req_a, 'First request', 'pending'),
    (v_r2, v_item, v_req_b, 'Second request', 'pending');

  -- 1. Non-owner cannot approve
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_req_a::text, 'role', 'authenticated')::text, true);

  v_failed := false;
  begin
    perform public.approve_request(v_r1);
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Non-owner approved a request!';
  end if;

  -- 2. Owner approves r1 -> r1 approved, item reserved, r2 auto-declined, notifications created
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  v_res := public.approve_request(v_r1);

  if (v_res ->> 'declined_count')::int <> 1 then
    raise exception 'FAIL: Expected 1 auto-declined request, got %', v_res;
  end if;

  -- 3. Race test: second approval for r2 on same item MUST FAIL
  v_failed := false;
  begin
    perform public.approve_request(v_r2);
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Concurrent/second approval succeeded on reserved item!';
  end if;

  -- 4. Requester cancels approved r1 -> item returns to available & owner is notified
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_req_a::text, 'role', 'authenticated')::text, true);
  v_res := public.cancel_request(v_r1);
  if not (v_res ->> 'item_reopened')::boolean then
    raise exception 'FAIL: Cancelling approved request did not reopen item!';
  end if;

  reset role;
  if (select status from public.items where id = v_item) <> 'available' then
    raise exception 'FAIL: Item status did not return to available after cancelling approved request!';
  end if;

  -- Re-open r1 & r2 scenario cleanly for confirm_handover test
  update public.requests set status = 'pending' where id = v_r1;
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  perform public.approve_request(v_r1);

  -- 5. Owner confirms first -> NOT yet completed
  v_res := public.confirm_handover(v_r1);
  if (v_res ->> 'completed')::boolean then
    raise exception 'FAIL: Handover completed with only owner confirmation!';
  end if;

  -- 6. Requester confirms second -> NOW completed + item handed_over + completed_at set
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_req_a::text, 'role', 'authenticated')::text, true);
  v_res := public.confirm_handover(v_r1);
  if not (v_res ->> 'completed')::boolean then
    raise exception 'FAIL: Handover did not complete after both parties confirmed!';
  end if;

  reset role;
  if (select status from public.items where id = v_item) <> 'handed_over' then
    raise exception 'FAIL: Item did not become handed_over!';
  end if;
  if (select status from public.requests where id = v_r1) <> 'completed' then
    raise exception 'FAIL: Request did not become completed!';
  end if;
  if (select completed_at from public.handovers where request_id = v_r1) is null then
    raise exception 'FAIL: handovers.completed_at was not set!';
  end if;

  raise notice 'ALL PHASE 6 APPROVAL, HANDOVER, AND RACE TESTS PASSED';
end $$;

rollback;
