-- ReUseHub Phase 2 — Migration 0001: Core Schema, Enums, Indexes, and Profile Trigger
-- Source of truth: docs/ARCHITECTURE.md

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'item_status') then
    create type public.item_status as enum ('available', 'reserved', 'handed_over', 'archived');
  end if;
  if not exists (select 1 from pg_type where typname = 'request_status') then
    create type public.request_status as enum ('pending', 'approved', 'declined', 'cancelled', 'completed');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Lookup tables
-- ---------------------------------------------------------------------------
create table if not exists public.departments (
  id serial primary key,
  name text unique not null check (char_length(trim(name)) between 2 and 60)
);

create table if not exists public.categories (
  id serial primary key,
  name text unique not null check (char_length(trim(name)) between 2 and 60)
);

-- ---------------------------------------------------------------------------
-- 3. Core entity tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 100),
  department_id int references public.departments (id) on delete set null,
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text,
  category_id int references public.categories (id) on delete set null,
  department_id int references public.departments (id) on delete set null,
  condition text not null check (condition in ('like_new', 'good', 'fair')),
  pickup_spot text not null check (char_length(trim(pickup_spot)) between 2 and 120),
  status public.item_status not null default 'available',
  created_at timestamptz not null default now()
);

create table if not exists public.item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  path text not null check (char_length(trim(path)) > 0),
  position int not null default 0 check (position >= 0 and position <= 10)
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  message text check (message is null or char_length(message) <= 500),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (item_id, requester_id)
);

create table if not exists public.handovers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique not null references public.requests (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  owner_confirmed_at timestamptz,
  requester_confirmed_at timestamptz,
  completed_at timestamptz
);

create table if not exists public.saved_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  primary key (user_id, item_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (char_length(trim(type)) between 2 and 60),
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Indexes for common queries
-- ---------------------------------------------------------------------------
create index if not exists idx_items_status_created_at
  on public.items (status, created_at desc);

create index if not exists idx_items_owner_id
  on public.items (owner_id);

create index if not exists idx_items_department_id
  on public.items (department_id);

create index if not exists idx_items_category_id
  on public.items (category_id);

create index if not exists idx_item_images_item_id_pos
  on public.item_images (item_id, position asc);

create index if not exists idx_requests_item_id
  on public.requests (item_id);

create index if not exists idx_requests_requester_id
  on public.requests (requester_id);

create index if not exists idx_handovers_item_id
  on public.handovers (item_id);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, created_at desc)
  where read_at is null;

-- ---------------------------------------------------------------------------
-- 5. Trigger: auto-create public.profiles row when a new auth.users row is added
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_dept_raw text;
  v_dept_id int;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_full_name is null then
    v_full_name := split_part(coalesce(new.email, 'Campus member'), '@', 1);
  end if;

  v_dept_raw := new.raw_user_meta_data ->> 'department_id';
  if v_dept_raw is not null and v_dept_raw ~ '^[0-9]+$' then
    select id into v_dept_id
    from public.departments
    where id = v_dept_raw::int;
  else
    v_dept_id := null;
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (new.id, left(v_full_name, 100), v_dept_id, 'member')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 6. Guard: prevent non-admin users from changing their own role column
-- ---------------------------------------------------------------------------
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if not exists (
      select 1
      from public.profiles
      where id = auth.uid() and role = 'admin'
    ) and auth.role() <> 'service_role' then
      raise exception 'Only administrators may change user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;

create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_role_escalation();
