-- Allow anonymous visitors to read open wanted_posts while keeping writes restricted to authenticated users.
grant select on public.wanted_posts to anon;

drop policy if exists "wanted_posts_select_open" on public.wanted_posts;
drop policy if exists "wanted_posts_select_open_or_author" on public.wanted_posts;
create policy "wanted_posts_select_open_or_author"
  on public.wanted_posts for select
  to anon, authenticated
  using (
    status = 'open'
    or author_id = auth.uid()
    or public.is_admin()
  );
