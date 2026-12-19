import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { NotificationsClient } from '@/components/features/NotificationsClient';
import { getNotificationsPage } from '@/lib/queries/notifications';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Notifications',
};

interface NotificationsPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function NotificationsPage({ searchParams }: NotificationsPageProps) {
  const params = await searchParams;
  const pageNum = Number(params.page ?? '1');
  const data = await getNotificationsPage(Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1);

  if (data.state === 'unauthenticated') {
    redirect('/sign-in?next=%2Fnotifications');
  }

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Inbox</p>
      <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Notifications<span className="text-persimmon">.</span>
      </h1>

      {data.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase for live notifications
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured
                and migrations <code className="rounded bg-bone px-1 py-0.5">0001–0009</code> are
                applied, real-time request alerts, approvals, declines, and handover confirmations
                will stream here via Supabase Realtime.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/browse"
                  className={getButtonClasses({ variant: 'primary', size: 'md' })}
                >
                  Browse items
                </Link>
                <Link
                  href="/dashboard"
                  className={getButtonClasses({ variant: 'outline', size: 'md' })}
                >
                  Go to my hub
                </Link>
              </div>
            </div>
          </div>
        </Card>
      ) : data.state === 'error' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8">
          <p className="font-sans text-sm text-ink">{data.errorMessage}</p>
        </Card>
      ) : (
        <NotificationsClient
          initialItems={data.items}
          initialUnreadCount={data.unreadCount}
          totalCount={data.totalCount}
          totalPages={data.totalPages}
          page={data.page}
        />
      )}
    </section>
  );
}
