-- ReUseHub Phase 17 — Migration 0015: Honest Impact Metrics & Anonymized CSV Export

-- ---------------------------------------------------------------------------
-- 1. Add admin-editable estimated_value (INR ₹) to public.categories
-- ---------------------------------------------------------------------------
alter table public.categories
  add column if not exists estimated_value integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'categories_estimated_value_range'
      and conrelid = 'public.categories'::regclass
  ) then
    alter table public.categories
      add constraint categories_estimated_value_range
      check (estimated_value >= 0 and estimated_value <= 500000);
  end if;
end $$;

-- Seed sensible average campus replacement values (INR ₹) — editable by admins
update public.categories set estimated_value = 1800 where name = 'Lab kits' and estimated_value = 0;
update public.categories set estimated_value = 650  where name = 'Textbooks' and estimated_value = 0;
update public.categories set estimated_value = 1500 where name = 'Electronics' and estimated_value = 0;
update public.categories set estimated_value = 700  where name = 'Drawing tools' and estimated_value = 0;
update public.categories set estimated_value = 250  where name = 'Stationery' and estimated_value = 0;
update public.categories set estimated_value = 1200 where name = 'Calculators' and estimated_value = 0;
update public.categories set estimated_value = 1400 where name = 'Workshop tools' and estimated_value = 0;
update public.categories set estimated_value = 600  where name = 'Project materials' and estimated_value = 0;

drop policy if exists "categories_update_admin_only" on public.categories;
create policy "categories_update_admin_only"
  on public.categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant update on table public.categories to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Honest impact metrics RPC (separates verified facts from INR estimates)
-- ---------------------------------------------------------------------------
create or replace function public.get_honest_impact_metrics()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_items_listed int;
  v_handovers_completed int;
  v_active_members int;
  v_estimated_savings_inr bigint;
begin
  select count(*)::int into v_items_listed
  from public.items
  where status <> 'archived';

  select count(*)::int into v_handovers_completed
  from public.handovers
  where completed_at is not null;

  select count(*)::int into v_active_members
  from public.profiles
  where is_suspended = false;

  select coalesce(sum(c.estimated_value), 0)::bigint into v_estimated_savings_inr
  from public.handovers h
  join public.items i on i.id = h.item_id
  left join public.categories c on c.id = i.category_id
  where h.completed_at is not null;

  return jsonb_build_object(
    'itemsListed', v_items_listed,
    'handoversCompleted', v_handovers_completed,
    'activeMembers', v_active_members,
    'estimatedSavingsInr', v_estimated_savings_inr
  );
end;
$$;

revoke execute on function public.get_honest_impact_metrics() from public;
grant execute on function public.get_honest_impact_metrics() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Admin-only anonymized handovers export RPC (no personal data)
-- ---------------------------------------------------------------------------
create or replace function public.admin_export_handovers_csv()
returns table (
  completed_date date,
  category_name text,
  department_name text,
  estimated_value_inr integer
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
    (h.completed_at at time zone 'UTC')::date as completed_date,
    coalesce(c.name, 'Uncategorised') as category_name,
    coalesce(d.name, 'Unassigned') as department_name,
    coalesce(c.estimated_value, 0) as estimated_value_inr
  from public.handovers h
  join public.items i on i.id = h.item_id
  left join public.categories c on c.id = i.category_id
  left join public.departments d on d.id = i.department_id
  where h.completed_at is not null
  order by h.completed_at desc;
end;
$$;

revoke execute on function public.admin_export_handovers_csv() from public, anon;
grant execute on function public.admin_export_handovers_csv() to authenticated;
