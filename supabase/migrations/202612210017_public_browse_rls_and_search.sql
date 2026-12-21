-- ReUseHub Debug Fix — Migration 0017:
-- 1) Allow anonymous visitors to read non-archived items and their images (keep writes restricted).
-- 2) Add pg_trgm + prefix/FTS/ilike/typo-tolerant search_browse_items RPC.

-- ---------------------------------------------------------------------------
-- 1. Public (anon + authenticated) SELECT on non-archived items & item_images
-- ---------------------------------------------------------------------------
drop policy if exists "items_select_authenticated" on public.items;
drop policy if exists "items_select_public" on public.items;
create policy "items_select_public"
  on public.items for select
  to anon, authenticated
  using (
    status <> 'archived'
    or owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "item_images_select_visible" on public.item_images;
create policy "item_images_select_visible"
  on public.item_images for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.items i
      where i.id = item_images.item_id
        and (i.status <> 'archived' or i.owner_id = auth.uid() or public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Partial-word & typo-tolerant search via pg_trgm + prefix tsquery
-- ---------------------------------------------------------------------------
create extension if not exists pg_trgm;

create index if not exists items_title_trgm_idx
  on public.items using gin (title gin_trgm_ops);

create index if not exists items_desc_trgm_idx
  on public.items using gin ((coalesce(description, '')) gin_trgm_ops);

create or replace function public.search_browse_items(
  p_query text,
  p_category_id int default null,
  p_department_id int default null,
  p_condition text default null,
  p_sort text default 'newest',
  p_page int default 1,
  p_page_size int default 12
)
returns table (
  id uuid,
  title text,
  description text,
  condition text,
  pickup_spot text,
  status public.item_status,
  created_at timestamptz,
  category_name text,
  department_name text,
  cover_path text,
  total_count bigint
)
language plpgsql
stable
security invoker
set search_path = public, extensions
as $$
declare
  v_q text := trim(coalesce(p_query, ''));
  v_page int := greatest(1, coalesce(p_page, 1));
  v_size int := greatest(1, least(50, coalesce(p_page_size, 12)));
  v_offset int := (v_page - 1) * v_size;
  v_prefix_tsquery tsquery;
  v_web_tsquery tsquery;
begin
  if v_q <> '' then
    -- Build a safe prefix tsquery from alphanumeric tokens: e.g. 'ard kit' -> 'ard:* & kit:*'
    select string_agg(tok || ':*', ' & ')::tsquery
    into v_prefix_tsquery
    from (
      select regexp_replace(token, '[^[:alnum:]]+', '', 'g') as tok
      from regexp_split_to_table(lower(v_q), '\s+') as token
    ) t
    where tok <> '';

    begin
      v_web_tsquery := websearch_to_tsquery('english', v_q);
    exception when others then
      v_web_tsquery := null;
    end;
  end if;

  return query
  with matched as (
    select
      i.id,
      i.title,
      i.description,
      i.condition,
      i.pickup_spot,
      i.status,
      i.created_at,
      coalesce(c.name, 'Campus') as category_name,
      coalesce(d.name, 'Campus') as department_name,
      (
        select img.path
        from public.item_images img
        where img.item_id = i.id
        order by img.position asc
        limit 1
      ) as cover_path,
      (
        case
          when v_q = '' then 1.0
          when i.title ilike '%' || v_q || '%' then 4.0
          when v_web_tsquery is not null and i.search_vector @@ v_web_tsquery then 3.5
          when v_prefix_tsquery is not null and i.search_vector @@ v_prefix_tsquery then 3.0
          when coalesce(i.description, '') ilike '%' || v_q || '%' then 2.5
          else greatest(
            word_similarity(lower(v_q), lower(i.title)),
            word_similarity(lower(v_q), lower(coalesce(i.description, '')))
          )
        end
      ) as score
    from public.items i
    left join public.categories c on c.id = i.category_id
    left join public.departments d on d.id = i.department_id
    where i.status <> 'archived'
      and (p_category_id is null or i.category_id = p_category_id)
      and (p_department_id is null or i.department_id = p_department_id)
      and (p_condition is null or i.condition = p_condition)
      and (
        v_q = ''
        or i.title ilike '%' || v_q || '%'
        or coalesce(i.description, '') ilike '%' || v_q || '%'
        or (v_web_tsquery is not null and i.search_vector @@ v_web_tsquery)
        or (v_prefix_tsquery is not null and i.search_vector @@ v_prefix_tsquery)
        or word_similarity(lower(v_q), lower(i.title)) >= 0.35
        or word_similarity(lower(v_q), lower(coalesce(i.description, ''))) >= 0.35
      )
  )
  select
    m.id,
    m.title,
    m.description,
    m.condition,
    m.pickup_spot,
    m.status,
    m.created_at,
    m.category_name,
    m.department_name,
    m.cover_path,
    count(*) over () as total_count
  from matched m
  order by
    case when p_sort = 'oldest' then m.created_at end asc,
    case when p_sort <> 'oldest' then m.created_at end desc
  limit v_size
  offset v_offset;
end;
$$;

grant execute on function public.search_browse_items(
  text, int, int, text, text, int, int
) to anon, authenticated;
