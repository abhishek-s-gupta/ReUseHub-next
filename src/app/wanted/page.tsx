import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { WantedBoardClient } from '@/components/features/WantedBoardClient';
import { getWantedPosts } from '@/lib/queries/wanted';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Wanted board',
};

interface WantedPageProps {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}

export default async function WantedPage({ searchParams }: WantedPageProps) {
  const params = await searchParams;
  const pageNum = Number(params.page ?? '1');
  const data = await getWantedPosts({
    q: params.q,
    category: params.category,
    page: Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1,
  });

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Wanted board</p>
      <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Looking for <span className="text-persimmon">something?</span>
      </h1>
      <p className="mt-3 max-w-[560px] font-sans text-base text-mute">
        Post items you need for labs, classes, or projects — or offer gear sitting unused in your
        cupboard.
      </p>

      {data.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to load the Wanted board
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured
                and migrations <code className="rounded bg-bone px-1 py-0.5">0011–0012</code> are
                applied, open wanted posts, offers, and automatic match notifications will appear
                here.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/wanted/new"
                  className={getButtonClasses({ variant: 'primary', size: 'md' })}
                >
                  Post a request
                </Link>
                <Link
                  href="/browse"
                  className={getButtonClasses({ variant: 'outline', size: 'md' })}
                >
                  Browse items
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
        <WantedBoardClient
          posts={data.posts}
          categories={data.categories}
          totalCount={data.totalCount}
          page={data.page}
          totalPages={data.totalPages}
          initialQuery={params.q ?? ''}
          initialCategory={params.category ?? ''}
        />
      )}
    </section>
  );
}
