import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/database.types';

export const NOTIFICATIONS_PAGE_SIZE = 12;

export interface NotificationRecord {
  id: string;
  userId: string;
  type: string;
  payload: Json;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsPageResult {
  state: 'ok' | 'unconfigured' | 'unauthenticated' | 'error';
  items: NotificationRecord[];
  unreadCount: number;
  totalCount: number;
  page: number;
  totalPages: number;
  errorMessage?: string;
}

export async function getNotificationsPage(page: number = 1): Promise<NotificationsPageResult> {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      state: 'unconfigured',
      items: [],
      unreadCount: 0,
      totalCount: 0,
      page: 1,
      totalPages: 1,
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
        items: [],
        unreadCount: 0,
        totalCount: 0,
        page: 1,
        totalPages: 1,
      };
    }

    const from = (safePage - 1) * NOTIFICATIONS_PAGE_SIZE;
    const to = from + NOTIFICATIONS_PAGE_SIZE - 1;

    const [listRes, unreadRes] = await Promise.all([
      supabase
        .from('notifications')
        .select('id, user_id, type, payload, read_at, created_at', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .is('read_at', null),
    ]);

    if (listRes.error) {
      return {
        state: 'error',
        items: [],
        unreadCount: 0,
        totalCount: 0,
        page: safePage,
        totalPages: 1,
        errorMessage: 'Could not load notifications right now.',
      };
    }

    const totalCount = listRes.count ?? 0;
    return {
      state: 'ok',
      items: (listRes.data ?? []).map((row) => ({
        id: row.id,
        userId: row.user_id,
        type: row.type,
        payload: row.payload,
        readAt: row.read_at,
        createdAt: row.created_at,
      })),
      unreadCount: unreadRes.count ?? 0,
      totalCount,
      page: safePage,
      totalPages: Math.max(1, Math.ceil(totalCount / NOTIFICATIONS_PAGE_SIZE)),
    };
  } catch {
    return {
      state: 'error',
      items: [],
      unreadCount: 0,
      totalCount: 0,
      page: safePage,
      totalPages: 1,
      errorMessage: 'Unable to reach notifications right now.',
    };
  }
}

export async function getRecentNotificationsForBell(): Promise<{
  items: NotificationRecord[];
  unreadCount: number;
}> {
  const res = await getNotificationsPage(1);
  if (res.state !== 'ok') {
    return { items: [], unreadCount: 0 };
  }
  return {
    items: res.items.slice(0, 6),
    unreadCount: res.unreadCount,
  };
}
