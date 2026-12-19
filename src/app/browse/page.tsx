import type { Metadata } from 'next';
import { BrowseClient } from '@/components/features/BrowseClient';
import { getCurrentUserSummary } from '@/lib/actions/auth';
import { getCatalogLookups } from '@/lib/actions/items';
import { fetchBrowseItems } from '@/lib/queries/browse';
import { parseBrowseParams } from '@/lib/validators/browse';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Browse',
};

interface BrowsePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
  const rawParams = await searchParams;
  const params = parseBrowseParams(rawParams);

  const [lookups, result, user] = await Promise.all([
    getCatalogLookups(),
    fetchBrowseItems(params),
    getCurrentUserSummary(),
  ]);

  return (
    <BrowseClient
      params={params}
      result={result}
      categories={lookups.categories}
      departments={lookups.departments}
      lookupError={lookups.error}
      isSignedIn={Boolean(user)}
    />
  );
}
