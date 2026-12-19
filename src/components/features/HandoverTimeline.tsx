'use client';

import { Check, Clock } from 'lucide-react';
import { computeHandoverProgress } from '@/lib/validators/handover';
import type { RequestStatus } from '@/lib/supabase/database.types';
import { cn } from '@/lib/utils';

export interface HandoverTimelineProps {
  requestStatus: RequestStatus;
  ownerConfirmedAt: string | null;
  requesterConfirmedAt: string | null;
  completedAt: string | null;
  pickupSpot?: string;
}

export function HandoverTimeline({
  requestStatus,
  ownerConfirmedAt,
  requesterConfirmedAt,
  completedAt,
  pickupSpot,
}: HandoverTimelineProps) {
  const progress = computeHandoverProgress({
    requestStatus,
    ownerConfirmedAt,
    requesterConfirmedAt,
    completedAt,
  });

  if (progress.stage === 'declined' || progress.stage === 'cancelled') {
    return (
      <div className="rounded-input border border-sand bg-bone px-4 py-3 font-sans text-xs font-semibold text-mute">
        Request {progress.label.toLowerCase()}.
      </div>
    );
  }

  const steps = [
    {
      label: 'Requested',
      detail: 'Sent to owner',
      done: true,
      active: progress.stage === 'requested',
    },
    {
      label: 'Approved',
      detail: pickupSpot ? `Pickup: ${pickupSpot}` : 'Item reserved',
      done:
        progress.stage === 'approved' ||
        progress.stage === 'awaiting_other' ||
        progress.stage === 'completed',
      active: progress.stage === 'approved',
    },
    {
      label: 'Confirmed',
      detail: `Owner ${progress.ownerConfirmed ? '✓' : '·'} · Requester ${progress.requesterConfirmed ? '✓' : '·'}`,
      done: progress.completed,
      active: progress.stage === 'awaiting_other',
    },
    {
      label: 'Reused',
      detail: progress.completed ? 'Recorded in log' : 'Pending both',
      done: progress.completed,
      active: false,
    },
  ];

  return (
    <ol aria-label="Handover progress" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {steps.map((step) => (
        <li key={step.label} className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
              step.done
                ? 'bg-pine text-paper'
                : step.active
                  ? 'bg-persimmon text-ink'
                  : 'bg-sand text-mute',
            )}
          >
            {step.done ? (
              <Check className="h-3 w-3" strokeWidth={3} />
            ) : (
              <Clock className="h-3 w-3" />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-display text-xs font-bold leading-tight text-ink">{step.label}</p>
            <p className="truncate font-sans text-[11px] text-mute">{step.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
