-- ReUseHub Phase 13 — Live Presentation Demo Seed Script
-- Run AFTER migrations 0001–0010 and base supabase/seed.sql:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed_demo.sql
-- Idempotent: safe to re-run before every rehearsal/demo.
--
-- DEMO ACCOUNTS ONLY (NEVER use in real production):
--   Owner / Presenter 1: aarav@college.edu  / ReUseHubDemo!2026 (ECS member)
--   Requester / User 2:  meera@college.edu  / ReUseHubDemo!2026 (Mechanical member)
--   Admin / Moderator:   rohan@college.edu  / ReUseHubDemo!2026 (Library admin)

do $$
declare
  v_aarav uuid := '11111111-1111-4111-8111-111111111111';
  v_meera uuid := '22222222-2222-4222-8222-222222222222';
  v_rohan uuid := '33333333-3333-4333-8333-333333333333';

  v_cat_lab int;
  v_cat_books int;
  v_cat_elec int;
  v_cat_draw int;
  v_cat_calc int;

  v_dept_ecs int;
  v_dept_mech int;
  v_dept_civil int;
  v_dept_cs int;

  v_item_arduino uuid := 'aaaaaaaa-1111-4aaa-8aaa-111111111101';
  v_item_scope uuid := 'aaaaaaaa-1111-4aaa-8aaa-111111111102';
  v_item_drafter uuid := 'aaaaaaaa-1111-4aaa-8aaa-111111111103';
  v_item_calc uuid := 'aaaaaaaa-1111-4aaa-8aaa-111111111104';
  v_item_books uuid := 'aaaaaaaa-1111-4aaa-8aaa-111111111105';
  v_item_flagged uuid := 'aaaaaaaa-1111-4aaa-8aaa-111111111106';

  v_req_done_1 uuid := 'bbbbbbbb-1111-4bbb-8bbb-111111111101';
  v_req_done_2 uuid := 'bbbbbbbb-1111-4bbb-8bbb-111111111102';
  v_req_done_3 uuid := 'bbbbbbbb-1111-4bbb-8bbb-111111111103';
  v_req_pending uuid := 'bbbbbbbb-1111-4bbb-8bbb-111111111104';
begin
  -- Guard: require base seed users to exist
  if not exists (select 1 from public.profiles where id = v_aarav)
    or not exists (select 1 from public.profiles where id = v_meera)
    or not exists (select 1 from public.profiles where id = v_rohan)
  then
    raise exception 'Base demo users missing. Run supabase/seed.sql first.';
  end if;

  select id into v_cat_lab from public.categories where name = 'Lab kits';
  select id into v_cat_books from public.categories where name = 'Textbooks';
  select id into v_cat_elec from public.categories where name = 'Electronics';
  select id into v_cat_draw from public.categories where name = 'Drawing tools';
  select id into v_cat_calc from public.categories where name = 'Calculators';

  select id into v_dept_ecs from public.departments where name = 'ECS';
  select id into v_dept_mech from public.departments where name = 'Mechanical';
  select id into v_dept_civil from public.departments where name = 'Civil';
  select id into v_dept_cs from public.departments where name = 'Computer';

  -- Mark internal context so completed historical handovers seed cleanly
  perform set_config('reusehub.internal_sync', '1', true);

  -- Demo items spanning available, handed_over, and one flagged listing for /admin/reports
  insert into public.items (id, owner_id, title, description, category_id, department_id, condition, pickup_spot, status, created_at) values
    (v_item_arduino, v_aarav, 'Arduino Uno R3 Starter Kit', 'Includes breadboard, jumper wires, ultrasonic sensor, and servo motor. Used in Sem 3 IDEA Lab.', v_cat_elec, v_dept_ecs, 'like_new', 'IDEA Lab Desk 2', 'available', now() - interval '2 days'),
    (v_item_scope, v_aarav, 'Soldering Iron & Brass Tip Cleaner', '60W temperature-controlled iron with stand and half spool of solder wire.', v_cat_lab, v_dept_ecs, 'good', 'ECE Block Room 204', 'handed_over', now() - interval '45 days'),
    (v_item_drafter, v_meera, 'Mini Drafter + Steel Ruler Set', 'Clean alignment, includes zip pouch. Great for First Year engineering graphics.', v_cat_draw, v_dept_civil, 'good', 'Civil Atrium Bench', 'handed_over', now() - interval '28 days'),
    (v_item_calc, v_meera, 'Casio fx-991EX ClassWiz Calculator', 'Solar powered, no scratches on screen. Passed final year exams with it.', v_cat_calc, v_dept_mech, 'like_new', 'Library Ground Floor', 'handed_over', now() - interval '12 days'),
    (v_item_books, v_rohan, 'Data Structures & Algorithms Pack (2 Books)', 'Slightly highlighted margins, all pages intact.', v_cat_books, v_dept_cs, 'good', 'Central Library Desk', 'available', now() - interval '1 day'),
    (v_item_flagged, v_aarav, 'Old Workshop Safety Goggles (Scratchy)', 'Backup goggles — listed purely to demonstrate admin report moderation queue.', v_cat_lab, v_dept_mech, 'fair', 'Workshop Gate', 'available', now() - interval '3 days')
  on conflict (id) do nothing;

  -- Historical completed requests & handovers (populates /dashboard chart & /impact views)
  insert into public.requests (id, item_id, requester_id, message, status, created_at) values
    (v_req_done_1, v_item_scope, v_meera, 'Need this for our mini-project PCB assembly.', 'completed', now() - interval '44 days'),
    (v_req_done_2, v_item_drafter, v_aarav, 'Passing this along to my junior batchmate.', 'completed', now() - interval '27 days'),
    (v_req_done_3, v_item_calc, v_rohan, 'Keeping at the library loan desk.', 'completed', now() - interval '11 days'),
    (v_req_pending, v_item_arduino, v_meera, 'Would love to borrow this for tomorrow''s robotics workshop!', 'pending', now() - interval '2 hours')
  on conflict (id) do nothing;

  insert into public.handovers (request_id, item_id, owner_confirmed_at, requester_confirmed_at, completed_at) values
    (v_req_done_1, v_item_scope, now() - interval '42 days', now() - interval '42 days', now() - interval '42 days'),
    (v_req_done_2, v_item_drafter, now() - interval '25 days', now() - interval '25 days', now() - interval '25 days'),
    (v_req_done_3, v_item_calc, now() - interval '10 days', now() - interval '10 days', now() - interval '10 days')
  on conflict (request_id) do nothing;

  -- Saved item bookmark for Meera
  insert into public.saved_items (user_id, item_id) values
    (v_meera, v_item_books)
  on conflict (user_id, item_id) do nothing;

  -- Sample open report for Admin demo (/admin/reports)
  insert into public.reports (item_id, reporter_id, reason, status)
  select v_item_flagged, v_meera, 'Listing description mentions heavy scratches; please verify photo accuracy.', 'open'
  where not exists (
    select 1 from public.reports where item_id = v_item_flagged and reporter_id = v_meera and status = 'open'
  );

  -- Fresh unread notification for Aarav (bell badge lights up on demo start)
  insert into public.notifications (user_id, type, payload)
  select v_aarav, 'request_received', jsonb_build_object(
    'item_id', v_item_arduino,
    'item_title', 'Arduino Uno R3 Starter Kit',
    'requester_name', 'Meera Patel'
  )
  where not exists (
    select 1 from public.notifications
    where user_id = v_aarav and type = 'request_received' and payload->>'item_id' = v_item_arduino::text
  );

  raise notice 'Demo presentation seed completed cleanly.';
end $$;
