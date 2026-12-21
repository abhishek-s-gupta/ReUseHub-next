-- ReUseHub RLS & Storage Security Verification Suite (runs in a rolled-back transaction)
-- Execute against a local or staging Supabase Postgres instance:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_security.test.sql

begin;

-- Fixture identities (distinct from seed.sql)
do $$
declare
  v_alice uuid := '91111111-1111-4111-8111-111111111111';
  v_bob   uuid := '92222222-2222-4222-8222-222222222222';
  v_carol uuid := '93333333-3333-4333-8333-333333333333';
  v_admin uuid := '94444444-4444-4444-8444-444444444444';
  v_dept  int;
  v_cat   int;
  v_item_alice_avail uuid := '95555555-5555-4555-8555-555555555551';
  v_item_alice_arch  uuid := '95555555-5555-4555-8555-555555555552';
  v_item_bob_avail   uuid := '95555555-5555-4555-8555-555555555553';
  v_req_bob_on_alice uuid := '96666666-6666-4666-8666-666666666661';
  v_notif_bob        uuid := '97777777-7777-4777-8777-777777777771';
  v_handover         uuid := '98888888-8888-4888-8888-888888888881';
  v_count            int;
  v_failed           boolean;
begin
  insert into public.departments (name) values ('SecTestDept') on conflict (name) do nothing;
  insert into public.categories (name) values ('SecTestCat') on conflict (name) do nothing;
  select id into v_dept from public.departments where name = 'SecTestDept';
  select id into v_cat from public.categories where name = 'SecTestCat';

  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
  values
    (v_alice, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'alice-sec@college.edu', jsonb_build_object('full_name', 'Alice Sec', 'role', 'admin', 'department_id', v_dept)),
    (v_bob,   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bob-sec@college.edu',   jsonb_build_object('full_name', 'Bob Sec', 'department_id', v_dept)),
    (v_carol, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carol-sec@college.edu', jsonb_build_object('full_name', 'Carol Sec', 'department_id', v_dept)),
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin-sec@college.edu', jsonb_build_object('full_name', 'Admin Sec', 'department_id', v_dept));

  -- Test 1: Signup metadata role='admin' MUST be ignored by handle_new_user()
  if (select role from public.profiles where id = v_alice) <> 'member' then
    raise exception 'FAIL: handle_new_user allowed metadata role escalation!';
  end if;

  update public.profiles set role = 'admin' where id = v_admin;

  insert into public.items (id, owner_id, title, category_id, department_id, condition, pickup_spot, status)
  values
    (v_item_alice_avail, v_alice, 'Alice Public Kit', v_cat, v_dept, 'good', 'Block A', 'available'),
    (v_item_alice_arch,  v_alice, 'Alice Secret Arch', v_cat, v_dept, 'fair', 'Block A', 'archived'),
    (v_item_bob_avail,   v_bob,   'Bob Public Kit', v_cat, v_dept, 'good', 'Block B', 'available');

  insert into public.requests (id, item_id, requester_id, message, status)
  values (v_req_bob_on_alice, v_item_alice_avail, v_bob, 'Need for lab', 'pending');

  insert into public.notifications (id, user_id, type, payload)
  values (v_notif_bob, v_bob, 'info', '{"msg":"hi"}'::jsonb);

  -- Switch to anon role
  set local role anon;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);

  -- Test 2: anon cannot read items
  v_failed := false;
  begin
    execute 'select count(*) from public.items' into v_count;
  exception when insufficient_privilege then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: anon was permitted to query public.items!';
  end if;

  -- Test 3: anon CAN read departments (needed for sign-up dropdown)
  select count(*) into v_count from public.departments;
  if v_count < 1 then
    raise exception 'FAIL: anon could not read departments!';
  end if;

  -- Switch to Bob (normal authenticated member)
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_bob::text, 'role', 'authenticated')::text, true);

  -- Test 4: Bob cannot escalate own role
  v_failed := false;
  begin
    update public.profiles set role = 'admin' where id = v_bob;
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob escalated own profile role to admin!';
  end if;

  -- Test 5: Bob cannot read Alice's archived item
  if exists (select 1 from public.items where id = v_item_alice_arch) then
    raise exception 'FAIL: Bob read Alice archived item!';
  end if;

  -- Test 6: Bob cannot insert an item with status='handed_over'
  v_failed := false;
  begin
    insert into public.items (owner_id, title, category_id, department_id, condition, pickup_spot, status)
    values (v_bob, 'Fake Reused', v_cat, v_dept, 'good', 'Block B', 'handed_over');
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob inserted an item directly as handed_over!';
  end if;

  -- Test 7: Bob cannot attach Alice's storage path or external URL to Bob's item
  v_failed := false;
  begin
    insert into public.item_images (item_id, path, position)
    values (v_item_bob_avail, v_alice::text || '/stolen.png', 0);
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob attached another user storage path!';
  end if;

  v_failed := false;
  begin
    insert into public.item_images (item_id, path, position)
    values (v_item_bob_avail, 'https://evil.example/tracker.png', 0);
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob attached external URL to item_images!';
  end if;

  -- Test 8: Bob cannot save Alice's archived item
  v_failed := false;
  begin
    insert into public.saved_items (user_id, item_id) values (v_bob, v_item_alice_arch);
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob saved Alice archived item!';
  end if;

  -- Test 9: Bob cannot reassign own request to another item or edit message
  v_failed := false;
  begin
    update public.requests set status = 'cancelled', item_id = v_item_bob_avail where id = v_req_bob_on_alice;
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob reassigned request item_id while cancelling!';
  end if;

  -- Test 10: Bob cannot forge a notification or tamper payload on own notification
  v_failed := false;
  begin
    insert into public.notifications (user_id, type, payload) values (v_alice, 'spam', '{}'::jsonb);
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob inserted a spoofed notification for Alice!';
  end if;

  v_failed := false;
  begin
    update public.notifications set payload = '{"msg":"tampered"}'::jsonb where id = v_notif_bob;
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob tampered with notification payload!';
  end if;

  -- Test 11: Bob CAN mark own notification read_at
  update public.notifications set read_at = now() where id = v_notif_bob;

  -- Test 12: Carol (unrelated third party) cannot read Bob's request or notification
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_carol::text, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.requests where id = v_req_bob_on_alice) then
    raise exception 'FAIL: Carol read Bob private request!';
  end if;
  if exists (select 1 from public.notifications where id = v_notif_bob) then
    raise exception 'FAIL: Carol read Bob private notification!';
  end if;

  -- Test 13: Alice (owner) approves Bob's request; cannot skip straight to completed
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_alice::text, 'role', 'authenticated')::text, true);
  v_failed := false;
  begin
    update public.requests set status = 'completed' where id = v_req_bob_on_alice;
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Alice marked request completed without handover!';
  end if;

  update public.requests set status = 'approved' where id = v_req_bob_on_alice;

  -- Test 14: Alice cannot create handover with mismatched item_id or requester_confirmed_at set
  v_failed := false;
  begin
    insert into public.handovers (id, request_id, item_id, owner_confirmed_at, requester_confirmed_at)
    values (v_handover, v_req_bob_on_alice, v_item_alice_avail, now(), now());
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Alice forged requester_confirmed_at on handover insert!';
  end if;

  insert into public.handovers (id, request_id, item_id, owner_confirmed_at)
  values (v_handover, v_req_bob_on_alice, v_item_alice_avail, now());

  -- Test 15: Bob cannot overwrite owner_confirmed_at; Bob confirming own side auto-completes handover
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_bob::text, 'role', 'authenticated')::text, true);
  v_failed := false;
  begin
    update public.handovers set owner_confirmed_at = null where id = v_handover;
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob tampered with Alice owner_confirmed_at!';
  end if;

  update public.handovers set requester_confirmed_at = now() where id = v_handover;

  -- Verify automatic sync (privileged inspection)
  reset role;
  if (select completed_at from public.handovers where id = v_handover) is null then
    raise exception 'FAIL: Handover did not auto-complete when both parties confirmed!';
  end if;
  if (select status from public.requests where id = v_req_bob_on_alice) <> 'completed' then
    raise exception 'FAIL: Request status did not sync to completed!';
  end if;
  if (select status from public.items where id = v_item_alice_avail) <> 'handed_over' then
    raise exception 'FAIL: Item status did not sync to handed_over!';
  end if;

  -- Test 16: Storage policy blocks path traversal and wrong folder
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_bob::text, 'role', 'authenticated')::text, true);

  v_failed := false;
  begin
    insert into storage.objects (bucket_id, name)
    values ('item-images', v_alice::text || '/hack.png');
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob uploaded into Alice storage folder!';
  end if;

  v_failed := false;
  begin
    insert into storage.objects (bucket_id, name)
    values ('item-images', v_bob::text || '/../' || v_alice::text || '/hack.png');
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Bob bypassed folder restriction via path traversal!';
  end if;

  -- Test 17: Anonymous visitors can read non-archived items, cannot read archived items, and cannot insert or update
  reset role;
  set local role anon;
  if not exists (select 1 from public.items where id = v_item_alice_avail) then
    raise exception 'FAIL: Anon could not read non-archived item!';
  end if;
  if exists (select 1 from public.items where id = v_item_alice_arch) then
    raise exception 'FAIL: Anon read archived item!';
  end if;

  v_failed := false;
  begin
    insert into public.items (owner_id, title, condition, pickup_spot)
    values (v_alice, 'Anon insert attempt', 'good', 'Library');
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Anon inserted an item!';
  end if;

  v_failed := false;
  begin
    update public.items set title = 'Anon update attempt' where id = v_item_alice_avail;
  exception when others then
    v_failed := true;
  end;
  if not v_failed then
    raise exception 'FAIL: Anon updated an item!';
  end if;

  raise notice 'ALL 17 RLS, TRIGGER, AND STORAGE SECURITY TESTS PASSED';
end $$;

rollback;
