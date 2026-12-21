import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ItemCondition, ItemStatus } from '@/lib/supabase/database.types';
import {
  BROWSE_PAGE_SIZE,
  sanitizePostgrestIlike,
  type BrowseParams,
} from '@/lib/validators/browse';

export interface BrowseItemRecord {
  id: string;
  title: string;
  description: string | null;
  condition: ItemCondition;
  pickupSpot: string;
  status: ItemStatus;
  createdAt: string;
  categoryName: string;
  departmentName: string;
  coverUrl: string | null;
}

export interface BrowseQueryResult {
  state: 'ok' | 'unconfigured' | 'error';
  items: BrowseItemRecord[];
  totalCount: number;
  totalPages: number;
  page: number;
  usedFallbackSearch?: boolean;
  errorMessage?: string;
}

interface RawBrowseRow {
  id: string;
  title: string;
  description: string | null;
  condition: ItemCondition;
  pickup_spot: string;
  status: ItemStatus;
  created_at: string;
  categories: { name: string } | { name: string }[] | null;
  departments: { name: string } | { name: string }[] | null;
  item_images: { path: string; position: number }[] | null;
}

function pickName(rel: { name: string } | { name: string }[] | null, fallback: string): string {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.name ?? fallback;
  return rel.name;
}

export async function fetchBrowseItems(params: BrowseParams): Promise<BrowseQueryResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      state: 'unconfigured',
      items: [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
    };
  }

  const from = (params.page - 1) * BROWSE_PAGE_SIZE;
  const to = from + BROWSE_PAGE_SIZE - 1;
  const ascending = params.sort === 'oldest';

  const applyBaseFilters = (useFts: boolean, useIlike: boolean) => {
    let query = supabase
      .from('items')
      .select(
        `
        id,
        title,
        description,
        condition,
        pickup_spot,
        status,
        created_at,
        categories ( name ),
        departments ( name ),
        item_images ( path, position )
        `,
        { count: 'exact' },
      )
      .neq('status', 'archived');

    if (params.category) {
      query = query.eq('category_id', Number(params.category));
    }
    if (params.department) {
      query = query.eq('department_id', Number(params.department));
    }
    if (params.condition) {
      query = query.eq('condition', params.condition);
    }

    if (params.q && useFts) {
      query = query.textSearch('search_vector', params.q, {
        type: 'websearch',
        config: 'english',
      });
    } else if (params.q && useIlike) {
      const safe = sanitizePostgrestIlike(params.q);
      if (safe) {
        query = query.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
      }
    }

    return query.order('created_at', { ascending }).range(from, to);
  };

  try {
    // Use partial-word & typo-tolerant pg_trgm/prefix search RPC when a search query is present
    if (params.q) {
      const rpcRes = await supabase.rpc('search_browse_items', {
        p_query: params.q,
        p_category_id: params.category ? Number(params.category) : null,
        p_department_id: params.department ? Number(params.department) : null,
        p_condition: params.condition || null,
        p_sort: params.sort,
        p_page: params.page,
        p_page_size: BROWSE_PAGE_SIZE,
      });

      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        const rows = rpcRes.data;
        const items: BrowseItemRecord[] = rows.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          condition: row.condition,
          pickupSpot: row.pickup_spot,
          status: row.status,
          createdAt: row.created_at,
          categoryName: row.category_name || 'Campus',
          departmentName: row.department_name || 'Campus',
          coverUrl: row.cover_path
            ? supabase.storage.from('item-images').getPublicUrl(row.cover_path).data.publicUrl
            : null,
        }));
        const totalCount = rows[0]?.total_count ?? 0;
        const totalPages = Math.max(1, Math.ceil(totalCount / BROWSE_PAGE_SIZE));

        return {
          state: 'ok',
          items,
          totalCount,
          totalPages,
          page: params.page,
        };
      }
    }

    let usedFallbackSearch = false;
    const initialRes = await applyBaseFilters(Boolean(params.q), false);
    let data = initialRes.data;
    let count = initialRes.count;
    const error = initialRes.error;

    // Typo-tolerant / partial-substring fallback when FTS returns 0 matches
    if (!error && params.q && (count ?? 0) === 0) {
      const fallbackRes = await applyBaseFilters(false, true);
      if (!fallbackRes.error && (fallbackRes.count ?? 0) > 0) {
        data = fallbackRes.data;
        count = fallbackRes.count;
        usedFallbackSearch = true;
      }
    }

    if (error) {
      return {
        state: 'error',
        items: [],
        totalCount: 0,
        totalPages: 0,
        page: params.page,
        errorMessage: 'We could not load campus items right now. Please try again.',
      };
    }

    const rows = (data ?? []) as unknown as RawBrowseRow[];
    const items: BrowseItemRecord[] = rows.map((row) => {
      const sortedImages = [...(row.item_images ?? [])].sort((a, b) => a.position - b.position);
      const firstPath = sortedImages[0]?.path;
      const coverUrl = firstPath
        ? supabase.storage.from('item-images').getPublicUrl(firstPath).data.publicUrl
        : null;

      return {
        id: row.id,
        title: row.title,
        description: row.description,
        condition: row.condition,
        pickupSpot: row.pickup_spot,
        status: row.status,
        createdAt: row.created_at,
        categoryName: pickName(row.categories, 'Campus'),
        departmentName: pickName(row.departments, 'Campus'),
        coverUrl,
      };
    });

    const totalCount = count ?? items.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / BROWSE_PAGE_SIZE));

    return {
      state: 'ok',
      items,
      totalCount,
      totalPages,
      page: params.page,
      usedFallbackSearch,
    };
  } catch {
    return {
      state: 'error',
      items: [],
      totalCount: 0,
      totalPages: 0,
      page: params.page,
      errorMessage: 'Unable to reach the campus database. Check your connection and retry.',
    };
  }
}
