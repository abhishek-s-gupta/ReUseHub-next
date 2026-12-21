-- Ensure Postgres role privileges match Supabase API roles while RLS enforces row-level access.
grant usage on schema public to anon, authenticated, service_role;

-- Anonymous visitors may only SELECT public catalog/reference tables (RLS filters out archived items).
grant select on
  public.departments,
  public.categories,
  public.items,
  public.item_images,
  public.pickup_spots,
  public.site_notices
to anon;

-- Authenticated users and service_role rely on RLS policies for row-level authorization.
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
