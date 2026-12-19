-- ReUseHub Phase 4 — Migration 0004: Full-Text Search (tsvector) & Browse Filter Indexes

-- Enable pg_trgm for fast typo-tolerant / substring fallback on item titles
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 1. Generated tsvector column indexing title (weight A) + description (weight B)
-- ---------------------------------------------------------------------------
alter table public.items
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored;

-- ---------------------------------------------------------------------------
-- 2. Search indexes (GIN FTS + trigram title fallback)
-- ---------------------------------------------------------------------------
create index if not exists idx_items_search_vector
  on public.items using gin (search_vector);

create index if not exists idx_items_title_trgm
  on public.items using gin (title gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- 3. Partial browse & filter indexes (archived items are always hidden on /browse)
-- ---------------------------------------------------------------------------
create index if not exists idx_items_browse_newest
  on public.items (created_at desc)
  where status <> 'archived';

create index if not exists idx_items_browse_oldest
  on public.items (created_at asc)
  where status <> 'archived';

create index if not exists idx_items_browse_condition_created
  on public.items (condition, created_at desc)
  where status <> 'archived';

create index if not exists idx_items_browse_filters
  on public.items (category_id, department_id, condition)
  where status <> 'archived';
