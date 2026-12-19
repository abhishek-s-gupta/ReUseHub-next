import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ItemCondition, ItemStatus, RequestStatus } from '@/lib/supabase/database.types';

export interface DashboardRequestItem {
  requestId: string;
  itemId: string;
  itemTitle: string;
  itemStatus: ItemStatus;
  pickupSpot: string;
  categoryName: string;
  otherPartyName: string;
  message: string | null;
  status: RequestStatus;
  createdAt: string;
  ownerConfirmedAt: string | null;
  requesterConfirmedAt: string | null;
  completedAt: string | null;
}

export interface DashboardListingSummary {
  id: string;
  title: string;
  condition: ItemCondition;
  pickupSpot: string;
  status: ItemStatus;
  categoryName: string;
  departmentName: string;
  coverUrl: string | null;
  createdAt: string;
}

export interface DashboardDataResult {
  state: 'ok' | 'unconfigured' | 'unauthenticated' | 'error';
  userName?: string;
  incomingRequests: DashboardRequestItem[];
  outgoingRequests: DashboardRequestItem[];
  listings: DashboardListingSummary[];
  reusedCount: number;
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

export async function getDashboardData(): Promise<DashboardDataResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      state: 'unconfigured',
      incomingRequests: [],
      outgoingRequests: [],
      listings: [],
      reusedCount: 0,
    };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        state: 'unauthenticated',
        incomingRequests: [],
        outgoingRequests: [],
        listings: [],
        reusedCount: 0,
      };
    }

    const [{ data: profile }, { data: myItems }] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
      supabase
        .from('items')
        .select(
          `
          id,
          title,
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

    const itemRows = (myItems ?? []) as unknown as Array<{
      id: string;
      title: string;
      condition: ItemCondition;
      pickup_spot: string;
      status: ItemStatus;
      created_at: string;
      categories: RelName | RelName[] | null;
      departments: RelName | RelName[] | null;
      item_images: { path: string; position: number }[] | null;
    }>;

    const myItemIds = itemRows.map((i) => i.id);

    const [incomingRes, outgoingRes] = await Promise.all([
      myItemIds.length > 0
        ? supabase
            .from('requests')
            .select(
              `
              id,
              item_id,
              requester_id,
              message,
              status,
              created_at,
              items ( title, status, pickup_spot, categories ( name ) ),
              profiles:requester_id ( full_name ),
              handovers ( owner_confirmed_at, requester_confirmed_at, completed_at )
              `,
            )
            .in('item_id', myItemIds)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase
        .from('requests')
        .select(
          `
          id,
          item_id,
          message,
          status,
          created_at,
          items ( title, status, pickup_spot, owner_id, categories ( name ), profiles:owner_id ( full_name ) ),
          handovers ( owner_confirmed_at, requester_confirmed_at, completed_at )
          `,
        )
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    const incomingRequests: DashboardRequestItem[] = ((incomingRes.data ?? []) as unknown[]).map(
      (raw) => {
        const row = raw as {
          id: string;
          item_id: string;
          message: string | null;
          status: RequestStatus;
          created_at: string;
          items: {
            title: string;
            status: ItemStatus;
            pickup_spot: string;
            categories: RelName | RelName[] | null;
          } | null;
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
        const ho = Array.isArray(row.handovers) ? row.handovers[0] : row.handovers;
        return {
          requestId: row.id,
          itemId: row.item_id,
          itemTitle: row.items?.title ?? 'Campus item',
          itemStatus: row.items?.status ?? 'available',
          pickupSpot: row.items?.pickup_spot ?? 'On campus',
          categoryName: pickName(row.items?.categories, 'Campus'),
          otherPartyName: row.profiles?.full_name ?? 'Campus member',
          message: row.message,
          status: row.status,
          createdAt: row.created_at,
          ownerConfirmedAt: ho?.owner_confirmed_at ?? null,
          requesterConfirmedAt: ho?.requester_confirmed_at ?? null,
          completedAt: ho?.completed_at ?? null,
        };
      },
    );

    const outgoingRequests: DashboardRequestItem[] = ((outgoingRes.data ?? []) as unknown[]).map(
      (raw) => {
        const row = raw as {
          id: string;
          item_id: string;
          message: string | null;
          status: RequestStatus;
          created_at: string;
          items: {
            title: string;
            status: ItemStatus;
            pickup_spot: string;
            categories: RelName | RelName[] | null;
            profiles: { full_name: string } | null;
          } | null;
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
        const ho = Array.isArray(row.handovers) ? row.handovers[0] : row.handovers;
        return {
          requestId: row.id,
          itemId: row.item_id,
          itemTitle: row.items?.title ?? 'Campus item',
          itemStatus: row.items?.status ?? 'available',
          pickupSpot: row.items?.pickup_spot ?? 'On campus',
          categoryName: pickName(row.items?.categories, 'Campus'),
          otherPartyName: row.items?.profiles?.full_name ?? 'Item owner',
          message: row.message,
          status: row.status,
          createdAt: row.created_at,
          ownerConfirmedAt: ho?.owner_confirmed_at ?? null,
          requesterConfirmedAt: ho?.requester_confirmed_at ?? null,
          completedAt: ho?.completed_at ?? null,
        };
      },
    );

    const listings: DashboardListingSummary[] = itemRows.map((row) => {
      const firstPath = [...(row.item_images ?? [])].sort((a, b) => a.position - b.position)[0]
        ?.path;
      return {
        id: row.id,
        title: row.title,
        condition: row.condition,
        pickupSpot: row.pickup_spot,
        status: row.status,
        categoryName: pickName(row.categories, 'Campus'),
        departmentName: pickName(row.departments, 'Campus'),
        coverUrl: firstPath
          ? supabase.storage.from('item-images').getPublicUrl(firstPath).data.publicUrl
          : null,
        createdAt: row.created_at,
      };
    });

    const reusedCount = listings.filter((l) => l.status === 'handed_over').length;

    return {
      state: 'ok',
      userName: profile?.full_name ?? user.email?.split('@')[0] ?? 'Member',
      incomingRequests,
      outgoingRequests,
      listings,
      reusedCount,
    };
  } catch {
    return {
      state: 'error',
      incomingRequests: [],
      outgoingRequests: [],
      listings: [],
      reusedCount: 0,
      errorMessage: 'Could not load your reuse hub right now.',
    };
  }
}
