import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ItemCondition, ItemStatus, RequestStatus } from '@/lib/supabase/database.types';
import type { BrowseItemRecord } from '@/lib/queries/browse';
import { isValidUuid } from '@/lib/validators/items';
import { deriveDisplayInitials } from '@/lib/validators/requests';

export interface ItemDetailImage {
  id: string;
  path: string;
  position: number;
  url: string;
}

export interface ItemOwnerSummary {
  id: string;
  fullName: string;
  departmentName: string;
  initials: string;
  reusedCount: number;
}

export interface UserRequestSummary {
  id: string;
  status: RequestStatus;
  message: string | null;
  createdAt: string;
  ownerConfirmedAt: string | null;
  requesterConfirmedAt: string | null;
  completedAt: string | null;
}

export interface OwnerActionableRequest {
  id: string;
  requesterName: string;
  message: string | null;
  status: RequestStatus;
  createdAt: string;
  ownerConfirmedAt: string | null;
  requesterConfirmedAt: string | null;
  completedAt: string | null;
}

export interface ItemDetailRecord {
  id: string;
  title: string;
  description: string | null;
  condition: ItemCondition;
  pickupSpot: string;
  status: ItemStatus;
  createdAt: string;
  categoryId: number | null;
  categoryName: string;
  departmentName: string;
  images: ItemDetailImage[];
  owner: ItemOwnerSummary;
  isSignedIn: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isSaved: boolean;
  userRequest: UserRequestSummary | null;
  ownerRequests: OwnerActionableRequest[];
  pendingRequestCount: number;
  similarItems: BrowseItemRecord[];
}

export type ItemDetailLoadResult =
  | { state: 'ok'; item: ItemDetailRecord }
  | { state: 'unconfigured' }
  | { state: 'not_found' }
  | { state: 'error'; message: string };

interface RawRelationName {
  name: string;
}

function getRelName(rel: RawRelationName | RawRelationName[] | null | undefined, fallback: string) {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.name ?? fallback;
  return rel.name;
}

export async function getItemDetail(id: string): Promise<ItemDetailLoadResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { state: 'unconfigured' };
  }

  if (!isValidUuid(id)) {
    return { state: 'not_found' };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: item, error: itemError } = await supabase
      .from('items')
      .select(
        `
        id,
        owner_id,
        title,
        description,
        condition,
        pickup_spot,
        status,
        created_at,
        category_id,
        categories ( name ),
        departments ( name ),
        item_images ( id, path, position )
        `,
      )
      .eq('id', id)
      .maybeSingle();

    if (itemError) {
      return { state: 'error', message: 'Could not load this item right now.' };
    }

    if (!item) {
      return { state: 'not_found' };
    }

    const isSignedIn = Boolean(user);
    const isOwner = user?.id === item.owner_id;

    let isAdmin = false;
    if (user) {
      const { data: meProfile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      isAdmin = meProfile?.role === 'admin';
    }

    // Hide archived items from non-owners/non-admins (friendly 404)
    if (item.status === 'archived' && !isOwner && !isAdmin) {
      return { state: 'not_found' };
    }

    // Fetch owner profile, owner reuse count, user request, saved state, owner requests, similar items in parallel
    const [ownerRes, reusedCountRes, userReqRes, savedRes, ownerReqsRes, similarRes] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, departments ( name )')
          .eq('id', item.owner_id)
          .maybeSingle(),
        supabase
          .from('items')
          .select('id', { count: 'exact', head: true })
          .eq('owner_id', item.owner_id)
          .eq('status', 'handed_over'),
        user && !isOwner
          ? supabase
              .from('requests')
              .select(
                'id, status, message, created_at, handovers ( owner_confirmed_at, requester_confirmed_at, completed_at )',
              )
              .eq('item_id', item.id)
              .eq('requester_id', user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        user
          ? supabase
              .from('saved_items')
              .select('item_id')
              .eq('user_id', user.id)
              .eq('item_id', item.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        isOwner || isAdmin
          ? supabase
              .from('requests')
              .select(
                'id, status, message, created_at, profiles:requester_id ( full_name ), handovers ( owner_confirmed_at, requester_confirmed_at, completed_at )',
              )
              .eq('item_id', item.id)
              .in('status', ['pending', 'approved'])
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        item.category_id
          ? supabase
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
              .eq('category_id', item.category_id)
              .neq('id', item.id)
              .neq('status', 'archived')
              .order('created_at', { ascending: false })
              .limit(3)
          : Promise.resolve({ data: [] }),
      ]);

    const sortedImages = [...(item.item_images ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((img) => ({
        id: img.id,
        path: img.path,
        position: img.position,
        url: supabase.storage.from('item-images').getPublicUrl(img.path).data.publicUrl,
      }));

    const ownerName = ownerRes.data?.full_name ?? 'Campus member';
    const ownerDept = getRelName(
      ownerRes.data?.departments as RawRelationName | RawRelationName[] | null,
      getRelName(item.departments as RawRelationName | RawRelationName[] | null, 'Campus'),
    );

    const similarItems: BrowseItemRecord[] = ((similarRes.data ?? []) as unknown[]).map((raw) => {
      const row = raw as {
        id: string;
        title: string;
        description: string | null;
        condition: ItemCondition;
        pickup_spot: string;
        status: ItemStatus;
        created_at: string;
        categories: RawRelationName | RawRelationName[] | null;
        departments: RawRelationName | RawRelationName[] | null;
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
        categoryName: getRelName(row.categories, 'Campus'),
        departmentName: getRelName(row.departments, 'Campus'),
        coverUrl: firstPath
          ? supabase.storage.from('item-images').getPublicUrl(firstPath).data.publicUrl
          : null,
      };
    });

    const rawUserReq = userReqRes.data as {
      id: string;
      status: RequestStatus;
      message: string | null;
      created_at: string;
      handovers:
        | {
            owner_confirmed_at: string | null;
            requester_confirmed_at: string | null;
            completed_at: string | null;
          }
        | {
            owner_confirmed_at: string | null;
            requester_confirmed_at: string | null;
            completed_at: string | null;
          }[]
        | null;
    } | null;

    const userHo = rawUserReq
      ? Array.isArray(rawUserReq.handovers)
        ? rawUserReq.handovers[0]
        : rawUserReq.handovers
      : null;

    const userRequest: UserRequestSummary | null = rawUserReq
      ? {
          id: rawUserReq.id,
          status: rawUserReq.status,
          message: rawUserReq.message,
          createdAt: rawUserReq.created_at,
          ownerConfirmedAt: userHo?.owner_confirmed_at ?? null,
          requesterConfirmedAt: userHo?.requester_confirmed_at ?? null,
          completedAt: userHo?.completed_at ?? null,
        }
      : null;

    const ownerRequests: OwnerActionableRequest[] = ((ownerReqsRes.data ?? []) as unknown[]).map(
      (raw) => {
        const r = raw as {
          id: string;
          status: RequestStatus;
          message: string | null;
          created_at: string;
          profiles: { full_name: string } | null;
          handovers:
            | {
                owner_confirmed_at: string | null;
                requester_confirmed_at: string | null;
                completed_at: string | null;
              }
            | {
                owner_confirmed_at: string | null;
                requester_confirmed_at: string | null;
                completed_at: string | null;
              }[]
            | null;
        };
        const ho = Array.isArray(r.handovers) ? r.handovers[0] : r.handovers;
        return {
          id: r.id,
          requesterName: r.profiles?.full_name ?? 'Campus member',
          message: r.message,
          status: r.status,
          createdAt: r.created_at,
          ownerConfirmedAt: ho?.owner_confirmed_at ?? null,
          requesterConfirmedAt: ho?.requester_confirmed_at ?? null,
          completedAt: ho?.completed_at ?? null,
        };
      },
    );

    const pendingRequestCount = ownerRequests.filter((r) => r.status === 'pending').length;

    return {
      state: 'ok',
      item: {
        id: item.id,
        title: item.title,
        description: item.description,
        condition: item.condition,
        pickupSpot: item.pickup_spot,
        status: item.status,
        createdAt: item.created_at,
        categoryId: item.category_id,
        categoryName: getRelName(
          item.categories as RawRelationName | RawRelationName[] | null,
          'Campus',
        ),
        departmentName: getRelName(
          item.departments as RawRelationName | RawRelationName[] | null,
          'Campus',
        ),
        images: sortedImages,
        owner: {
          id: item.owner_id,
          fullName: ownerName,
          departmentName: ownerDept,
          initials: deriveDisplayInitials(ownerName),
          reusedCount: reusedCountRes.count ?? 0,
        },
        isSignedIn,
        isOwner,
        isAdmin,
        isSaved: Boolean(savedRes.data),
        userRequest,
        ownerRequests,
        pendingRequestCount,
        similarItems,
      },
    };
  } catch {
    return { state: 'error', message: 'Unable to load this listing right now.' };
  }
}
