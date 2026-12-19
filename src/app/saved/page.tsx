import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { SavedItemsClient } from '@/components/features/SavedItemsClient';
import { getSavedItems } from '@/lib/queries/saved';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Saved items',
};

export default async function SavedPage() {
  const data = await getSavedItems();

  if (data.state === 'unauthenticated') {
    redirect('/sign-in?next=%2Fsaved');
  }

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Bookmarks</p>
      <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Saved <span className="text-persimmon">items.</span>
      </h1>

      {data.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to access saved items
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is connected,
                items you bookmark across campus will be synced here with one-tap unsave.
              </p>
              <Link
                href="/browse"
                className={getButtonClasses({ variant: 'primary', size: 'md', className: 'mt-6' })}
              >
                Browse items
              </Link>
            </div>
          </div>
        </Card>
      ) : data.state === 'error' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8">
          <p className="font-sans text-sm text-ink">{data.errorMessage}</p>
        </Card>
      ) : (
        <SavedItemsClient initialItems={data.items} />
      )}
    </section>
  );
}
