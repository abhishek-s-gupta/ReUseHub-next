-- ReUseHub Phase 7 — Migration 0008: Dashboard & Impact SQL Views and Aggregate RPCs
-- All KPI, bar chart, department, and category numbers come strictly from Postgres.

-- ---------------------------------------------------------------------------
-- 1. Aggregate SQL Views
-- ---------------------------------------------------------------------------
create or replace view public.v_impact_by_department as
select
  d.id as department_id,
  d.name as department_name,
  count(i.id) filter (where i.status = 'handed_over')::int as reused_count
from public.departments d
left join public.items i on i.department_id = d.id
group by d.id, d.name
order by reused_count desc, d.name asc;

create or replace view public.v_impact_by_category as
select
  c.id as category_id,
  c.name as category_name,
  count(i.id) filter (where i.status = 'handed_over')::int as reused_count
from public.categories c
left join public.items i on i.category_id = c.id
group by c.id, c.name
order by reused_count desc, c.name asc;

create or replace view public.v_user_monthly_reuse as
select
  i.owner_id as user_id,
  date_trunc('month', h.completed_at)::date as month_start,
  count(h.id)::int as reused_count
from public.handovers h
join public.items i on i.id = h.item_id
where h.completed_at is not null
group by i.owner_id, date_trunc('month', h.completed_at)::date;

-- Do not expose raw views directly to clients; serve safely through SECURITY DEFINER RPCs
revoke all on public.v_impact_by_department from anon, authenticated;
revoke all on public.v_impact_by_category from anon, authenticated;
revoke all on public.v_user_monthly_reuse from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. RPC: get_user_dashboard_stats()
--    Returns real KPI counts + 6-month reuse series strictly for auth.uid()
-- ---------------------------------------------------------------------------
create or replace function public.get_user_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_active_listings int := 0;
  v_open_requests int := 0;
  v_items_reused int := 0;
  v_this_semester int := 0;
  v_monthly jsonb;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED: Please sign in first.';
  end if;

  select count(*)::int into v_active_listings
  from public.items
  where owner_id = v_user_id
    and status in ('available', 'reserved');

  select count(*)::int into v_open_requests
  from public.requests r
  join public.items i on i.id = r.item_id
  where i.owner_id = v_user_id
    and r.status = 'pending';

  select count(*)::int into v_items_reused
  from public.items
  where owner_id = v_user_id
    and status = 'handed_over';

  select count(*)::int into v_this_semester
  from public.handovers h
  join public.items i on i.id = h.item_id
  where i.owner_id = v_user_id
    and h.completed_at >= (date_trunc('month', now()) - interval '5 months');

  with months as (
    select generate_series(
      date_trunc('month', now()) - interval '5 months',
      date_trunc('month', now()),
      interval '1 month'
    )::date as month_start
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'month', to_char(m.month_start, 'YYYY-MM'),
        'label', to_char(m.month_start, 'Mon'),
        'count', coalesce(u.reused_count, 0)
      )
      order by m.month_start asc
    ),
    '[]'::jsonb
  ) into v_monthly
  from months m
  left join public.v_user_monthly_reuse u
    on u.user_id = v_user_id
   and u.month_start = m.month_start;

  return jsonb_build_object(
    'active_listings', v_active_listings,
    'open_requests', v_open_requests,
    'items_reused', v_items_reused,
    'this_semester', v_this_semester,
    'monthly_series', v_monthly
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. RPC: get_campus_impact_stats()
--    Aggregate-only campus totals (zero PII / item details) safe for anon & authenticated
-- ---------------------------------------------------------------------------
create or replace function public.get_campus_impact_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_campus_total int := 0;
  v_user_total int := 0;
  v_by_department jsonb;
  v_by_category jsonb;
begin
  select count(*)::int into v_campus_total
  from public.items
  where status = 'handed_over';

  if v_user_id is not null then
    select count(*)::int into v_user_total
    from public.items
    where owner_id = v_user_id
      and status = 'handed_over';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('name', department_name, 'count', reused_count)
      order by reused_count desc, department_name asc
    ),
    '[]'::jsonb
  ) into v_by_department
  from (
    select department_name, reused_count
    from public.v_impact_by_department
    where reused_count > 0
    order by reused_count desc, department_name asc
    limit 6
  ) d;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('name', category_name, 'count', reused_count)
      order by reused_count desc, category_name asc
    ),
    '[]'::jsonb
  ) into v_by_category
  from (
    select category_name, reused_count
    from public.v_impact_by_category
    where reused_count > 0
    order by reused_count desc, category_name asc
    limit 6
  ) c;

  return jsonb_build_object(
    'campus_total', v_campus_total,
    'user_total', v_user_total,
    'by_department', v_by_department,
    'by_category', v_by_category
  );
end;
$$;

revoke execute on function public.get_user_dashboard_stats() from public, anon;
grant execute on function public.get_user_dashboard_stats() to authenticated;

revoke execute on function public.get_campus_impact_stats() from public;
grant execute on function public.get_campus_impact_stats() to anon, authenticated;
