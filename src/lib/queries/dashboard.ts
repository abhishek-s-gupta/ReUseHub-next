import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ItemCondition, ItemStatus, RequestStatus } from '@/lib/supabase/database.types';
import type { MonthlyReusePoint } from '@/components/features/ReuseBarChart';
import type { BrowseItemRecord } from '@/lib/queries/browse';
import type { LookupOption } from '@/lib/actions/items';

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

export interface DashboardStats {
  activeListings: number;
  openRequests: number;
  itemsReused: number;
  thisSemester: number;
  monthlySeries: MonthlyReusePoint[];
}

export interface DashboardDataResult {
  state: 'ok' | 'unconfigured' | 'unauthenticated' | 'error';
  userName?: string;
  userEmail?: string;
  userDepartmentId?: string;
  departments: LookupOption[];
  stats: DashboardStats;
  incomingRequests: DashboardRequestItem[];
  outgoingRequests: DashboardRequestItem[];
  savedItems: BrowseItemRecord[];
  listings: DashboardListingSummary[];
  reuseLog: DashboardRequestItem[];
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

const EMPTY_STATS: DashboardStats = {
  activeListings: 0,
  openRequests: 0,
  itemsReused: 0,
  thisSemester: 0,
  monthlySeries: [],
};

export async function getDashboardData(): Promise<DashboardDataResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      state: 'unconfigured',
      departments: [],
      stats: EMPTY_STATS,
      incomingRequests: [],
      outgoingRequests: [],
      savedItems: [],
      listings: [],
      reuseLog: [],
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
        departments: [],
        stats: EMPTY_STATS,
        incomingRequests: [],
        outgoingRequests: [],
        savedItems: [],
        listings: [],
        reuseLog: [],
      };
    }

    const [profileRes, deptsRes, statsRes, myItemsRes, savedRes] = await Promise.all([
      supabase.from('profiles').select('full_name, department_id').eq('id', user.id).maybeSingle(),
      supabase.from('departments').select('id, name').order('name', { ascending: true }),
      supabase.rpc('get_user_dashboard_stats'),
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
      supabase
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
        .eq('user_id', user.id),
    ]);

    const itemRows = (myItemsRes.data ?? []) as unknown as Array<{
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

    const mapHandover = (
      raw:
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
        | null,
    ) => (Array.isArray(raw) ? raw[0] : raw);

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
          handovers: Parameters<typeof mapHandover>[0];
        };
        const ho = mapHandover(row.handovers);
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
          handovers: Parameters<typeof mapHandover>[0];
        };
        const ho = mapHandover(row.handovers);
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

    const savedItems: BrowseItemRecord[] = ((savedRes.data ?? []) as unknown[])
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

    const rpcStats = (statsRes.data ?? {}) as {
      active_listings?: number;
      open_requests?: number;
      items_reused?: number;
      this_semester?: number;
      monthly_series?: MonthlyReusePoint[];
    };

    const stats: DashboardStats = {
      activeListings: Number(
        rpcStats.active_listings ??
          listings.filter((l) => l.status === 'available' || l.status === 'reserved').length,
      ),
      openRequests: Number(
        rpcStats.open_requests ?? incomingRequests.filter((r) => r.status === 'pending').length,
      ),
      itemsReused: Number(
        rpcStats.items_reused ?? listings.filter((l) => l.status === 'handed_over').length,
      ),
      thisSemester: Number(
        rpcStats.this_semester ?? listings.filter((l) => l.status === 'handed_over').length,
      ),
      monthlySeries: Array.isArray(rpcStats.monthly_series) ? rpcStats.monthly_series : [],
    };

    const reuseLog = [...incomingRequests, ...outgoingRequests]
      .filter((r) => r.status === 'completed')
      .sort(
        (a, b) =>
          new Date(b.completedAt ?? b.createdAt).getTime() -
          new Date(a.completedAt ?? a.createdAt).getTime(),
      );

    return {
      state: 'ok',
      userName: profileRes.data?.full_name ?? user.email?.split('@')[0] ?? 'Member',
      userEmail: user.email ?? '',
      userDepartmentId: profileRes.data?.department_id ? String(profileRes.data.department_id) : '',
      departments: (deptsRes.data ?? []).map((d) => ({ value: String(d.id), label: d.name })),
      stats,
      incomingRequests,
      outgoingRequests,
      savedItems,
      listings,
      reuseLog,
    };
  } catch {
    return {
      state: 'error',
      departments: [],
      stats: EMPTY_STATS,
      incomingRequests: [],
      outgoingRequests: [],
      savedItems: [],
      listings: [],
      reuseLog: [],
      errorMessage: 'Could not load your reuse hub right now.',
    };
  }
}
