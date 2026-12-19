import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { WantedDetailClient } from '@/components/features/WantedDetailClient';
import { getWantedPostDetail } from '@/lib/queries/wanted';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Wanted post',
};

interface WantedDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function WantedDetailPage({ params }: WantedDetailPageProps) {
  const { id } = await params;
  const result = await getWantedPostDetail(id);

  if (result.state === 'not_found') {
    notFound();
  }

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      {result.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mx-auto max-w-[720px] p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h1 className="font-display text-2xl font-bold text-ink">
                Connect Supabase to view wanted post details
              </h1>
              <p className="mt-2 font-sans text-sm text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured
                and migrations <code className="rounded bg-bone px-1 py-0.5">0011–0012</code> are
                applied, full post details and offers load live here.
              </p>
              <Link
                href="/wanted"
                className={getButtonClasses({ variant: 'primary', size: 'md', className: 'mt-6' })}
              >
                Back to wanted board
              </Link>
            </div>
          </div>
        </Card>
      ) : result.state === 'error' ? (
        <Card surface="paper" radius="panel" className="mx-auto max-w-[720px] p-8">
          <p className="font-sans text-sm text-ink">{result.message}</p>
        </Card>
      ) : (
        <WantedDetailClient post={result.post} />
      )}
    </section>
  );
}
