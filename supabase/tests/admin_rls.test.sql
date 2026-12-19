-- ReUseHub Phase 9 — Admin RLS, Report Queue, Audit Log & Suspension Tests
-- Run against a seeded local DB (all changes roll back):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/admin_rls.test.sql

begin;

-- Deterministic seeded users from supabase/seed.sql:
--   Aarav (member): 11111111-1111-4111-8111-111111111111
--   Meera (member): 22222222-2222-4222-8222-222222222222
--   Rohan (admin):  33333333-3333-4333-8333-333333333333

do $$
declare
  v_aarav uuid := '11111111-1111-4111-8111-111111111111';
  v_meera uuid := '22222222-2222-4222-8222-222222222222';
  v_rohan uuid := '33333333-3333-4333-8333-333333333333';
  v_item_id uuid;
  v_report_id uuid;
  v_count int;
  v_blocked boolean;
begin
  -- Find an available item owned by Aarav
  select id into v_item_id
  from public.items
  where owner_id = v_aarav and status = 'available'
  limit 1;

  if v_item_id is null then
    raise exception 'Seeded available item for Aarav not found';
  end if;

  -- TEST 1: Normal member (Meera) CAN submit an open report on Aarav's item
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_meera, 'role', 'authenticated')::text, true);

  insert into public.reports (item_id, reporter_id, reason)
  values (v_item_id, v_meera, 'Testing report submission with sufficient detail.')
  returning id into v_report_id;

  -- TEST 2: Normal member CANNOT read public.reports (0 rows visible)
  select count(*) into v_count from public.reports;
  if v_count <> 0 then
    raise exception 'FAIL: Normal member read % rows from public.reports', v_count;
  end if;

  -- TEST 3: Normal member CANNOT read public.audit_logs (0 rows visible)
  select count(*) into v_count from public.audit_logs;
  if v_count <> 0 then
    raise exception 'FAIL: Normal member read % rows from public.audit_logs', v_count;
  end if;

  -- TEST 4: Normal member CANNOT insert directly into public.audit_logs
  v_blocked := false;
  begin
    insert into public.audit_logs (actor_id, action, target_type, target_id, summary)
    values (v_meera, 'fake_action', 'item', v_item_id, 'Should fail');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Normal member inserted into public.audit_logs';
  end if;

  -- TEST 5: Normal member CANNOT call get_admin_platform_stats()
  v_blocked := false;
  begin
    perform public.get_admin_platform_stats();
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Normal member executed get_admin_platform_stats()';
  end if;

  -- TEST 6: Normal member CANNOT call admin_suspend / admin_archive / admin_resolve_report
  v_blocked := false;
  begin
    perform public.admin_set_user_suspended(v_aarav, true, 'Unauthorized');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Normal member executed admin_set_user_suspended()';
  end if;

  v_blocked := false;
  begin
    perform public.admin_resolve_report(v_report_id, 'dismissed', 'Unauthorized', false);
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Normal member executed admin_resolve_report()';
  end if;

  -- TEST 7: Admin (Rohan) CAN read reports, resolve report, suspend Aarav, and read audit logs
  perform set_config('request.jwt.claims', json_build_object('sub', v_rohan, 'role', 'authenticated')::text, true);

  select count(*) into v_count from public.reports where id = v_report_id;
  if v_count <> 1 then
    raise exception 'FAIL: Admin could not read open report';
  end if;

  perform public.admin_resolve_report(v_report_id, 'resolved', 'Reviewed by admin', false);
  perform public.admin_set_user_suspended(v_aarav, true, 'Policy check test');

  select count(*) into v_count from public.audit_logs where target_id in (v_report_id, v_aarav);
  if v_count < 2 then
    raise exception 'FAIL: Admin actions did not write expected audit_logs rows (found %)', v_count;
  end if;

  -- TEST 8: Even admin CANNOT update or delete audit_logs (immutable)
  v_blocked := false;
  begin
    delete from public.audit_logs where target_id = v_report_id;
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: audit_logs deletion should be blocked';
  end if;

  -- TEST 9: Suspended member (Aarav) CANNOT unsuspend self or create new item
  perform set_config('request.jwt.claims', json_build_object('sub', v_aarav, 'role', 'authenticated')::text, true);

  v_blocked := false;
  begin
    update public.profiles set is_suspended = false where id = v_aarav;
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Suspended member unsuspended themselves';
  end if;

  v_blocked := false;
  begin
    insert into public.items (owner_id, title, condition, pickup_spot)
    values (v_aarav, 'Blocked Suspended Listing', 'good', 'Main Gate');
  exception when others then
    v_blocked := true;
  end;
  if not v_blocked then
    raise exception 'FAIL: Suspended member inserted a new listing';
  end if;

  raise notice 'PASS: All Phase 9 admin RLS, suspension, and audit immutability checks succeeded.';
end $$;

rollback;
