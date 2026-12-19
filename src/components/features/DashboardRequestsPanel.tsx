'use client';

import Link from 'next/link';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { HandoverTimeline } from '@/components/features/HandoverTimeline';
import { RequestActionButtons } from '@/components/features/RequestActionButtons';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import type { DashboardRequestItem } from '@/lib/queries/dashboard';
import { getCategoryIllustration } from '@/lib/validators/items';
import { formatRelativeDate } from '@/lib/validators/requests';

export interface DashboardRequestsPanelProps {
  incomingRequests: readonly DashboardRequestItem[];
  outgoingRequests: readonly DashboardRequestItem[];
}

function statusBadge(status: DashboardRequestItem['status']) {
  switch (status) {
    case 'approved':
      return { label: 'Approved', variant: 'butter' as const };
    case 'completed':
      return { label: 'Reused ✓', variant: 'available' as const };
    case 'declined':
      return { label: 'Declined', variant: 'sand' as const };
    case 'cancelled':
      return { label: 'Cancelled', variant: 'sand' as const };
    case 'pending':
    default:
      return { label: 'Pending', variant: 'butter' as const };
  }
}

export function DashboardRequestsPanel({
  incomingRequests,
  outgoingRequests,
}: DashboardRequestsPanelProps) {
  return (
    <div className="flex flex-col gap-8">
      {/* Requests to review (Owner view) */}
      <Card surface="paper" radius="panel" className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            Requests to review
          </h2>
          <Tag variant="sand">
            {
              incomingRequests.filter((r) => r.status === 'pending' || r.status === 'approved')
                .length
            }{' '}
            active
          </Tag>
        </div>

        {incomingRequests.length === 0 ? (
          <div className="mt-6 rounded-card border border-dashed border-sand bg-bone/60 p-8 text-center">
            <p className="font-sans text-sm text-mute">
              No incoming requests yet. When someone asks for one of your items, it will appear
              here.
            </p>
            <Link
              href="/list"
              className={getButtonClasses({ variant: 'primary', size: 'sm', className: 'mt-4' })}
            >
              List an item
            </Link>
          </div>
        ) : (
          <ul className="mt-6 flex flex-col divide-y divide-sand">
            {incomingRequests.map((req) => {
              const badge = statusBadge(req.status);
              return (
                <li key={req.requestId} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-input shadow-sm">
                        <ItemIllustration
                          kind={getCategoryIllustration(req.categoryName)}
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/items/${req.itemId}`}
                            className="font-display text-lg font-bold tracking-[-0.02em] text-ink hover:underline"
                          >
                            {req.itemTitle}
                          </Link>
                          <Tag variant={badge.variant}>{badge.label}</Tag>
                        </div>
                        <p className="font-sans text-sm text-mute">
                          Requested by <strong className="text-ink">{req.otherPartyName}</strong> ·{' '}
                          {formatRelativeDate(req.createdAt)}
                        </p>
                        {req.message ? (
                          <p className="mt-1.5 rounded-input bg-bone px-3 py-2 font-sans text-sm text-ink">
                            &ldquo;{req.message}&rdquo;
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <RequestActionButtons
                      requestId={req.requestId}
                      itemId={req.itemId}
                      role="owner"
                      requestStatus={req.status}
                      ownerConfirmed={Boolean(req.ownerConfirmedAt)}
                      requesterConfirmed={Boolean(req.requesterConfirmedAt)}
                    />
                  </div>

                  <HandoverTimeline
                    requestStatus={req.status}
                    ownerConfirmedAt={req.ownerConfirmedAt}
                    requesterConfirmedAt={req.requesterConfirmedAt}
                    completedAt={req.completedAt}
                    pickupSpot={req.pickupSpot}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Outgoing requests (Requester view) */}
      <Card surface="paper" radius="panel" className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            Items you requested
          </h2>
          <Tag variant="sand">{outgoingRequests.length} total</Tag>
        </div>

        {outgoingRequests.length === 0 ? (
          <div className="mt-6 rounded-card border border-dashed border-sand bg-bone/60 p-8 text-center">
            <p className="font-sans text-sm text-mute">
              You haven&apos;t requested any campus items yet.
            </p>
            <Link
              href="/browse"
              className={getButtonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
            >
              Browse items
            </Link>
          </div>
        ) : (
          <ul className="mt-6 flex flex-col divide-y divide-sand">
            {outgoingRequests.map((req) => {
              const badge = statusBadge(req.status);
              return (
                <li key={req.requestId} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-input shadow-sm">
                        <ItemIllustration
                          kind={getCategoryIllustration(req.categoryName)}
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/items/${req.itemId}`}
                            className="font-display text-lg font-bold tracking-[-0.02em] text-ink hover:underline"
                          >
                            {req.itemTitle}
                          </Link>
                          <Tag variant={badge.variant}>{badge.label}</Tag>
                        </div>
                        <p className="font-sans text-sm text-mute">
                          Owner: <strong className="text-ink">{req.otherPartyName}</strong> ·
                          Pickup: {req.pickupSpot}
                        </p>
                      </div>
                    </div>

                    <RequestActionButtons
                      requestId={req.requestId}
                      itemId={req.itemId}
                      role="requester"
                      requestStatus={req.status}
                      ownerConfirmed={Boolean(req.ownerConfirmedAt)}
                      requesterConfirmed={Boolean(req.requesterConfirmedAt)}
                    />
                  </div>

                  <HandoverTimeline
                    requestStatus={req.status}
                    ownerConfirmedAt={req.ownerConfirmedAt}
                    requesterConfirmedAt={req.requesterConfirmedAt}
                    completedAt={req.completedAt}
                    pickupSpot={req.pickupSpot}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
