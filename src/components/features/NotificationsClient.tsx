'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card, getButtonClasses, Tag, useToast } from '@/components/ui';
import { NotificationIcon } from '@/components/features/NotificationIcon';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '@/lib/actions/notifications';
import type { NotificationRecord } from '@/lib/queries/notifications';
import { formatNotification } from '@/lib/utils/notifications';
import { formatRelativeDate } from '@/lib/validators/requests';
import { cn } from '@/lib/utils';

export interface NotificationsClientProps {
  initialItems: readonly NotificationRecord[];
  initialUnreadCount: number;
  totalCount: number;
  totalPages: number;
  page: number;
}

export function NotificationsClient({
  initialItems,
  initialUnreadCount,
  totalCount,
  totalPages,
  page,
}: NotificationsClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState<NotificationRecord[]>([...initialItems]);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [isPending, startTransition] = useTransition();

  const handleMarkOne = (id: string, redirectHref?: string) => {
    const target = items.find((item) => item.id === id);
    if (target && !target.readAt) {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item)),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    }

    startTransition(async () => {
      if (target && !target.readAt) {
        const res = await markNotificationReadAction(id);
        if (!res.ok) {
          toast({ title: 'Could not mark read', description: res.error, variant: 'error' });
          router.refresh();
          return;
        }
      }
      if (redirectHref) {
        router.push(redirectHref);
      } else {
        router.refresh();
      }
    });
  };

  const handleMarkAll = () => {
    if (unreadCount === 0) return;
    const nowIso = new Date().toISOString();
    setItems((prev) => prev.map((item) => (item.readAt ? item : { ...item, readAt: nowIso })));
    setUnreadCount(0);

    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.ok) {
        toast({
          title: 'Could not update notifications',
          description: res.error,
          variant: 'error',
        });
      } else {
        toast({ title: 'All caught up!', variant: 'success', duration: 2500 });
      }
      router.refresh();
    });
  };

  return (
    <div className="mt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Tag variant={unreadCount > 0 ? 'butter' : 'sand'}>{unreadCount} unread</Tag>
          <span className="font-sans text-sm text-mute">{totalCount} total</span>
        </div>

        {unreadCount > 0 ? (
          <Button
            type="button"
            variant="dark"
            size="sm"
            disabled={isPending}
            onClick={handleMarkAll}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mark all read</span>
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <Card surface="paper" radius="panel" className="p-10 text-center sm:p-14">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            No notifications yet
          </h2>
          <p className="mt-2 font-sans text-sm text-mute">
            Requests, approvals, declines, and handover updates will show up here in real time.
          </p>
          <Link
            href="/browse"
            className={getButtonClasses({ variant: 'primary', size: 'md', className: 'mt-6' })}
          >
            Browse items
          </Link>
        </Card>
      ) : (
        <Card surface="paper" radius="panel" className="overflow-hidden">
          <ul className="divide-y divide-sand">
            {items.map((item) => {
              const view = formatNotification(item.type, item.payload);
              const unread = !item.readAt;
              return (
                <li
                  key={item.id}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-4 px-5 py-5 transition-colors sm:px-7',
                    unread ? 'bg-butter/15' : 'bg-paper',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleMarkOne(item.id, view.href)}
                    className="flex min-w-0 flex-1 items-start gap-4 text-left"
                  >
                    <NotificationIcon type={view.type} accent={view.accent} className="h-10 w-10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-base font-bold text-ink">{view.title}</p>
                        {unread ? (
                          <span aria-label="Unread" className="h-2 w-2 rounded-full bg-persimmon" />
                        ) : null}
                      </div>
                      <p className="mt-0.5 font-sans text-sm text-mute">{view.body}</p>
                      <p className="mt-1 font-sans text-xs text-mute/80">
                        {formatRelativeDate(item.createdAt)}
                      </p>
                    </div>
                  </button>

                  {unread ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleMarkOne(item.id)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark read</span>
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Notifications pagination"
          className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-sand pt-6"
        >
          <p className="font-sans text-sm text-mute">
            Page <strong className="text-ink">{page}</strong> of{' '}
            <strong className="text-ink">{totalPages}</strong>
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={page > 1 ? `/notifications?page=${page - 1}` : '/notifications'}
              aria-disabled={page <= 1}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: page <= 1 ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link
              href={`/notifications?page=${Math.min(totalPages, page + 1)}`}
              aria-disabled={page >= totalPages}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: page >= totalPages ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
