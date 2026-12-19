import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { DashboardClient } from '@/components/features/DashboardClient';
import { getDashboardData } from '@/lib/queries/dashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My hub',
};

interface DashboardPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const data = await getDashboardData();

  if (data.state === 'unauthenticated') {
    redirect('/sign-in?next=%2Fdashboard');
  }

  if (data.state === 'unconfigured') {
    return (
      <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
        <p className="font-sans text-label font-semibold uppercase text-mute">My hub</p>
        <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
          Your reuse <span className="text-persimmon">hub.</span>
        </h1>

        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to load your live dashboard
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is connected
                and migrations <code className="rounded bg-bone px-1 py-0.5">0001–0008</code> are
                applied, your KPI counts, 6-month reuse chart, requests inbox, saved items, and
                listing manager load directly from Postgres with zero sample data.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/browse"
                  className={getButtonClasses({ variant: 'primary', size: 'md' })}
                >
                  Browse items
                </Link>
                <Link href="/list" className={getButtonClasses({ variant: 'outline', size: 'md' })}>
                  List an item
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </section>
    );
  }

  if (data.state === 'error') {
    return (
      <section className="mx-auto w-full max-w-container px-5 py-16 sm:px-8">
        <Card surface="paper" radius="panel" className="p-8">
          <p className="font-sans text-sm text-ink">{data.errorMessage}</p>
        </Card>
      </section>
    );
  }

  const initialSection =
    params.tab === 'requests'
      ? 'requests'
      : params.tab === 'listings'
        ? 'listings'
        : params.tab === 'log'
          ? 'log'
          : params.tab === 'settings'
            ? 'settings'
            : 'overview';

  const initialTab =
    params.tab === 'saved' ? 'saved' : params.tab === 'outgoing' ? 'outgoing' : 'incoming';

  return <DashboardClient data={data} initialSection={initialSection} initialTab={initialTab} />;
}
