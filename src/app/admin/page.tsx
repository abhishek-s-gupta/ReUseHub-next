import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import { Card, CountUp, getButtonClasses, Tag } from '@/components/ui';
import { getAdminAuditLogs, getAdminPlatformStats } from '@/lib/queries/admin';
import { formatAuditAction } from '@/lib/validators/admin';
import { formatRelativeDate } from '@/lib/validators/requests';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const [statsRes, logsRes] = await Promise.all([
    getAdminPlatformStats(),
    getAdminAuditLogs({ page: 1, limit: 6 }),
  ]);

  if (!statsRes.ok) {
    return (
      <Card surface="paper" radius="panel" className="mt-8 p-8">
        <p className="font-sans text-sm text-ink">
          {statsRes.error ?? 'Could not load platform stats.'}
        </p>
      </Card>
    );
  }

  const s = statsRes.stats;
  const maxStatusCount = Math.max(
    1,
    s.availableItems,
    s.reservedItems,
    s.handedOverItems,
    s.archivedItems,
  );

  const breakdown = [
    { label: 'Available', count: s.availableItems, color: 'bg-pine' },
    { label: 'Reserved', count: s.reservedItems, color: 'bg-butter' },
    { label: 'Handed over', count: s.handedOverItems, color: 'bg-persimmon' },
    { label: 'Archived', count: s.archivedItems, color: 'bg-sand' },
  ];

  return (
    <div className="mt-8 flex flex-col gap-8">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card surface="pine" radius="panel" className="p-6">
          <p className="font-sans text-label font-semibold uppercase text-paper/75">Total items</p>
          <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-butter">
            <CountUp value={s.totalItems} />
          </p>
          <p className="mt-2 font-sans text-xs text-paper/80">{s.availableItems} available now</p>
        </Card>

        <Card surface="paper" radius="panel" className="p-6">
          <p className="font-sans text-label font-semibold uppercase text-mute">Members</p>
          <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-ink">
            <CountUp value={s.totalUsers} />
          </p>
          <p className="mt-2 font-sans text-xs text-mute">
            {s.suspendedUsers} suspended · {s.totalRequests} requests
          </p>
        </Card>

        <Card surface="paper" radius="panel" className="p-6">
          <p className="font-sans text-label font-semibold uppercase text-mute">Handovers</p>
          <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-ink">
            <CountUp value={s.completedHandovers} />
          </p>
          <p className="mt-2 font-sans text-xs text-mute">Recorded in reuse log</p>
        </Card>

        <Card surface={s.openReports > 0 ? 'persimmon' : 'paper'} radius="panel" className="p-6">
          <p
            className={
              s.openReports > 0
                ? 'font-sans text-label font-semibold uppercase text-ink/80'
                : 'font-sans text-label font-semibold uppercase text-mute'
            }
          >
            Open reports
          </p>
          <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-ink">
            <CountUp value={s.openReports} />
          </p>
          <Link
            href="/admin/reports"
            className="mt-3 inline-flex items-center gap-1 font-sans text-xs font-bold text-ink underline-offset-2 hover:underline"
          >
            <span>Open queue</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </Card>
      </div>

      {/* Listing Status Breakdown + Recent Audit Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card surface="paper" radius="panel" className="p-6 sm:p-8 lg:col-span-5">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            Listing breakdown
          </h2>
          <ul className="mt-6 flex flex-col gap-4">
            {breakdown.map((row) => (
              <li key={row.label}>
                <div className="mb-1.5 flex items-center justify-between font-sans text-sm">
                  <span className="font-medium text-ink">{row.label}</span>
                  <span className="font-bold text-ink">{row.count}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-pill bg-bone">
                  <div
                    className={`h-full rounded-pill ${row.color}`}
                    style={{ width: `${Math.round((row.count / maxStatusCount) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-2">
            <Link
              href="/admin/listings"
              className={getButtonClasses({ variant: 'dark', size: 'sm' })}
            >
              Manage listings
            </Link>
            <Link
              href="/admin/users"
              className={getButtonClasses({ variant: 'outline', size: 'sm' })}
            >
              Manage users
            </Link>
            <a
              href="/admin/export-handovers"
              className={getButtonClasses({ variant: 'outline', size: 'sm' })}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export handovers CSV</span>
            </a>
          </div>
        </Card>

        <Card surface="paper" radius="panel" className="p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
              Recent audit activity
            </h2>
            <Link
              href="/admin/audit"
              className="inline-flex min-h-[44px] items-center gap-1 font-sans text-xs font-bold text-ink hover:underline"
            >
              <span>View all ({s.auditLogCount})</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {logsRes.logs.length === 0 ? (
            <p className="mt-6 font-sans text-sm text-mute">
              No moderation actions have been recorded yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-sand">
              {logsRes.logs.map((entry) => {
                const meta = formatAuditAction(entry.action);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-2 py-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Tag variant={meta.tone}>{meta.label}</Tag>
                        <span className="font-sans text-xs text-mute">by {entry.actorName}</span>
                      </div>
                      <p className="mt-1 font-sans text-sm text-ink">{entry.summary}</p>
                    </div>
                    <span className="font-sans text-xs text-mute">
                      {formatRelativeDate(entry.createdAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
