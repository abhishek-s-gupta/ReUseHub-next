-- ReUseHub Phase 8 — Migration 0009: Profile Avatars Bucket, Column & Realtime Publication

-- ---------------------------------------------------------------------------
-- 1. Add optional avatar_path column to public.profiles
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists avatar_path text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_avatar_path_safe'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_avatar_path_safe
      check (
        avatar_path is null
        or (
          avatar_path like (id::text || '/%')
          and avatar_path not like '%..%'
          and position(chr(92) in avatar_path) = 0
          and avatar_path not like '%://%'
        )
      );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Storage bucket: avatars (public read, write only to own {user_id}/ folder, max 2 MB)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152, -- 2 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own_folder" on storage.objects;
create policy "avatars_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "avatars_update_own_folder" on storage.objects;
create policy "avatars_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
  )
  with check (
    bucket_id = 'avatars'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "avatars_delete_own_folder" on storage.objects;
create policy "avatars_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and array_length(storage.foldername(name), 1) >= 1
    and (storage.foldername(name))[1] = auth.uid()::text
    and name not like '%..%'
    and position(chr(92) in name) = 0
  );

-- ---------------------------------------------------------------------------
-- 3. Enable Supabase Realtime on public.notifications (idempotent)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    )
  then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
