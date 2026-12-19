'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';
import { Button, Card, getButtonClasses, Input, Tag, useToast } from '@/components/ui';
import { adminSetUserSuspendedAction } from '@/lib/actions/admin';
import type { AdminUserRow } from '@/lib/queries/admin';
import { formatRelativeDate } from '@/lib/validators/requests';
import { cn } from '@/lib/utils';

export interface AdminUsersClientProps {
  users: readonly AdminUserRow[];
  totalCount: number;
  page: number;
  totalPages: number;
  initialQuery: string;
  initialStatus: string;
}

const FILTER_OPTIONS = [
  { value: '', label: 'All users' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
] as const;

export function AdminUsersClient({
  users,
  totalCount,
  page,
  totalPages,
  initialQuery,
  initialStatus,
}: AdminUsersClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [searchValue, setSearchValue] = useState(initialQuery);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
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
    return qs ? `/admin/users?${qs}` : '/admin/users';
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    router.push(buildUrl({ q: searchValue, page: 1 }));
  };

  const handleConfirm = (user: AdminUserRow) => {
    setError(null);
    const nextSuspend = !user.isSuspended;

    startTransition(async () => {
      const res = await adminSetUserSuspendedAction({
        userId: user.id,
        suspend: nextSuspend,
        reason: reason.trim() || undefined,
      });

      if (!res.ok) {
        setError(res.error ?? 'Could not update user status.');
        return;
      }

      toast({
        title: nextSuspend ? 'User suspended' : 'User restored',
        description: `${user.fullName} updated. Recorded in audit log.`,
        variant: 'success',
      });
      setPendingUserId(null);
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
              label="Search members"
              type="search"
              placeholder="Search by full name..."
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
          {FILTER_OPTIONS.map((opt) => {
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
        Showing <strong className="text-ink">{users.length}</strong> of{' '}
        <strong className="text-ink">{totalCount}</strong> campus members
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

      {users.length === 0 ? (
        <Card surface="paper" radius="panel" className="p-10 text-center">
          <h2 className="font-display text-xl font-extrabold text-ink">No members found</h2>
          <Link
            href="/admin/users"
            className={getButtonClasses({ variant: 'outline', size: 'sm', className: 'mt-5' })}
          >
            Reset filters
          </Link>
        </Card>
      ) : (
        <Card surface="paper" radius="panel" className="overflow-hidden">
          <ul className="divide-y divide-sand">
            {users.map((user) => {
              const cannotSuspend = user.isSelf || (user.role === 'admin' && !user.isSuspended);
              const isConfirming = pendingUserId === user.id;

              return (
                <li key={user.id} className="p-5 sm:px-7">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-lg font-extrabold text-ink">
                          {user.fullName}
                        </p>
                        {user.role === 'admin' ? (
                          <Tag variant="butter">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            <span>Admin</span>
                          </Tag>
                        ) : null}
                        <Tag variant={user.isSuspended ? 'persimmon' : 'available'}>
                          {user.isSuspended ? 'Suspended' : 'Active'}
                        </Tag>
                      </div>
                      <p className="mt-1 font-sans text-xs text-mute">
                        {user.departmentName} · {user.listingCount}{' '}
                        {user.listingCount === 1 ? 'listing' : 'listings'} · Joined{' '}
                        {formatRelativeDate(user.createdAt)}
                      </p>
                      {user.isSuspended && user.suspendedReason ? (
                        <p className="mt-1 font-sans text-xs text-ink">
                          Reason: <span className="text-mute">{user.suspendedReason}</span>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                      {cannotSuspend ? (
                        <span className="font-sans text-xs font-medium text-mute">
                          {user.isSelf ? 'Current admin' : 'Protected admin'}
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant={user.isSuspended ? 'outline' : 'dark'}
                          size="sm"
                          disabled={isPending}
                          onClick={() => {
                            setError(null);
                            setReason('');
                            setPendingUserId(user.id);
                          }}
                        >
                          {user.isSuspended ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Unsuspend</span>
                            </>
                          ) : (
                            <>
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Suspend</span>
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="mt-4 flex flex-col gap-3 rounded-card border border-sand bg-bone p-4">
                      <p className="font-display text-sm font-bold text-ink">
                        {user.isSuspended
                          ? `Restore access for ${user.fullName}?`
                          : `Suspend ${user.fullName}? They will be blocked from listing and requesting items.`}
                      </p>
                      <Input
                        label="Reason (optional, recorded in audit log)"
                        placeholder={
                          user.isSuspended
                            ? 'e.g. Resolved after review'
                            : 'e.g. Repeated spam listings or no-shows'
                        }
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
                          onClick={() => handleConfirm(user)}
                        >
                          {isPending
                            ? 'Saving…'
                            : user.isSuspended
                              ? 'Confirm unsuspend'
                              : 'Confirm suspend'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => {
                            setPendingUserId(null);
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
          aria-label="Admin users pagination"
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
