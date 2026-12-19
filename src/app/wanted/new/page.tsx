import type { Metadata } from 'next';
import { WantedPostForm } from '@/components/features/WantedPostForm';
import { getCatalogLookups } from '@/lib/actions/items';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Post a wanted request',
};

interface NewWantedPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function NewWantedPage({ searchParams }: NewWantedPageProps) {
  const params = await searchParams;
  const lookups = await getCatalogLookups();

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <WantedPostForm
        categories={lookups.categories}
        initialTitle={(params.q ?? '').trim().slice(0, 80)}
        supabaseConfigured={lookups.configured}
      />
    </section>
  );
}
