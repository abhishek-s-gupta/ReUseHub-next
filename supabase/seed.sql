-- ReUseHub Phase 2 — Seed Data
-- Run with: supabase db reset  (or psql against your dev Supabase project)
-- Idempotent: safe to re-run without creating duplicate rows.
--
-- Demo accounts (LOCAL DEV ONLY — do not use these credentials in production):
--   1. ayushi@college.edu / Ayushi@2007        (ECS member)
--   2. meera@college.edu  / ReUseHubDemo!2026  (Mechanical member)
--   3. rohan@college.edu  / ReUseHubDemo!2026  (Library / Admin)

-- ---------------------------------------------------------------------------
-- 1. Departments
-- ---------------------------------------------------------------------------
insert into public.departments (name) values
  ('ECS'),
  ('Mechanical'),
  ('Library'),
  ('Civil'),
  ('Computer'),
  ('IT'),
  ('EXTC'),
  ('First Year'),
  ('Hostel')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Categories
-- ---------------------------------------------------------------------------
insert into public.categories (name) values
  ('Lab kits'),
  ('Textbooks'),
  ('Electronics'),
  ('Drawing tools'),
  ('Stationery'),
  ('Calculators'),
  ('Workshop tools'),
  ('Project materials')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Three demo auth users (trigger creates public.profiles rows automatically)
-- ---------------------------------------------------------------------------
do $$
declare
  v_ayushi uuid := '11111111-1111-4111-8111-111111111111';
  v_meera uuid := '22222222-2222-4222-8222-222222222222';
  v_rohan uuid := '33333333-3333-4333-8333-333333333333';
  v_ayushi_pw_hash text := crypt('Ayushi@2007', gen_salt('bf'));
  v_pw_hash text := crypt('ReUseHubDemo!2026', gen_salt('bf'));
  v_dept_ecs int;
  v_dept_mech int;
  v_dept_lib int;
begin
  select id into v_dept_ecs from public.departments where name = 'ECS';
  select id into v_dept_mech from public.departments where name = 'Mechanical';
  select id into v_dept_lib from public.departments where name = 'Library';

  -- User 1: Ayushi Sharma (ECS)
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values (
    v_ayushi, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'ayushi@college.edu', v_ayushi_pw_hash, now(), '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', 'Ayushi Sharma', 'department_id', v_dept_ecs),
    now(), now()
  ) on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    v_ayushi, v_ayushi, v_ayushi::text,
    jsonb_build_object('sub', v_ayushi::text, 'email', 'ayushi@college.edu'),
    'email', now(), now(), now()
  ) on conflict (id) do nothing;

  -- User 2: Meera Kulkarni (Mechanical)
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values (
    v_meera, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'meera@college.edu', v_pw_hash, now(), '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', 'Meera Kulkarni', 'department_id', v_dept_mech),
    now(), now()
  ) on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    v_meera, v_meera, v_meera::text,
    jsonb_build_object('sub', v_meera::text, 'email', 'meera@college.edu'),
    'email', now(), now(), now()
  ) on conflict (id) do nothing;

  -- User 3: Rohan Deshmukh (Library Admin)
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values (
    v_rohan, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'rohan@college.edu', v_pw_hash, now(), '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', 'Rohan Deshmukh', 'department_id', v_dept_lib),
    now(), now()
  ) on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    v_rohan, v_rohan, v_rohan::text,
    jsonb_build_object('sub', v_rohan::text, 'email', 'rohan@college.edu'),
    'email', now(), now(), now()
  ) on conflict (id) do nothing;

  -- Promote Rohan to campus admin for moderation testing
  update public.profiles set role = 'admin', department_id = v_dept_lib where id = v_rohan;
  update public.profiles set department_id = v_dept_ecs where id = v_ayushi;
  update public.profiles set department_id = v_dept_mech where id = v_meera;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Twelve realistic campus items across departments & categories
-- ---------------------------------------------------------------------------
insert into public.items (
  id, owner_id, title, description, category_id, department_id, condition, pickup_spot, status, created_at
)
values
  (
    'a0000000-0000-4000-8000-000000000001',
    '22222222-2222-4222-8222-222222222222',
    'Engineering drawing kit',
    'Mini drafter, set squares, compass box, and clip board. Used cleanly for Sem 1 EG.',
    (select id from public.categories where name = 'Drawing tools'),
    (select id from public.departments where name = 'Mechanical'),
    'good',
    'Block A, Drafting Hall',
    'available',
    now() - interval '2 hours'
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'Arduino starter set',
    'Complete kit with UNO board, breadboard, jumper cables, ultrasonic sensor, and servo.',
    (select id from public.categories where name = 'Electronics'),
    (select id from public.departments where name = 'ECS'),
    'good',
    'Block C, Lab 2',
    'reserved',
    now() - interval '1 day'
  ),
  (
    'a0000000-0000-4000-8000-000000000003',
    '33333333-3333-4333-8333-333333333333',
    'Sem 3 textbook bundle',
    'Four core engineering textbooks: Data Structures, Discrete Math, Signals, and DBMS.',
    (select id from public.categories where name = 'Textbooks'),
    (select id from public.departments where name = 'Library'),
    'good',
    'Central Library Return Desk',
    'available',
    now() - interval '2 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111111',
    'Soldering iron kit',
    'Temperature-controlled 60W soldering iron, stand, sponge, and spare tin coil.',
    (select id from public.categories where name = 'Workshop tools'),
    (select id from public.departments where name = 'ECS'),
    'good',
    'Block C, Robotics Corner',
    'available',
    now() - interval '3 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000005',
    '22222222-2222-4222-8222-222222222222',
    'Scientific calculator',
    'Casio fx-991EX ClassWiz with slide cover. Fresh battery installed last month.',
    (select id from public.categories where name = 'Calculators'),
    (select id from public.departments where name = 'First Year'),
    'like_new',
    'Block B, Reading Room',
    'available',
    now() - interval '4 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000006',
    '33333333-3333-4333-8333-333333333333',
    'Chart paper rolls',
    'Pack of six unused A1 ivory drawing sheets inside a protective carry tube.',
    (select id from public.categories where name = 'Stationery'),
    (select id from public.departments where name = 'Hostel'),
    'like_new',
    'Hostel Common Room',
    'available',
    now() - interval '5 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000007',
    '11111111-1111-4111-8111-111111111111',
    'Digital multimeter',
    'Handheld autoranging multimeter with test probes and working continuity buzzer.',
    (select id from public.categories where name = 'Lab kits'),
    (select id from public.departments where name = 'EXTC'),
    'good',
    'Block D, Circuits Lab',
    'available',
    now() - interval '6 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000008',
    '22222222-2222-4222-8222-222222222222',
    'Vernier caliper set',
    'Stainless steel 150mm analog caliper in padded case. Great for workshop labs.',
    (select id from public.categories where name = 'Workshop tools'),
    (select id from public.departments where name = 'Mechanical'),
    'like_new',
    'Workshop Bay 3',
    'handed_over',
    now() - interval '8 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000009',
    '33333333-3333-4333-8333-333333333333',
    'Computer Networks reference book',
    'Clean paperback edition with zero torn pages and light pencil notes in chapter 4.',
    (select id from public.categories where name = 'Textbooks'),
    (select id from public.departments where name = 'Computer'),
    'fair',
    'Central Library Desk',
    'available',
    now() - interval '9 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000010',
    '11111111-1111-4111-8111-111111111111',
    'Raspberry Pi enclosure and fan',
    'Black ABS case with quiet 5V cooling fan and copper heatsink kit.',
    (select id from public.categories where name = 'Electronics'),
    (select id from public.departments where name = 'IT'),
    'like_new',
    'Block C, Room 304',
    'available',
    now() - interval '10 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000011',
    '22222222-2222-4222-8222-222222222222',
    'Surveying field notebook pack',
    'Three unused hardbound civil surveying record books left over from studio.',
    (select id from public.categories where name = 'Stationery'),
    (select id from public.departments where name = 'Civil'),
    'like_new',
    'Civil Block Lobby',
    'available',
    now() - interval '12 days'
  ),
  (
    'a0000000-0000-4000-8000-000000000012',
    '33333333-3333-4333-8333-333333333333',
    'Acrylic prototype sheet offcuts',
    'Clean 3mm clear and matte acrylic pieces useful for IDEA Lab laser-cutting projects.',
    (select id from public.categories where name = 'Project materials'),
    (select id from public.departments where name = 'ECS'),
    'good',
    'IDEA Lab-1 Table 2',
    'available',
    now() - interval '14 days'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Sample requests & one completed handover (for realistic Phase 5–7 testing)
-- ---------------------------------------------------------------------------
insert into public.requests (id, item_id, requester_id, message, status, created_at)
values
  (
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    '22222222-2222-4222-8222-222222222222',
    'Can pick it up after the 2 PM lab session near Block C.',
    'approved',
    now() - interval '18 hours'
  ),
  (
    'b0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000008',
    '11111111-1111-4111-8111-111111111111',
    'Needed for our mini-project enclosure measurements.',
    'approved',
    now() - interval '7 days'
  ),
  (
    'b0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000001',
    '33333333-3333-4333-8333-333333333333',
    'Holding this for a first-year student from the hostel desk.',
    'pending',
    now() - interval '1 hour'
  )
on conflict (id) do nothing;

insert into public.handovers (id, request_id, item_id, owner_confirmed_at, requester_confirmed_at, completed_at)
values
  (
    'c0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000008',
    now() - interval '6 days',
    now() - interval '6 days',
    now() - interval '6 days'
  )
on conflict (id) do nothing;

update public.requests
set status = 'completed'
where id = 'b0000000-0000-4000-8000-000000000002'
  and status = 'approved';

update public.categories set estimated_value = 1800 where name = 'Lab kits' and estimated_value = 0;
update public.categories set estimated_value = 650  where name = 'Textbooks' and estimated_value = 0;
update public.categories set estimated_value = 1500 where name = 'Electronics' and estimated_value = 0;
update public.categories set estimated_value = 700  where name = 'Drawing tools' and estimated_value = 0;
update public.categories set estimated_value = 250  where name = 'Stationery' and estimated_value = 0;
update public.categories set estimated_value = 1200 where name = 'Calculators' and estimated_value = 0;
update public.categories set estimated_value = 1400 where name = 'Workshop tools' and estimated_value = 0;
update public.categories set estimated_value = 600  where name = 'Project materials' and estimated_value = 0;

insert into public.notifications (id, user_id, type, payload, read_at, created_at)
values
  (
    'd0000000-0000-4000-8000-000000000001',
    '22222222-2222-4222-8222-222222222222',
    'request_approved',
    '{"item_title":"Arduino starter set","pickup_spot":"Block C, Lab 2"}'::jsonb,
    null,
    now() - interval '12 hours'
  ),
  (
    'd0000000-0000-4000-8000-000000000002',
    '22222222-2222-4222-8222-222222222222',
    'request_received',
    '{"item_title":"Engineering drawing kit","requester_name":"Rohan Deshmukh"}'::jsonb,
    null,
    now() - interval '55 minutes'
  )
on conflict (id) do nothing;
