import type { Metadata } from 'next';
import { Card } from '@/components/ui';
import { AdminListingsClient } from '@/components/features/AdminListingsClient';
import { getAdminListings } from '@/lib/queries/admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin — Listings',
};

interface AdminListingsPageProps {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}

export default async function AdminListingsPage({ searchParams }: AdminListingsPageProps) {
  const params = await searchParams;
  const pageNum = Number(params.page ?? '1');
  const data = await getAdminListings({
    q: params.q,
    status: params.status,
    page: Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1,
  });

  if (!data.ok) {
    return (
      <Card surface="paper" radius="panel" className="mt-8 p-8">
        <p className="font-sans text-sm text-ink">{data.error ?? 'Could not load listings.'}</p>
      </Card>
    );
  }

  return (
    <AdminListingsClient
      items={data.items}
      totalCount={data.totalCount}
      page={data.page}
      totalPages={data.totalPages}
      initialQuery={params.q ?? ''}
      initialStatus={params.status ?? ''}
    />
  );
}
