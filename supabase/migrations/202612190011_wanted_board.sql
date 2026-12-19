-- ReUseHub — Migration 0011: Wanted Board (wanted_posts & wanted_offers)

-- ---------------------------------------------------------------------------
-- 1. Enums (idempotent)
-- ---------------------------------------------------------------------------
do $$
begin
  create type public.wanted_status as enum ('open', 'fulfilled', 'closed');
exception when duplicate_object then
  null;
end $$;

do $$
begin
  create type public.offer_status as enum ('pending', 'accepted', 'declined', 'withdrawn');
exception when duplicate_object then
  null;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------
create table if not exists public.wanted_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text check (description is null or char_length(description) <= 1000),
  category_id int references public.categories (id) on delete set null,
  needed_by date,
  status public.wanted_status not null default 'open',
  expires_at timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now()
);

create table if not exists public.wanted_offers (
  id uuid primary key default gen_random_uuid(),
  wanted_id uuid not null references public.wanted_posts (id) on delete cascade,
  responder_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid references public.items (id) on delete set null,
  message text check (message is null or char_length(message) <= 500),
  status public.offer_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (wanted_id, responder_id)
);

-- ---------------------------------------------------------------------------
-- 3. Indexes (full-text search + feed filtering)
-- ---------------------------------------------------------------------------
create index if not exists idx_wanted_posts_fts
  on public.wanted_posts using gin (
    to_tsvector('english', title || ' ' || coalesce(description, ''))
  );

create index if not exists idx_wanted_posts_open_feed
  on public.wanted_posts (status, expires_at, created_at desc)
  where status = 'open';

create index if not exists idx_wanted_offers_wanted_status
  on public.wanted_offers (wanted_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. Suspension & immutability guard triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_block_suspended_wanted_post_insert on public.wanted_posts;
create trigger trg_block_suspended_wanted_post_insert
  before insert on public.wanted_posts
  for each row execute function public.block_suspended_member_action();

drop trigger if exists trg_block_suspended_wanted_offer_insert on public.wanted_offers;
create trigger trg_block_suspended_wanted_offer_insert
  before insert on public.wanted_offers
  for each row execute function public.block_suspended_member_action();

create or replace function public.guard_wanted_post_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id
      or new.author_id is distinct from old.author_id
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Cannot change immutable wanted_post fields';
    end if;
    if old.status = 'fulfilled' and new.status <> 'fulfilled' then
      raise exception 'Fulfilled wanted posts cannot be reopened';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_wanted_post_update() from public, anon, authenticated;

drop trigger if exists trg_guard_wanted_post_update on public.wanted_posts;
create trigger trg_guard_wanted_post_update
  before update on public.wanted_posts
  for each row execute function public.guard_wanted_post_update();

create or replace function public.guard_wanted_offer_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author_id uuid;
begin
  if not public.is_privileged_context() then
    if new.id is distinct from old.id
      or new.wanted_id is distinct from old.wanted_id
      or new.responder_id is distinct from old.responder_id
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Cannot change immutable wanted_offer fields';
    end if;

    if old.status is distinct from new.status then
      select author_id into v_author_id
      from public.wanted_posts
      where id = old.wanted_id;

      if auth.uid() = old.responder_id then
        if not (old.status = 'pending' and new.status = 'withdrawn') then
          raise exception 'Responders can only withdraw their own pending offers';
        end if;
      elsif auth.uid() = v_author_id then
        if not (old.status = 'pending' and new.status in ('accepted', 'declined')) then
          raise exception 'Authors can only accept or decline pending offers';
        end if;
      else
        raise exception 'Forbidden: cannot update offer status';
      end if;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_wanted_offer_update() from public, anon, authenticated;

drop trigger if exists trg_guard_wanted_offer_update on public.wanted_offers;
create trigger trg_guard_wanted_offer_update
  before update on public.wanted_offers
  for each row execute function public.guard_wanted_offer_update();

-- ---------------------------------------------------------------------------
-- 5. Row-Level Security
-- ---------------------------------------------------------------------------
alter table public.wanted_posts enable row level security;
alter table public.wanted_offers enable row level security;

revoke all on table public.wanted_posts from anon;
revoke all on table public.wanted_offers from anon;
grant select, insert, update, delete on table public.wanted_posts to authenticated;
grant select, insert, update, delete on table public.wanted_offers to authenticated;

drop policy if exists "wanted_posts_select_open_or_own" on public.wanted_posts;
create policy "wanted_posts_select_open_or_own"
  on public.wanted_posts for select
  to authenticated
  using (
    (status = 'open' and expires_at > now())
    or author_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "wanted_posts_insert_own" on public.wanted_posts;
create policy "wanted_posts_insert_own"
  on public.wanted_posts for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and status = 'open'
  );

drop policy if exists "wanted_posts_update_own_or_admin" on public.wanted_posts;
create policy "wanted_posts_update_own_or_admin"
  on public.wanted_posts for update
  to authenticated
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

drop policy if exists "wanted_posts_delete_own_or_admin" on public.wanted_posts;
create policy "wanted_posts_delete_own_or_admin"
  on public.wanted_posts for delete
  to authenticated
  using (author_id = auth.uid() or public.is_admin());

drop policy if exists "wanted_offers_select_participants" on public.wanted_offers;
create policy "wanted_offers_select_participants"
  on public.wanted_offers for select
  to authenticated
  using (
    responder_id = auth.uid()
    or exists (
      select 1
      from public.wanted_posts wp
      where wp.id = wanted_offers.wanted_id
        and wp.author_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "wanted_offers_insert_responder" on public.wanted_offers;
create policy "wanted_offers_insert_responder"
  on public.wanted_offers for insert
  to authenticated
  with check (
    responder_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1
      from public.wanted_posts wp
      where wp.id = wanted_offers.wanted_id
        and wp.status = 'open'
        and wp.expires_at > now()
        and wp.author_id <> auth.uid()
    )
    and (
      wanted_offers.item_id is null
      or exists (
        select 1
        from public.items i
        where i.id = wanted_offers.item_id
          and i.owner_id = auth.uid()
          and i.status <> 'archived'
      )
    )
  );

drop policy if exists "wanted_offers_update_participants" on public.wanted_offers;
create policy "wanted_offers_update_participants"
  on public.wanted_offers for update
  to authenticated
  using (
    responder_id = auth.uid()
    or exists (
      select 1
      from public.wanted_posts wp
      where wp.id = wanted_offers.wanted_id
        and wp.author_id = auth.uid()
    )
    or public.is_admin()
  )
  with check (
    responder_id = auth.uid()
    or exists (
      select 1
      from public.wanted_posts wp
      where wp.id = wanted_offers.wanted_id
        and wp.author_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "wanted_offers_delete_responder_or_admin" on public.wanted_offers;
create policy "wanted_offers_delete_responder_or_admin"
  on public.wanted_offers for delete
  to authenticated
  using (responder_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Atomic RPC: accept_wanted_offer (locks post before offer to prevent races)
-- ---------------------------------------------------------------------------
create or replace function public.accept_wanted_offer(p_offer_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_offer record;
  v_post record;
  v_declined_count int := 0;
begin
  if v_actor is null then
    raise exception 'Unauthorized';
  end if;

  select * into v_offer
  from public.wanted_offers
  where id = p_offer_id;

  if not found then
    raise exception 'Offer not found';
  end if;

  -- Lock parent post first to prevent concurrent accept races
  select * into v_post
  from public.wanted_posts
  where id = v_offer.wanted_id
  for update;

  if not found then
    raise exception 'Wanted post not found';
  end if;

  if v_post.author_id is distinct from v_actor then
    raise exception 'Forbidden: only the post author can accept an offer';
  end if;

  if v_post.status is distinct from 'open' or v_post.expires_at <= now() then
    raise exception 'This wanted post is no longer open';
  end if;

  select * into v_offer
  from public.wanted_offers
  where id = p_offer_id
  for update;

  if not found or v_offer.status is distinct from 'pending' then
    raise exception 'Only pending offers can be accepted';
  end if;

  perform set_config('reusehub.internal_sync', '1', true);

  update public.wanted_offers
  set status = 'accepted'
  where id = p_offer_id;

  update public.wanted_posts
  set status = 'fulfilled'
  where id = v_post.id;

  with declined as (
    update public.wanted_offers
    set status = 'declined'
    where wanted_id = v_post.id
      and id <> p_offer_id
      and status = 'pending'
    returning responder_id
  )
  insert into public.notifications (user_id, type, payload)
  select
    responder_id,
    'wanted_offer_declined',
    jsonb_build_object('wanted_id', v_post.id, 'title', v_post.title)
  from declined;

  get diagnostics v_declined_count = row_count;

  insert into public.notifications (user_id, type, payload)
  values (
    v_offer.responder_id,
    'wanted_offer_accepted',
    jsonb_build_object('wanted_id', v_post.id, 'title', v_post.title, 'item_id', v_offer.item_id)
  );

  return jsonb_build_object(
    'ok', true,
    'wanted_id', v_post.id,
    'offer_id', p_offer_id,
    'declined_count', v_declined_count
  );
end;
$$;

revoke execute on function public.accept_wanted_offer(uuid) from public, anon;
grant execute on function public.accept_wanted_offer(uuid) to authenticated;
