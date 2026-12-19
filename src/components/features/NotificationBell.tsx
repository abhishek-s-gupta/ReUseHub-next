'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Bell, Check, CheckCheck } from 'lucide-react';
import { NotificationIcon } from '@/components/features/NotificationIcon';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '@/lib/actions/notifications';
import type { NotificationRecord } from '@/lib/queries/notifications';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatNotification } from '@/lib/utils/notifications';
import { formatRelativeDate } from '@/lib/validators/requests';
import { cn } from '@/lib/utils';

export interface NotificationBellProps {
  userId: string;
  initialItems: readonly NotificationRecord[];
  initialUnreadCount: number;
}

export function NotificationBell({
  userId,
  initialItems,
  initialUnreadCount,
}: NotificationBellProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRecord[]>([...initialItems]);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems([...initialItems]);
    setUnreadCount(initialUnreadCount);
  }, [initialItems, initialUnreadCount]);

  // Live Supabase Realtime subscription for incoming/updated notifications
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            user_id: string;
            type: string;
            payload: NotificationRecord['payload'];
            read_at: string | null;
            created_at: string;
          };
          const record: NotificationRecord = {
            id: row.id,
            userId: row.user_id,
            type: row.type,
            payload: row.payload,
            readAt: row.read_at,
            createdAt: row.created_at,
          };
          setItems((prev) => {
            if (prev.some((existing) => existing.id === record.id)) return prev;
            return [record, ...prev].slice(0, 8);
          });
          if (!record.readAt) {
            setUnreadCount((c) => c + 1);
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as { id: string; read_at: string | null };
          setItems((prev) =>
            prev.map((item) => (item.id === row.id ? { ...item, readAt: row.read_at } : item)),
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const handleMarkOne = (id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    startTransition(async () => {
      await markNotificationReadAction(id);
    });
  };

  const handleMarkAll = () => {
    const nowIso = new Date().toISOString();
    setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? nowIso })));
    setUnreadCount(0);
    startTransition(async () => {
      await markAllNotificationsReadAction();
    });
  };

  const handleNotificationClick = (record: NotificationRecord, href: string) => {
    if (!record.readAt) {
      handleMarkOne(record.id);
    }
    setOpen(false);
    router.push(href);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-sand bg-paper text-ink transition-colors hover:bg-sand/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-persimmon px-1 font-sans text-[10px] font-extrabold leading-none text-ink shadow-sm"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-label="Notifications list"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.2, 0.7, 0.2, 1] }}
            className="absolute right-0 z-[70] mt-2 w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-card border border-sand bg-paper shadow-hover"
          >
            <div className="flex items-center justify-between border-b border-sand px-4 py-3">
              <p className="font-display text-sm font-bold text-ink">
                Notifications
                {unreadCount > 0 ? (
                  <span className="ml-1.5 font-sans text-xs font-semibold text-mute">
                    ({unreadCount} unread)
                  </span>
                ) : null}
              </p>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleMarkAll}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-pill px-2 font-sans text-[11px] font-semibold text-ink transition-colors hover:bg-bone"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              ) : null}
            </div>

            {items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="font-sans text-sm text-mute">You&apos;re all caught up.</p>
              </div>
            ) : (
              <ul className="max-h-[360px] divide-y divide-sand/70 overflow-y-auto">
                {items.map((record) => {
                  const view = formatNotification(record.type, record.payload);
                  const unread = !record.readAt;
                  return (
                    <li
                      key={record.id}
                      className={cn(
                        'flex items-start gap-3 px-4 py-3 transition-colors hover:bg-bone/70',
                        unread && 'bg-butter/15',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(record, view.href)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <NotificationIcon
                          type={view.type}
                          accent={view.accent}
                          className="h-9 w-9"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-xs font-bold text-ink">{view.title}</p>
                          <p className="mt-0.5 line-clamp-2 font-sans text-xs leading-snug text-mute">
                            {view.body}
                          </p>
                          <p className="mt-1 font-sans text-[10px] font-medium text-mute">
                            {formatRelativeDate(record.createdAt)}
                          </p>
                        </div>
                      </button>

                      {unread ? (
                        <button
                          type="button"
                          onClick={() => handleMarkOne(record.id)}
                          aria-label={`Mark "${view.title}" as read`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-sand"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-sand px-4 py-2.5">
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="flex min-h-[36px] items-center justify-center gap-1.5 font-sans text-xs font-semibold text-ink hover:underline"
              >
                <span>View all notifications</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
