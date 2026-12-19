import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { ImpactCharts } from '@/components/features/ImpactCharts';
import { getCampusImpact } from '@/lib/queries/impact';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Impact',
};

export default async function ImpactPage() {
  const data = await getCampusImpact();

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Impact</p>
      <h1 className="mt-3 font-display text-[clamp(48px,7.5vw,96px)] font-extrabold leading-[0.88] tracking-[-0.045em] text-ink">
        Every reuse
        <br />
        <span className="text-persimmon">counts.</span>
      </h1>

      {data.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mt-10 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to display live campus impact
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                No sample numbers are shown here. Once{' '}
                <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured, this
                page renders verified department bars, the category donut chart, your personal reuse
                total, and the campus total directly from Postgres views.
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
        <Card surface="paper" radius="panel" className="mt-10 p-8">
          <p className="font-sans text-sm text-ink">{data.errorMessage}</p>
        </Card>
      ) : (
        <ImpactCharts data={data} />
      )}
    </section>
  );
}
