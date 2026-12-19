import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  AuditTargetType,
  ItemCondition,
  ItemStatus,
  Json,
  ReportStatus,
  UserRole,
} from '@/lib/supabase/database.types';
import { sanitizeAdminSearch } from '@/lib/validators/admin';

export const ADMIN_PAGE_SIZE = 15;

export type AdminAccessState = 'ok' | 'unconfigured' | 'unauthenticated' | 'forbidden';

export interface AdminAccessResult {
  state: AdminAccessState;
  userId?: string;
  fullName?: string;
}

/**
 * Strict server-side admin verification.
 * Always queries auth.getUser() and checks profiles.role === 'admin' on the server.
 */
export async function requireAdminAccess(): Promise<AdminAccessResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { state: 'unconfigured' };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { state: 'unauthenticated' };
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !profile || profile.role !== 'admin') {
      return { state: 'forbidden' };
    }

    return {
      state: 'ok',
      userId: user.id,
      fullName: profile.full_name,
    };
  } catch {
    return { state: 'forbidden' };
  }
}

export interface AdminPlatformStats {
  totalItems: number;
  availableItems: number;
  reservedItems: number;
  handedOverItems: number;
  archivedItems: number;
  totalUsers: number;
  suspendedUsers: number;
  totalRequests: number;
  completedHandovers: number;
  openReports: number;
  auditLogCount: number;
}

const EMPTY_STATS: AdminPlatformStats = {
  totalItems: 0,
  availableItems: 0,
  reservedItems: 0,
  handedOverItems: 0,
  archivedItems: 0,
  totalUsers: 0,
  suspendedUsers: 0,
  totalRequests: 0,
  completedHandovers: 0,
  openReports: 0,
  auditLogCount: 0,
};

function readInt(obj: Record<string, Json | undefined>, key: string): number {
  const val = obj[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
}

export async function getAdminPlatformStats(): Promise<{
  ok: boolean;
  stats: AdminPlatformStats;
  error?: string;
}> {
  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, stats: EMPTY_STATS, error: 'Admin access required.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, stats: EMPTY_STATS, error: 'Supabase not configured.' };

  const { data, error } = await supabase.rpc('get_admin_platform_stats');
  if (error || !data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, stats: EMPTY_STATS, error: 'Could not load platform stats.' };
  }

  const obj = data as Record<string, Json | undefined>;
  return {
    ok: true,
    stats: {
      totalItems: readInt(obj, 'totalItems'),
      availableItems: readInt(obj, 'availableItems'),
      reservedItems: readInt(obj, 'reservedItems'),
      handedOverItems: readInt(obj, 'handedOverItems'),
      archivedItems: readInt(obj, 'archivedItems'),
      totalUsers: readInt(obj, 'totalUsers'),
      suspendedUsers: readInt(obj, 'suspendedUsers'),
      totalRequests: readInt(obj, 'totalRequests'),
      completedHandovers: readInt(obj, 'completedHandovers'),
      openReports: readInt(obj, 'openReports'),
      auditLogCount: readInt(obj, 'auditLogCount'),
    },
  };
}

interface RelName {
  name: string;
}

interface RelProfile {
  full_name: string;
}

function pickName(rel: RelName | RelName[] | null | undefined, fallback: string): string {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.name ?? fallback;
  return rel.name;
}

function pickFullName(rel: RelProfile | RelProfile[] | null | undefined, fallback: string): string {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.full_name ?? fallback;
  return rel.full_name;
}

export interface AdminListingRow {
  id: string;
  title: string;
  status: ItemStatus;
  condition: ItemCondition;
  pickupSpot: string;
  ownerId: string;
  ownerName: string;
  categoryName: string;
  departmentName: string;
  createdAt: string;
}

export async function getAdminListings(params: {
  q?: string;
  status?: string;
  page?: number;
}): Promise<{
  ok: boolean;
  items: AdminListingRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  error?: string;
}> {
  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, items: [], totalCount: 0, page: 1, totalPages: 1, error: 'Forbidden' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, items: [], totalCount: 0, page: 1, totalPages: 1, error: 'Unconfigured' };
  }

  const page = Number.isInteger(params.page) && (params.page ?? 0) > 0 ? Number(params.page) : 1;
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const to = from + ADMIN_PAGE_SIZE - 1;
  const cleanQ = sanitizeAdminSearch(params.q);

  let query = supabase
    .from('items')
    .select(
      `
      id,
      title,
      status,
      condition,
      pickup_spot,
      owner_id,
      created_at,
      profiles ( full_name ),
      categories ( name ),
      departments ( name )
      `,
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (
    params.status &&
    ['available', 'reserved', 'handed_over', 'archived'].includes(params.status)
  ) {
    query = query.eq('status', params.status as ItemStatus);
  }

  if (cleanQ) {
    query = query.or(`title.ilike.%${cleanQ}%,pickup_spot.ilike.%${cleanQ}%`);
  }

  const { data, count, error } = await query;
  if (error) {
    return {
      ok: false,
      items: [],
      totalCount: 0,
      page,
      totalPages: 1,
      error: 'Could not load listings.',
    };
  }

  const rows: AdminListingRow[] = ((data ?? []) as unknown[]).map((raw) => {
    const row = raw as {
      id: string;
      title: string;
      status: ItemStatus;
      condition: ItemCondition;
      pickup_spot: string;
      owner_id: string;
      created_at: string;
      profiles: RelProfile | RelProfile[] | null;
      categories: RelName | RelName[] | null;
      departments: RelName | RelName[] | null;
    };
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      condition: row.condition,
      pickupSpot: row.pickup_spot,
      ownerId: row.owner_id,
      ownerName: pickFullName(row.profiles, 'Member'),
      categoryName: pickName(row.categories, 'Campus'),
      departmentName: pickName(row.departments, 'Campus'),
      createdAt: row.created_at,
    };
  });

  const totalCount = count ?? 0;
  return {
    ok: true,
    items: rows,
    totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(totalCount / ADMIN_PAGE_SIZE)),
  };
}

export interface AdminUserRow {
  id: string;
  fullName: string;
  role: UserRole;
  departmentName: string;
  isSuspended: boolean;
  suspendedReason: string | null;
  suspendedAt: string | null;
  createdAt: string;
  listingCount: number;
  isSelf: boolean;
}

export async function getAdminUsers(params: {
  q?: string;
  status?: string;
  page?: number;
}): Promise<{
  ok: boolean;
  users: AdminUserRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  error?: string;
}> {
  const access = await requireAdminAccess();
  if (access.state !== 'ok' || !access.userId) {
    return { ok: false, users: [], totalCount: 0, page: 1, totalPages: 1, error: 'Forbidden' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, users: [], totalCount: 0, page: 1, totalPages: 1, error: 'Unconfigured' };
  }

  const page = Number.isInteger(params.page) && (params.page ?? 0) > 0 ? Number(params.page) : 1;
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const to = from + ADMIN_PAGE_SIZE - 1;
  const cleanQ = sanitizeAdminSearch(params.q);

  let query = supabase
    .from('profiles')
    .select(
      `
      id,
      full_name,
      role,
      is_suspended,
      suspended_reason,
      suspended_at,
      created_at,
      departments ( name )
      `,
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (params.status === 'suspended') {
    query = query.eq('is_suspended', true);
  } else if (params.status === 'active') {
    query = query.eq('is_suspended', false);
  }

  if (cleanQ) {
    query = query.ilike('full_name', `%${cleanQ}%`);
  }

  const { data, count, error } = await query;
  if (error) {
    return {
      ok: false,
      users: [],
      totalCount: 0,
      page,
      totalPages: 1,
      error: 'Could not load users.',
    };
  }

  const profileRows = (data ?? []) as unknown as Array<{
    id: string;
    full_name: string;
    role: UserRole;
    is_suspended: boolean;
    suspended_reason: string | null;
    suspended_at: string | null;
    created_at: string;
    departments: RelName | RelName[] | null;
  }>;

  const userIds = profileRows.map((u) => u.id);
  const listingCounts = new Map<string, number>();

  if (userIds.length > 0) {
    const { data: itemsData } = await supabase
      .from('items')
      .select('owner_id')
      .in('owner_id', userIds);

    for (const row of itemsData ?? []) {
      listingCounts.set(row.owner_id, (listingCounts.get(row.owner_id) ?? 0) + 1);
    }
  }

  const totalCount = count ?? 0;
  return {
    ok: true,
    users: profileRows.map((u) => ({
      id: u.id,
      fullName: u.full_name,
      role: u.role,
      departmentName: pickName(u.departments, 'Unassigned'),
      isSuspended: Boolean(u.is_suspended),
      suspendedReason: u.suspended_reason,
      suspendedAt: u.suspended_at,
      createdAt: u.created_at,
      listingCount: listingCounts.get(u.id) ?? 0,
      isSelf: u.id === access.userId,
    })),
    totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(totalCount / ADMIN_PAGE_SIZE)),
  };
}

export interface AdminReportRow {
  id: string;
  itemId: string;
  itemTitle: string;
  itemStatus: ItemStatus;
  reporterName: string;
  reason: string;
  status: ReportStatus;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export async function getAdminReports(params: { status?: string; page?: number }): Promise<{
  ok: boolean;
  reports: AdminReportRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  error?: string;
}> {
  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, reports: [], totalCount: 0, page: 1, totalPages: 1, error: 'Forbidden' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      reports: [],
      totalCount: 0,
      page: 1,
      totalPages: 1,
      error: 'Unconfigured',
    };
  }

  const page = Number.isInteger(params.page) && (params.page ?? 0) > 0 ? Number(params.page) : 1;
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const to = from + ADMIN_PAGE_SIZE - 1;

  const statusFilter: ReportStatus =
    params.status === 'resolved' || params.status === 'dismissed' ? params.status : 'open';

  const { data, count, error } = await supabase
    .from('reports')
    .select(
      `
      id,
      item_id,
      reason,
      status,
      resolution_note,
      resolved_at,
      created_at,
      items ( title, status ),
      reporter:profiles!reports_reporter_id_fkey ( full_name )
      `,
      { count: 'exact' },
    )
    .eq('status', statusFilter)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    return {
      ok: false,
      reports: [],
      totalCount: 0,
      page,
      totalPages: 1,
      error: 'Could not load reports.',
    };
  }

  const reports: AdminReportRow[] = ((data ?? []) as unknown[]).map((raw) => {
    const row = raw as {
      id: string;
      item_id: string;
      reason: string;
      status: ReportStatus;
      resolution_note: string | null;
      resolved_at: string | null;
      created_at: string;
      items:
        { title: string; status: ItemStatus } | Array<{ title: string; status: ItemStatus }> | null;
      reporter: RelProfile | RelProfile[] | null;
    };
    const itemObj = Array.isArray(row.items) ? row.items[0] : row.items;
    return {
      id: row.id,
      itemId: row.item_id,
      itemTitle: itemObj?.title ?? 'Removed listing',
      itemStatus: itemObj?.status ?? 'archived',
      reporterName: pickFullName(row.reporter, 'Member'),
      reason: row.reason,
      status: row.status,
      resolutionNote: row.resolution_note,
      resolvedAt: row.resolved_at,
      createdAt: row.created_at,
    };
  });

  const totalCount = count ?? 0;
  return {
    ok: true,
    reports,
    totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(totalCount / ADMIN_PAGE_SIZE)),
  };
}

export interface AdminAuditLogRow {
  id: string;
  actorName: string;
  action: string;
  targetType: AuditTargetType;
  targetId: string;
  summary: string;
  createdAt: string;
}

export async function getAdminAuditLogs(params: { page?: number; limit?: number }): Promise<{
  ok: boolean;
  logs: AdminAuditLogRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  error?: string;
}> {
  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, logs: [], totalCount: 0, page: 1, totalPages: 1, error: 'Forbidden' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, logs: [], totalCount: 0, page: 1, totalPages: 1, error: 'Unconfigured' };
  }

  const pageSize =
    params.limit && params.limit > 0 && params.limit <= 50 ? params.limit : ADMIN_PAGE_SIZE;
  const page = Number.isInteger(params.page) && (params.page ?? 0) > 0 ? Number(params.page) : 1;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await supabase
    .from('audit_logs')
    .select(
      `
      id,
      action,
      target_type,
      target_id,
      summary,
      created_at,
      actor:profiles!audit_logs_actor_id_fkey ( full_name )
      `,
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    return {
      ok: false,
      logs: [],
      totalCount: 0,
      page,
      totalPages: 1,
      error: 'Could not load audit logs.',
    };
  }

  const logs: AdminAuditLogRow[] = ((data ?? []) as unknown[]).map((raw) => {
    const row = raw as {
      id: string;
      action: string;
      target_type: AuditTargetType;
      target_id: string;
      summary: string;
      created_at: string;
      actor: RelProfile | RelProfile[] | null;
    };
    return {
      id: row.id,
      actorName: pickFullName(row.actor, 'System'),
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      summary: row.summary,
      createdAt: row.created_at,
    };
  });

  const totalCount = count ?? 0;
  return {
    ok: true,
    logs,
    totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
  };
}
