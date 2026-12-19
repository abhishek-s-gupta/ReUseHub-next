import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { DashboardRequestsPanel } from '@/components/features/DashboardRequestsPanel';
import { getDashboardData } from '@/lib/queries/dashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My hub',
};

export default async function DashboardPage() {
  const data = await getDashboardData();

  if (data.state === 'unauthenticated') {
    redirect('/sign-in?next=%2Fdashboard');
  }

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">My hub</p>
      <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Your reuse <span className="text-persimmon">hub.</span>
      </h1>

      {data.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to view live requests &amp; handovers
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                Atomic Postgres RPCs (
                <code className="rounded bg-bone px-1 py-0.5">approve_request</code>,{' '}
                <code className="rounded bg-bone px-1 py-0.5">decline_request</code>,{' '}
                <code className="rounded bg-bone px-1 py-0.5">cancel_request</code>,{' '}
                <code className="rounded bg-bone px-1 py-0.5">confirm_handover</code>) and inline
                confirmation controls are wired and ready once{' '}
                <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured.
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
      ) : data.state === 'error' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8">
          <p className="font-sans text-sm text-ink">{data.errorMessage}</p>
        </Card>
      ) : (
        <div className="mt-8">
          <DashboardRequestsPanel
            incomingRequests={data.incomingRequests}
            outgoingRequests={data.outgoingRequests}
          />
        </div>
      )}
    </section>
  );
}
