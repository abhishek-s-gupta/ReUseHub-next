import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { getAdminAuditLogs } from '@/lib/queries/admin';
import { formatAuditAction } from '@/lib/validators/admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin — Audit log',
};

interface AdminAuditPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminAuditPage({ searchParams }: AdminAuditPageProps) {
  const params = await searchParams;
  const pageNum = Number(params.page ?? '1');
  const data = await getAdminAuditLogs({
    page: Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1,
  });

  if (!data.ok) {
    return (
      <Card surface="paper" radius="panel" className="mt-8 p-8">
        <p className="font-sans text-sm text-ink">{data.error ?? 'Could not load audit log.'}</p>
      </Card>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      <p className="font-sans text-sm text-mute">
        Immutable append-only record of every moderation action ({data.totalCount} total).
      </p>

      {data.logs.length === 0 ? (
        <Card surface="paper" radius="panel" className="p-10 text-center">
          <h2 className="font-display text-xl font-extrabold text-ink">No audit entries yet</h2>
          <p className="mt-2 font-sans text-sm text-mute">
            Archiving/removing listings, suspending users, and resolving reports are automatically
            logged here.
          </p>
        </Card>
      ) : (
        <Card surface="paper" radius="panel" className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sand font-sans text-label font-semibold uppercase text-mute">
                <th className="px-6 py-4">When</th>
                <th className="px-6 py-4">Who</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand font-sans text-sm">
              {data.logs.map((entry) => {
                const meta = formatAuditAction(entry.action);
                return (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-mute">
                      {new Date(entry.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-semibold text-ink">
                      {entry.actorName}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Tag variant={meta.tone}>{meta.label}</Tag>
                    </td>
                    <td className="px-6 py-4 text-ink">
                      <p>{entry.summary}</p>
                      <p className="mt-0.5 text-[11px] uppercase tracking-[0.06em] text-mute">
                        {entry.targetType} · {entry.targetId.slice(0, 8)}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {data.totalPages > 1 ? (
        <nav
          aria-label="Admin audit log pagination"
          className="flex items-center justify-between border-t border-sand pt-5"
        >
          <p className="font-sans text-sm text-mute">
            Page <strong className="text-ink">{data.page}</strong> of{' '}
            <strong className="text-ink">{data.totalPages}</strong>
          </p>
          <div className="flex gap-2">
            <Link
              href={`/admin/audit?page=${Math.max(1, data.page - 1)}`}
              aria-disabled={data.page <= 1}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: data.page <= 1 ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link
              href={`/admin/audit?page=${Math.min(data.totalPages, data.page + 1)}`}
              aria-disabled={data.page >= data.totalPages}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className:
                  data.page >= data.totalPages ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
