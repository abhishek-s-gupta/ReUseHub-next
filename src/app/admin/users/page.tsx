import type { Metadata } from 'next';
import { Card } from '@/components/ui';
import { AdminUsersClient } from '@/components/features/AdminUsersClient';
import { getAdminUsers } from '@/lib/queries/admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin — Users',
};

interface AdminUsersPageProps {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const params = await searchParams;
  const pageNum = Number(params.page ?? '1');
  const data = await getAdminUsers({
    q: params.q,
    status: params.status,
    page: Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1,
  });

  if (!data.ok) {
    return (
      <Card surface="paper" radius="panel" className="mt-8 p-8">
        <p className="font-sans text-sm text-ink">{data.error ?? 'Could not load users.'}</p>
      </Card>
    );
  }

  return (
    <AdminUsersClient
      users={data.users}
      totalCount={data.totalCount}
      page={data.page}
      totalPages={data.totalPages}
      initialQuery={params.q ?? ''}
      initialStatus={params.status ?? ''}
    />
  );
}
