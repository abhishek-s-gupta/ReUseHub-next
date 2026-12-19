'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  XCircle,
} from 'lucide-react';
import { Button, Card, getButtonClasses, Input, Tag, useToast } from '@/components/ui';
import { adminResolveReportAction } from '@/lib/actions/admin';
import type { AdminReportRow } from '@/lib/queries/admin';
import { formatRelativeDate } from '@/lib/validators/requests';
import { cn } from '@/lib/utils';

export interface AdminReportsClientProps {
  reports: readonly AdminReportRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  activeStatus: 'open' | 'resolved' | 'dismissed';
}

const REPORT_TABS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
] as const;

export function AdminReportsClient({
  reports,
  totalCount,
  page,
  totalPages,
  activeStatus,
}: AdminReportsClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleResolve = (
    report: AdminReportRow,
    resolution: 'resolved' | 'dismissed',
    archiveItem: boolean,
  ) => {
    setError(null);
    setBusyId(report.id);

    startTransition(async () => {
      const res = await adminResolveReportAction({
        reportId: report.id,
        resolution,
        note: notes[report.id]?.trim() || undefined,
        archiveItem,
      });

      setBusyId(null);

      if (!res.ok) {
        setError(res.error ?? 'Could not update report.');
        return;
      }

      toast({
        title:
          resolution === 'dismissed'
            ? 'Report dismissed'
            : archiveItem
              ? 'Report resolved & listing archived'
              : 'Report resolved',
        description: 'Recorded in the audit log.',
        variant: 'success',
      });
      router.refresh();
    });
  };

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {REPORT_TABS.map((tab) => {
            const active = activeStatus === tab.value;
            return (
              <Link
                key={tab.value}
                href={`/admin/reports?status=${tab.value}`}
                className={cn(
                  'inline-flex min-h-[40px] items-center rounded-pill px-4 font-sans text-xs font-semibold transition-colors',
                  active
                    ? 'bg-butter text-ink'
                    : 'border border-sand bg-paper text-ink hover:bg-sand/50',
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <p className="font-sans text-sm text-mute">
          {totalCount} {totalCount === 1 ? 'report' : 'reports'}
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      {reports.length === 0 ? (
        <Card surface="paper" radius="panel" className="p-10 text-center">
          <h2 className="font-display text-xl font-extrabold text-ink">
            No {activeStatus} reports
          </h2>
          <p className="mt-2 font-sans text-sm text-mute">
            {activeStatus === 'open'
              ? 'Campus moderation queue is clear right now.'
              : `No reports have been marked ${activeStatus} yet.`}
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {reports.map((report) => {
            const busy = isPending && busyId === report.id;
            return (
              <Card key={report.id} surface="paper" radius="card" className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Tag
                        variant={
                          report.status === 'open'
                            ? 'persimmon'
                            : report.status === 'resolved'
                              ? 'available'
                              : 'sand'
                        }
                      >
                        {report.status}
                      </Tag>
                      <span className="font-sans text-xs text-mute">
                        Reported by {report.reporterName} · {formatRelativeDate(report.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-extrabold text-ink">
                      {report.itemTitle}
                    </h3>
                    <p className="mt-2 font-sans text-sm leading-relaxed text-ink">
                      {report.reason}
                    </p>
                    {report.resolutionNote ? (
                      <p className="mt-2 rounded-input bg-bone px-3 py-2 font-sans text-xs text-mute">
                        <strong className="text-ink">Resolution note:</strong>{' '}
                        {report.resolutionNote}
                      </p>
                    ) : null}
                  </div>

                  <Link
                    href={`/items/${report.itemId}`}
                    className={getButtonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View listing</span>
                  </Link>
                </div>

                {report.status === 'open' ? (
                  <div className="mt-5 flex flex-col gap-3 border-t border-sand pt-4">
                    <Input
                      label="Resolution note (optional)"
                      placeholder="Short note recorded in the audit log..."
                      value={notes[report.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      maxLength={500}
                      disabled={busy}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleResolve(report, 'resolved', false)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resolve</span>
                      </Button>
                      {report.itemStatus !== 'archived' ? (
                        <Button
                          type="button"
                          variant="dark"
                          size="sm"
                          disabled={busy}
                          onClick={() => handleResolve(report, 'resolved', true)}
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Resolve &amp; archive</span>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleResolve(report, 'dismissed', false)}
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Dismiss</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Admin reports pagination"
          className="flex items-center justify-between border-t border-sand pt-5"
        >
          <p className="font-sans text-sm text-mute">
            Page <strong className="text-ink">{page}</strong> of{' '}
            <strong className="text-ink">{totalPages}</strong>
          </p>
          <div className="flex gap-2">
            <Link
              href={`/admin/reports?status=${activeStatus}&page=${Math.max(1, page - 1)}`}
              aria-disabled={page <= 1}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: page <= 1 ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link
              href={`/admin/reports?status=${activeStatus}&page=${Math.min(totalPages, page + 1)}`}
              aria-disabled={page >= totalPages}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: page >= totalPages ? 'pointer-events-none opacity-50' : undefined,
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
