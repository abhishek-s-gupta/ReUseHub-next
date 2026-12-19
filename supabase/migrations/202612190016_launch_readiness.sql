-- ReUseHub Phase 18 — Migration 0016: Launch Readiness
--   1. Privacy-friendly event counters (NO personal data, weekly totals RPC)
--   2. In-app feedback inbox (public insert, admin-only select/delete)
--   3. Site-wide status banner singleton (public read, admin-only update)
--   4. Account deletion & anonymisation RPC (preserves completed handover stats)

-- ---------------------------------------------------------------------------
-- 1. Privacy-friendly analytics table (counts only — zero PII)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id bigserial primary key,
  event_type text not null check (event_type in ('signup', 'item_listed', 'request_made', 'handover_completed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_events_type_created_at
  on public.events (event_type, created_at desc);

alter table public.events enable row level security;

revoke all on table public.events from anon;
revoke all on table public.events from authenticated;
grant select on table public.events to authenticated;

drop policy if exists "events_select_admin_only" on public.events;
create policy "events_select_admin_only"
  on public.events for select
  to authenticated
  using (public.is_admin());

create or replace function public.log_anonymous_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'profiles' and tg_op = 'INSERT' then
    insert into public.events (event_type) values ('signup');
  elsif tg_table_name = 'items' and tg_op = 'INSERT' then
    insert into public.events (event_type) values ('item_listed');
  elsif tg_table_name = 'requests' and tg_op = 'INSERT' then
    insert into public.events (event_type) values ('request_made');
  elsif tg_table_name = 'handovers' and tg_op = 'UPDATE'
    and old.completed_at is null and new.completed_at is not null
  then
    insert into public.events (event_type) values ('handover_completed');
  elsif tg_table_name = 'handovers' and tg_op = 'INSERT'
    and new.completed_at is not null
  then
    insert into public.events (event_type) values ('handover_completed');
  end if;
  return new;
end;
$$;

revoke execute on function public.log_anonymous_event() from public, anon, authenticated;

drop trigger if exists trg_event_signup on public.profiles;
create trigger trg_event_signup
  after insert on public.profiles
  for each row execute function public.log_anonymous_event();

drop trigger if exists trg_event_item_listed on public.items;
create trigger trg_event_item_listed
  after insert on public.items
  for each row execute function public.log_anonymous_event();

drop trigger if exists trg_event_request_made on public.requests;
create trigger trg_event_request_made
  after insert on public.requests
  for each row execute function public.log_anonymous_event();

drop trigger if exists trg_event_handover_completed on public.handovers;
create trigger trg_event_handover_completed
  after insert or update on public.handovers
  for each row execute function public.log_anonymous_event();

create or replace function public.get_weekly_event_totals()
returns table (
  week_start date,
  signups integer,
  items_listed integer,
  requests_made integer,
  handovers_completed integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Forbidden: admin access required';
  end if;

  return query
  select
    date_trunc('week', e.created_at)::date as week_start,
    count(*) filter (where e.event_type = 'signup')::integer as signups,
    count(*) filter (where e.event_type = 'item_listed')::integer as items_listed,
    count(*) filter (where e.event_type = 'request_made')::integer as requests_made,
    count(*) filter (where e.event_type = 'handover_completed')::integer as handovers_completed
  from public.events e
  where e.created_at >= now() - interval '8 weeks'
  group by 1
  order by 1 desc;
end;
$$;

revoke execute on function public.get_weekly_event_totals() from public, anon;
grant execute on function public.get_weekly_event_totals() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. In-app feedback inbox (public insert, admin-only select/delete)
-- ---------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(trim(message)) between 5 and 500),
  contact_email text check (contact_email is null or char_length(contact_email) <= 120),
  page_path text check (page_path is null or char_length(page_path) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_created_at
  on public.feedback (created_at desc);

alter table public.feedback enable row level security;

revoke all on table public.feedback from anon, authenticated;
grant insert on table public.feedback to anon, authenticated;
grant select, delete on table public.feedback to authenticated;

drop policy if exists "feedback_insert_public" on public.feedback;
create policy "feedback_insert_public"
  on public.feedback for insert
  to anon, authenticated
  with check (char_length(trim(message)) between 5 and 500);

drop policy if exists "feedback_select_admin_only" on public.feedback;
create policy "feedback_select_admin_only"
  on public.feedback for select
  to authenticated
  using (public.is_admin());

drop policy if exists "feedback_delete_admin_only" on public.feedback;
create policy "feedback_delete_admin_only"
  on public.feedback for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Site-wide status banner (singleton id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.site_notices (
  id integer primary key check (id = 1),
  message text check (message is null or char_length(message) <= 240),
  tone text not null default 'butter' check (tone in ('butter', 'persimmon', 'pine')),
  is_active boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.site_notices (id, message, tone, is_active)
values (1, null, 'butter', false)
on conflict (id) do nothing;

alter table public.site_notices enable row level security;

revoke all on table public.site_notices from anon, authenticated;
grant select on table public.site_notices to anon, authenticated;
grant update on table public.site_notices to authenticated;

drop policy if exists "site_notices_select_public" on public.site_notices;
create policy "site_notices_select_public"
  on public.site_notices for select
  to anon, authenticated
  using (true);

drop policy if exists "site_notices_update_admin_only" on public.site_notices;
create policy "site_notices_update_admin_only"
  on public.site_notices for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Delete my account & anonymise completed handovers
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_role text;
begin
  if v_user is null then
    raise exception 'Unauthorized';
  end if;

  select role into v_role from public.profiles where id = v_user;
  if not found then
    raise exception 'Profile not found';
  end if;

  if v_role = 'admin' then
    raise exception 'Admin accounts must be rotated before deletion';
  end if;

  perform set_config('reusehub.internal_sync', '1', true);

  delete from public.saved_items where user_id = v_user;
  delete from public.notifications where user_id = v_user;
  delete from public.user_blocks where blocker_id = v_user or blocked_id = v_user;
  delete from public.wanted_offers where responder_id = v_user and status = 'pending';
  update public.wanted_posts set status = 'closed' where author_id = v_user and status = 'open';
  update public.items set status = 'archived' where owner_id = v_user and status in ('available', 'reserved');
  delete from public.requests where requester_id = v_user and status in ('pending', 'declined', 'cancelled');

  -- Scrub personal fields on profile while keeping FK integrity for completed handovers
  update public.profiles
  set full_name = 'Deleted member',
      department_id = null,
      avatar_path = null,
      is_suspended = true,
      suspended_at = now(),
      suspended_reason = 'Account deleted by user',
      flagged_for_review = false,
      flag_reason = null
  where id = v_user;

  return jsonb_build_object('ok', true, 'anonymised', true);
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
