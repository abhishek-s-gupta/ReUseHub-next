import type { Metadata } from 'next';
import { Card } from '@/components/ui';
import { AdminReportsClient } from '@/components/features/AdminReportsClient';
import { getAdminReports } from '@/lib/queries/admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin — Reports',
};

interface AdminReportsPageProps {
  searchParams: Promise<{ status?: string; page?: string }>;
}

export default async function AdminReportsPage({ searchParams }: AdminReportsPageProps) {
  const params = await searchParams;
  const activeStatus =
    params.status === 'resolved' || params.status === 'dismissed' ? params.status : 'open';
  const pageNum = Number(params.page ?? '1');
  const data = await getAdminReports({
    status: activeStatus,
    page: Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1,
  });

  if (!data.ok) {
    return (
      <Card surface="paper" radius="panel" className="mt-8 p-8">
        <p className="font-sans text-sm text-ink">{data.error ?? 'Could not load reports.'}</p>
      </Card>
    );
  }

  return (
    <AdminReportsClient
      reports={data.reports}
      totalCount={data.totalCount}
      page={data.page}
      totalPages={data.totalPages}
      activeStatus={activeStatus}
    />
  );
}
