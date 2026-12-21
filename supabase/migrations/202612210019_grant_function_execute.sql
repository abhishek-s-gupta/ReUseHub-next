-- Grant EXECUTE on public.is_admin() (needed by items/item_images RLS policies)
-- and all public RPCs for authenticated & service_role.
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
