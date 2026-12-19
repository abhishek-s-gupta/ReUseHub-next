-- ReUseHub Phase 6 — Principal Engineer Adversarial Break-It SQL Suite
-- Runs inside a rolled-back transaction against a live Supabase Postgres instance:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/handover_concurrency.test.sql

begin;

do $$
declare
  v_owner uuid := '81111111-1111-4111-8111-111111111111';
  v_req_a uuid := '82222222-2222-4222-8222-222222222222';
  v_req_b uuid := '83333333-3333-4333-8333-833333333333';
  v_carol uuid := '84444444-4444-4444-8444-444444444444';
  v_dept  int;
  v_cat   int;
  v_item  uuid := '85555555-5555-4555-8555-555555555551';
  v_item2 uuid := '85555555-5555-4555-8555-555555555552';
  v_r1    uuid := '86666666-6666-4666-8666-666666666661';
  v_r2    uuid := '86666666-6666-4666-8666-666666666662';
  v_r3    uuid := '86666666-6666-4666-8666-666666666663';
  v_failed boolean;
  v_notif_before int;
  v_notif_after int;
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
    (v_req_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'reqb-rpc@college.edu',  '{"full_name":"Requester B"}'),
    (v_carol, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carol-rpc@college.edu', '{"full_name":"Carol Rpc"}');

  insert into public.items (id, owner_id, title, category_id, department_id, condition, pickup_spot, status)
  values
    (v_item,  v_owner, 'Oscilloscope Probe', v_cat, v_dept, 'good', 'Lab 3', 'available'),
    (v_item2, v_owner, 'Breadboard Pack',    v_cat, v_dept, 'good', 'Lab 4', 'available');

  insert into public.requests (id, item_id, requester_id, message, status)
  values
    (v_r1, v_item,  v_req_a, 'First request',  'pending'),
    (v_r2, v_item,  v_req_b, 'Second request', 'pending'),
    (v_r3, v_item2, v_req_a, 'Archive test',   'pending');

  set local role authenticated;

  -- Attack 1: NULL request_id must fail cleanly
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  v_failed := false;
  begin
    perform public.approve_request(null);
  exception when others then v_failed := true;
  end;
  if not v_failed then raise exception 'FAIL: NULL approve_request succeeded'; end if;

  -- Attack 2: Non-owner / wrong user cannot approve, decline, or confirm
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_carol::text, 'role', 'authenticated')::text, true);
  v_failed := false;
  begin perform public.approve_request(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Wrong user approved request'; end if;

  v_failed := false;
  begin perform public.decline_request(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Wrong user declined request'; end if;

  v_failed := false;
  begin perform public.cancel_request(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Wrong user cancelled request'; end if;

  v_failed := false;
  begin perform public.confirm_handover(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Wrong user confirmed handover'; end if;

  -- Attack 3: Owner approves r1 -> r2 auto-declined; second approval (race) MUST FAIL
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  v_res := public.approve_request(v_r1);
  if (v_res ->> 'declined_count')::int <> 1 then
    raise exception 'FAIL: Expected 1 auto-declined request, got %', v_res;
  end if;

  v_failed := false;
  begin perform public.approve_request(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Repeated approve_request on approved request succeeded'; end if;

  v_failed := false;
  begin perform public.approve_request(v_r2); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Race/second approve_request succeeded on reserved item'; end if;

  -- Attack 4: Owner confirms handover, then REPEATS call -> MUST NOT spam notifications
  v_res := public.confirm_handover(v_r1);
  if (v_res ->> 'completed')::boolean then raise exception 'FAIL: Completed with 1 confirmation'; end if;

  reset role;
  select count(*) into v_notif_before from public.notifications where user_id = v_req_a and type = 'handover_confirmation_needed';
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  v_res := public.confirm_handover(v_r1);
  if not (v_res ->> 'already_confirmed')::boolean then
    raise exception 'FAIL: Expected already_confirmed=true on repeat call';
  end if;
  reset role;
  select count(*) into v_notif_after from public.notifications where user_id = v_req_a and type = 'handover_confirmation_needed';
  if v_notif_after <> v_notif_before then
    raise exception 'FAIL: Repeated confirm_handover spammed duplicate notification (% -> %)', v_notif_before, v_notif_after;
  end if;

  -- Attack 5: Requester cancels approved r1 -> item returns to available AND stale handover row deleted!
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_req_a::text, 'role', 'authenticated')::text, true);
  v_res := public.cancel_request(v_r1);
  if not (v_res ->> 'item_reopened')::boolean then raise exception 'FAIL: Item not reopened'; end if;

  reset role;
  if exists (select 1 from public.handovers where request_id = v_r1) then
    raise exception 'FAIL: Stale incomplete handover row was NOT deleted on cancel';
  end if;

  -- Attack 6: Cancelled-then-approved MUST FAIL
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  v_failed := false;
  begin perform public.approve_request(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Cancelled request was approved!'; end if;

  -- Attack 7: Repeated cancel MUST FAIL
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_req_a::text, 'role', 'authenticated')::text, true);
  v_failed := false;
  begin perform public.cancel_request(v_r1); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: Repeated cancel succeeded!'; end if;

  -- Attack 8: Owner archives reserved item2 -> r3 auto-declined, handover cleaned, requester notified
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner::text, 'role', 'authenticated')::text, true);
  perform public.approve_request(v_r3);
  update public.items set status = 'archived' where id = v_item2;

  -- Attack 9: Handover confirm on archived item MUST FAIL
  v_failed := false;
  begin perform public.confirm_handover(v_r3); exception when others then v_failed := true; end;
  if not v_failed then raise exception 'FAIL: confirm_handover succeeded on archived item!'; end if;

  reset role;
  if (select status from public.requests where id = v_r3) <> 'declined' then
    raise exception 'FAIL: Archiving reserved item did not decline approved request!';
  end if;
  if exists (select 1 from public.handovers where request_id = v_r3) then
    raise exception 'FAIL: Archiving reserved item left stale handover row!';
  end if;

  raise notice 'ALL 9 PRINCIPAL ENGINEER BREAK-IT TESTS PASSED';
end $$;

rollback;
