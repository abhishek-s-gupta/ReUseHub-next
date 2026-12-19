-- ReUseHub Phase 2 — Migration 0002: Row-Level Security & Storage Bucket Policies
-- Source of truth: docs/ARCHITECTURE.md

-- Helper function to check whether the current user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- 1. Enable RLS on every public table
-- ---------------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.item_images enable row level security;
alter table public.requests enable row level security;
alter table public.handovers enable row level security;
alter table public.saved_items enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------------------------
-- 2. departments & categories (public read for signup dropdown / filters; admin write)
-- ---------------------------------------------------------------------------
drop policy if exists "departments_select_all" on public.departments;
create policy "departments_select_all"
  on public.departments for select
  to anon, authenticated
  using (true);

drop policy if exists "departments_admin_write" on public.departments;
create policy "departments_admin_write"
  on public.departments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "categories_select_all" on public.categories;
create policy "categories_select_all"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. profiles: read all authenticated; update own; admin all
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. items: read all authenticated (archived -> owner/admin); insert/update/delete own; admin all
-- ---------------------------------------------------------------------------
drop policy if exists "items_select_authenticated" on public.items;
create policy "items_select_authenticated"
  on public.items for select
  to authenticated
  using (
    status <> 'archived'
    or owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "items_insert_own" on public.items;
create policy "items_insert_own"
  on public.items for insert
  to authenticated
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "items_update_own_or_admin" on public.items;
create policy "items_update_own_or_admin"
  on public.items for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "items_delete_own_or_admin" on public.items;
create policy "items_delete_own_or_admin"
  on public.items for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. item_images: mirror item visibility; only owner or admin can modify
-- ---------------------------------------------------------------------------
drop policy if exists "item_images_select_visible" on public.item_images;
create policy "item_images_select_visible"
  on public.item_images for select
  to authenticated
  using (
    exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and (i.status <> 'archived' or i.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "item_images_insert_owner_or_admin" on public.item_images;
create policy "item_images_insert_owner_or_admin"
  on public.item_images for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and (i.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "item_images_update_owner_or_admin" on public.item_images;
create policy "item_images_update_owner_or_admin"
  on public.item_images for update
  to authenticated
  using (
    exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and (i.owner_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and (i.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "item_images_delete_owner_or_admin" on public.item_images;
create policy "item_images_delete_owner_or_admin"
  on public.item_images for delete
  to authenticated
  using (
    exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and (i.owner_id = auth.uid() or public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 6. requests: requester and item owner can read; requester inserts (not own item);
--    owner updates status; requester can cancel own request; admin all
-- ---------------------------------------------------------------------------
drop policy if exists "requests_select_parties" on public.requests;
create policy "requests_select_parties"
  on public.requests for select
  to authenticated
  using (
    requester_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.items i
      where i.id = requests.item_id and i.owner_id = auth.uid()
    )
  );

drop policy if exists "requests_insert_not_own_item" on public.requests;
create policy "requests_insert_not_own_item"
  on public.requests for insert
  to authenticated
  with check (
    requester_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1
      from public.items i
      where i.id = requests.item_id
        and i.owner_id <> auth.uid()
        and i.status = 'available'
    )
  );

drop policy if exists "requests_update_owner_or_admin" on public.requests;
create policy "requests_update_owner_or_admin"
  on public.requests for update
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.items i
      where i.id = requests.item_id and i.owner_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.items i
      where i.id = requests.item_id and i.owner_id = auth.uid()
    )
  );

drop policy if exists "requests_cancel_requester" on public.requests;
create policy "requests_cancel_requester"
  on public.requests for update
  to authenticated
  using (
    requester_id = auth.uid()
    and status in ('pending', 'approved')
  )
  with check (
    requester_id = auth.uid()
    and status = 'cancelled'
  );

-- ---------------------------------------------------------------------------
-- 7. handovers: requester, owner, and admin can read and confirm
-- ---------------------------------------------------------------------------
drop policy if exists "handovers_select_parties" on public.handovers;
create policy "handovers_select_parties"
  on public.handovers for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.requests r
      join public.items i on i.id = r.item_id
      where r.id = handovers.request_id
        and (r.requester_id = auth.uid() or i.owner_id = auth.uid())
    )
  );

drop policy if exists "handovers_insert_owner_or_admin" on public.handovers;
create policy "handovers_insert_owner_or_admin"
  on public.handovers for insert
  to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.items i
      where i.id = handovers.item_id and i.owner_id = auth.uid()
    )
  );

drop policy if exists "handovers_update_parties" on public.handovers;
create policy "handovers_update_parties"
  on public.handovers for update
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.requests r
      join public.items i on i.id = r.item_id
      where r.id = handovers.request_id
        and (r.requester_id = auth.uid() or i.owner_id = auth.uid())
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.requests r
      join public.items i on i.id = r.item_id
      where r.id = handovers.request_id
        and (r.requester_id = auth.uid() or i.owner_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 8. saved_items: user manages own saved items only
-- ---------------------------------------------------------------------------
drop policy if exists "saved_items_select_own" on public.saved_items;
create policy "saved_items_select_own"
  on public.saved_items for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "saved_items_insert_own" on public.saved_items;
create policy "saved_items_insert_own"
  on public.saved_items for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "saved_items_delete_own" on public.saved_items;
create policy "saved_items_delete_own"
  on public.saved_items for delete
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 9. notifications: user reads/updates own only
-- ---------------------------------------------------------------------------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 10. Storage bucket: item-images (public read, write only to own {user_id}/ folder)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-images',
  'item-images',
  true,
  5242880, -- 5 MB limit per PRD.md
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "item_images_bucket_public_read" on storage.objects;
create policy "item_images_bucket_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'item-images');

drop policy if exists "item_images_bucket_insert_own_folder" on storage.objects;
create policy "item_images_bucket_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "item_images_bucket_update_own_folder" on storage.objects;
create policy "item_images_bucket_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "item_images_bucket_delete_own_folder" on storage.objects;
create policy "item_images_bucket_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
