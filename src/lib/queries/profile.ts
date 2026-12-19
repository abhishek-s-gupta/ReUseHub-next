import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { LookupOption } from '@/lib/actions/items';
import type { BrowseItemRecord } from '@/lib/queries/browse';
import type { ItemCondition, ItemStatus } from '@/lib/supabase/database.types';
import { deriveDisplayInitials } from '@/lib/validators/requests';

export interface ProfilePageData {
  state: 'ok' | 'unconfigured' | 'unauthenticated' | 'error';
  userId?: string;
  email?: string;
  fullName?: string;
  initials?: string;
  departmentId?: string;
  avatarPath?: string | null;
  avatarUrl?: string | null;
  reusedCount: number;
  departments: LookupOption[];
  listings: BrowseItemRecord[];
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

export async function getProfilePageData(): Promise<ProfilePageData> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { state: 'unconfigured', reusedCount: 0, departments: [], listings: [] };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { state: 'unauthenticated', reusedCount: 0, departments: [], listings: [] };
    }

    const [profileRes, deptsRes, itemsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('full_name, department_id, avatar_path')
        .eq('id', user.id)
        .maybeSingle(),
      supabase.from('departments').select('id, name').order('name', { ascending: true }),
      supabase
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
        )
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    const fullName = profileRes.data?.full_name ?? user.email?.split('@')[0] ?? 'Member';
    const avatarPath = profileRes.data?.avatar_path ?? null;
    const avatarUrl = avatarPath
      ? supabase.storage.from('avatars').getPublicUrl(avatarPath).data.publicUrl
      : null;

    const listings: BrowseItemRecord[] = ((itemsRes.data ?? []) as unknown[]).map((raw) => {
      const row = raw as {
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
      };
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
    });

    return {
      state: 'ok',
      userId: user.id,
      email: user.email ?? '',
      fullName,
      initials: deriveDisplayInitials(fullName),
      departmentId: profileRes.data?.department_id ? String(profileRes.data.department_id) : '',
      avatarPath,
      avatarUrl,
      reusedCount: listings.filter((l) => l.status === 'handed_over').length,
      departments: (deptsRes.data ?? []).map((d) => ({ value: String(d.id), label: d.name })),
      listings,
    };
  } catch {
    return {
      state: 'error',
      reusedCount: 0,
      departments: [],
      listings: [],
      errorMessage: 'Could not load your profile right now.',
    };
  }
}
