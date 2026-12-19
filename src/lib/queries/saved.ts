import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { BrowseItemRecord } from '@/lib/queries/browse';
import type { ItemCondition, ItemStatus } from '@/lib/supabase/database.types';

export interface SavedItemsResult {
  state: 'ok' | 'unconfigured' | 'unauthenticated' | 'error';
  items: BrowseItemRecord[];
  errorMessage?: string;
}

interface RelName {
  name: string;
}

function pickName(rel: RelName | RelName[] | null | undefined, fallback: string): string {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.name ?? fallback;
  return rel.name;
}

export async function getSavedItems(): Promise<SavedItemsResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { state: 'unconfigured', items: [] };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { state: 'unauthenticated', items: [] };
    }

    const { data, error } = await supabase
      .from('saved_items')
      .select(
        `
        item_id,
        items (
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
        )
        `,
      )
      .eq('user_id', user.id);

    if (error) {
      return {
        state: 'error',
        items: [],
        errorMessage: 'Could not load your saved items right now.',
      };
    }

    const items = ((data ?? []) as unknown[])
      .map((raw): BrowseItemRecord | null => {
        const wrapper = raw as {
          items: {
            id: string;
            title: string;
            description: string | null;
            condition: ItemCondition;
            pickup_spot: string;
            status: ItemStatus;
            created_at: string;
            categories: RelName | RelName[] | null;
            departments: RelName | RelName[] | null;
            item_images: { path: string; position: number }[] | null;
          } | null;
        };
        const row = wrapper.items;
        if (!row || row.status === 'archived') return null;
        const firstPath = [...(row.item_images ?? [])].sort((a, b) => a.position - b.position)[0]
          ?.path;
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
          coverUrl: firstPath
            ? supabase.storage.from('item-images').getPublicUrl(firstPath).data.publicUrl
            : null,
        };
      })
      .filter((entry): entry is BrowseItemRecord => entry !== null);

    return { state: 'ok', items };
  } catch {
    return {
      state: 'error',
      items: [],
      errorMessage: 'Unable to reach saved items right now.',
    };
  }
}
