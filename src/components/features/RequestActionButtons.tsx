'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, X } from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import {
  approveRequestAction,
  confirmHandoverAction,
  declineRequestAction,
} from '@/lib/actions/handover';
import { cancelRequestAction } from '@/lib/actions/requests';
import type { RequestStatus } from '@/lib/supabase/database.types';

export interface RequestActionButtonsProps {
  requestId: string;
  itemId: string;
  role: 'owner' | 'requester';
  requestStatus: RequestStatus;
  ownerConfirmed: boolean;
  requesterConfirmed: boolean;
  onError?: (message: string) => void;
}

export function RequestActionButtons({
  requestId,
  itemId,
  role,
  requestStatus,
  ownerConfirmed,
  requesterConfirmed,
  onError,
}: RequestActionButtonsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<
    'approve' | 'decline' | 'cancel' | 'handover' | null
  >(null);

  const reportError = (msg: string) => {
    onError?.(msg);
    toast({ title: 'Action failed', description: msg, variant: 'error' });
  };

  const runApprove = () => {
    startTransition(async () => {
      const res = await approveRequestAction(requestId);
      setConfirming(null);
      if (!res.ok) {
        reportError(res.error ?? 'Could not approve request.');
        return;
      }
      toast({
        title: 'Request approved',
        description:
          res.declinedCount && res.declinedCount > 0
            ? `Item reserved. ${res.declinedCount} other pending request(s) were declined.`
            : 'Item is now reserved. Coordinate pickup to complete the handover.',
        variant: 'success',
      });
      router.refresh();
    });
  };

  const runDecline = () => {
    startTransition(async () => {
      const res = await declineRequestAction(requestId);
      setConfirming(null);
      if (!res.ok) {
        reportError(res.error ?? 'Could not decline request.');
        return;
      }
      toast({
        title: 'Request declined',
        description: res.itemReopened
          ? 'The requester was notified and your item is available again.'
          : 'The requester has been notified.',
        variant: 'default',
      });
      router.refresh();
    });
  };

  const runCancel = () => {
    startTransition(async () => {
      const res = await cancelRequestAction({ requestId, itemId });
      setConfirming(null);
      if (!res.ok) {
        reportError(res.error ?? 'Could not cancel request.');
        return;
      }
      toast({
        title: 'Request cancelled',
        description: 'The owner has been notified.',
        variant: 'default',
      });
      router.refresh();
    });
  };

  const runConfirmHandover = () => {
    startTransition(async () => {
      const res = await confirmHandoverAction(requestId);
      setConfirming(null);
      if (!res.ok) {
        reportError(res.error ?? 'Could not confirm handover.');
        return;
      }
      toast({
        title: res.completed ? 'Handover completed!' : 'Confirmation recorded',
        description: res.completed
          ? 'Both parties confirmed. Reuse has been recorded in your campus impact log.'
          : 'Waiting for the other party to confirm pickup.',
        variant: 'success',
      });
      router.refresh();
    });
  };

  if (
    requestStatus === 'completed' ||
    requestStatus === 'declined' ||
    requestStatus === 'cancelled'
  ) {
    return null;
  }

  // Owner reviewing a PENDING request
  if (role === 'owner' && requestStatus === 'pending') {
    if (confirming === 'approve') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isPending}
            onClick={runApprove}
          >
            {isPending ? (
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Confirm approve</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming(null)}
          >
            Back
          </Button>
        </div>
      );
    }

    if (confirming === 'decline') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="dark" size="sm" disabled={isPending} onClick={runDecline}>
            {isPending ? (
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <X className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Confirm decline</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming(null)}
          >
            Back
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={isPending}
          onClick={() => setConfirming('approve')}
        >
          Approve
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => setConfirming('decline')}
        >
          Decline
        </Button>
      </div>
    );
  }

  // Approved request -> Confirm handover + Cancel/Decline option
  if (requestStatus === 'approved') {
    const alreadyConfirmedByMe = role === 'owner' ? ownerConfirmed : requesterConfirmed;

    if (confirming === 'handover') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isPending}
            onClick={runConfirmHandover}
          >
            {isPending ? (
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Yes, confirm handover</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming(null)}
          >
            Back
          </Button>
        </div>
      );
    }

    if (confirming === 'cancel') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="dark" size="sm" disabled={isPending} onClick={runCancel}>
            {isPending ? (
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : null}
            <span>Confirm cancel</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming(null)}
          >
            Keep
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        {alreadyConfirmedByMe ? (
          <Button type="button" variant="dark" size="sm" disabled>
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>You confirmed</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming('handover')}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Confirm handover</span>
          </Button>
        )}

        {role === 'requester' ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming('cancel')}
          >
            Cancel request
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming('decline')}
          >
            Re-open item
          </Button>
        )}
      </div>
    );
  }

  // Requester viewing own pending request
  if (role === 'requester' && requestStatus === 'pending') {
    if (confirming === 'cancel') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="dark" size="sm" disabled={isPending} onClick={runCancel}>
            Confirm cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setConfirming(null)}
          >
            Keep
          </Button>
        </div>
      );
    }

    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() => setConfirming('cancel')}
      >
        Cancel request
      </Button>
    );
  }

  return null;
}
