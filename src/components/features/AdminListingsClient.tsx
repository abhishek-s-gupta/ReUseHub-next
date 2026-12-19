'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Archive,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
  Trash2,
} from 'lucide-react';
import { Button, Card, getButtonClasses, Input, Tag, useToast } from '@/components/ui';
import { adminArchiveItemAction, adminRemoveItemAction } from '@/lib/actions/admin';
import type { AdminListingRow } from '@/lib/queries/admin';
import { mapBrowseStatusBadge } from '@/lib/validators/browse';
import { CONDITION_LABELS } from '@/lib/validators/items';
import { formatRelativeDate } from '@/lib/validators/requests';
import { cn } from '@/lib/utils';

export interface AdminListingsClientProps {
  items: readonly AdminListingRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  initialQuery: string;
  initialStatus: string;
}

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'handed_over', label: 'Handed over' },
  { value: 'archived', label: 'Archived' },
] as const;

export function AdminListingsClient({
  items,
  totalCount,
  page,
  totalPages,
  initialQuery,
  initialStatus,
}: AdminListingsClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [searchValue, setSearchValue] = useState(initialQuery);
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    mode: 'archive' | 'remove';
  } | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const buildUrl = (next: { q?: string; status?: string; page?: number }) => {
    const sp = new URLSearchParams();
    const q = next.q !== undefined ? next.q : initialQuery;
    const status = next.status !== undefined ? next.status : initialStatus;
    const p = next.page ?? 1;
    if (q.trim()) sp.set('q', q.trim());
    if (status) sp.set('status', status);
    if (p > 1) sp.set('page', String(p));
    const qs = sp.toString();
    return qs ? `/admin/listings?${qs}` : '/admin/listings';
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    router.push(buildUrl({ q: searchValue, page: 1 }));
  };

  const handleConfirm = () => {
    if (!pendingAction) return;
    setError(null);
    const { id, mode } = pendingAction;

    startTransition(async () => {
      const res =
        mode === 'archive'
          ? await adminArchiveItemAction({ itemId: id, reason: reason.trim() || undefined })
          : await adminRemoveItemAction({ itemId: id, reason: reason.trim() || undefined });

      if (!res.ok) {
        setError(res.error ?? `Could not ${mode} listing.`);
        return;
      }

      toast({
        title: mode === 'archive' ? 'Listing archived' : 'Listing removed',
        description: 'Action recorded in the audit log.',
        variant: 'success',
      });
      setPendingAction(null);
      setReason('');
      router.refresh();
    });
  };

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <form onSubmit={handleSearch} className="flex w-full max-w-[440px] items-end gap-2">
          <div className="flex-1">
            <Input
              label="Search listings"
              type="search"
              placeholder="Title or pickup spot..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>
          <Button type="submit" variant="dark" size="md">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const active = initialStatus === opt.value;
            return (
              <Link
                key={opt.value || 'all'}
                href={buildUrl({ status: opt.value, page: 1 })}
                className={cn(
                  'inline-flex min-h-[40px] items-center rounded-pill px-4 font-sans text-xs font-semibold transition-colors',
                  active
                    ? 'bg-butter text-ink'
                    : 'border border-sand bg-paper text-ink hover:bg-sand/50',
                )}
              >
                {opt.label}
              </Link>
            );
          })}
        </div>
      </div>

      <p className="font-sans text-sm text-mute">
        Showing <strong className="text-ink">{items.length}</strong> of{' '}
        <strong className="text-ink">{totalCount}</strong> listings
      </p>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      {items.length === 0 ? (
        <Card surface="paper" radius="panel" className="p-10 text-center">
          <h2 className="font-display text-xl font-extrabold text-ink">No listings match</h2>
          <p className="mt-2 font-sans text-sm text-mute">
            Try clearing your search or selecting another status filter.
          </p>
          <Link
            href="/admin/listings"
            className={getButtonClasses({ variant: 'outline', size: 'sm', className: 'mt-5' })}
          >
            Reset filters
          </Link>
        </Card>
      ) : (
        <Card surface="paper" radius="panel" className="overflow-hidden">
          <ul className="divide-y divide-sand">
            {items.map((item) => {
              const badge =
                item.status === 'archived'
                  ? { label: 'Archived', variant: 'sand' as const }
                  : mapBrowseStatusBadge(item.status);
              const isConfirming = pendingAction?.id === item.id;

              return (
                <li key={item.id} className="p-5 sm:px-7">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Tag variant={badge.variant}>{badge.label}</Tag>
                        <Tag variant="outline">{item.categoryName}</Tag>
                        <span className="font-sans text-xs text-mute">
                          {formatRelativeDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 font-display text-lg font-extrabold text-ink">
                        {item.title}
                      </p>
                      <p className="mt-0.5 font-sans text-xs text-mute">
                        By {item.ownerName} · {item.departmentName} ·{' '}
                        {CONDITION_LABELS[item.condition]} · {item.pickupSpot}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/items/${item.id}`}
                        className={getButtonClasses({ variant: 'outline', size: 'sm' })}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View</span>
                      </Link>
                      {item.status !== 'archived' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => {
                            setError(null);
                            setReason('');
                            setPendingAction({ id: item.id, mode: 'archive' });
                          }}
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Archive</span>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="dark"
                        size="sm"
                        disabled={isPending}
                        onClick={() => {
                          setError(null);
                          setReason('');
                          setPendingAction({ id: item.id, mode: 'remove' });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </Button>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="mt-4 flex flex-col gap-3 rounded-card border border-sand bg-bone p-4">
                      <p className="font-display text-sm font-bold text-ink">
                        {pendingAction.mode === 'archive'
                          ? 'Confirm archiving this listing'
                          : 'Confirm permanently removing this listing'}
                      </p>
                      <Input
                        label="Reason (optional, recorded in audit log)"
                        placeholder="e.g. Duplicate listing, prohibited item, misleading details"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        maxLength={300}
                        disabled={isPending}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isPending}
                          onClick={handleConfirm}
                        >
                          {isPending
                            ? 'Working…'
                            : pendingAction.mode === 'archive'
                              ? 'Confirm archive'
                              : 'Confirm remove'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => {
                            setPendingAction(null);
                            setReason('');
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Admin listings pagination"
          className="flex items-center justify-between border-t border-sand pt-5"
        >
          <p className="font-sans text-sm text-mute">
            Page <strong className="text-ink">{page}</strong> of{' '}
            <strong className="text-ink">{totalPages}</strong>
          </p>
          <div className="flex gap-2">
            <Link
              href={buildUrl({ page: Math.max(1, page - 1) })}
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
              href={buildUrl({ page: Math.min(totalPages, page + 1) })}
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
