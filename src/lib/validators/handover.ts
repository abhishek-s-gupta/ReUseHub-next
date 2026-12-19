import { z } from 'zod';
import type { ItemStatus, RequestStatus } from '@/lib/supabase/database.types';

const uuidSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
    message: 'Invalid request identifier.',
  });

export const requestRpcSchema = z.object({
  requestId: uuidSchema,
});

export type RequestRpcInput = z.infer<typeof requestRpcSchema>;

export type TransitionActor = 'owner' | 'requester' | 'system';

const ALLOWED_ITEM_TRANSITIONS: Record<ItemStatus, readonly ItemStatus[]> = {
  available: ['reserved', 'archived'],
  reserved: ['available', 'handed_over', 'archived'],
  handed_over: [], // terminal reuse record
  archived: ['available'],
};

export function canTransitionItemStatus(
  from: ItemStatus,
  to: ItemStatus,
  actor: TransitionActor = 'system',
): boolean {
  if (from === to) return false;

  const allowed = ALLOWED_ITEM_TRANSITIONS[from];
  if (!allowed.includes(to)) return false;

  if (actor === 'requester') {
    return false;
  }

  if (actor === 'owner') {
    // Only the handover completion RPC ('system') may mark handed_over or reopen from reserved via cancel RPC
    if (to === 'handed_over') return false;
    if (from === 'available' && to === 'reserved') return false;
    return true;
  }

  return true;
}

export function canTransitionRequestStatus(
  from: RequestStatus,
  to: RequestStatus,
  actor: TransitionActor,
): boolean {
  if (from === to) return false;

  if (from === 'completed' || from === 'declined' || from === 'cancelled') {
    return false; // Terminal states
  }

  if (actor === 'requester') {
    return (from === 'pending' || from === 'approved') && to === 'cancelled';
  }

  if (actor === 'owner') {
    if (from === 'pending') return to === 'approved' || to === 'declined';
    if (from === 'approved') return to === 'declined' || to === 'cancelled';
    return false;
  }

  // system (RPC transactions)
  if (from === 'pending') return to === 'approved' || to === 'declined' || to === 'cancelled';
  if (from === 'approved') return to === 'completed' || to === 'declined' || to === 'cancelled';
  return false;
}

export interface HandoverTimelineState {
  stage: 'requested' | 'approved' | 'awaiting_other' | 'completed' | 'declined' | 'cancelled';
  ownerConfirmed: boolean;
  requesterConfirmed: boolean;
  completed: boolean;
  label: string;
}

export function computeHandoverProgress(input: {
  requestStatus: RequestStatus;
  ownerConfirmedAt: string | null;
  requesterConfirmedAt: string | null;
  completedAt: string | null;
}): HandoverTimelineState {
  const ownerConfirmed = Boolean(input.ownerConfirmedAt);
  const requesterConfirmed = Boolean(input.requesterConfirmedAt);
  const completed = Boolean(input.completedAt) || input.requestStatus === 'completed';

  if (input.requestStatus === 'declined') {
    return {
      stage: 'declined',
      ownerConfirmed,
      requesterConfirmed,
      completed: false,
      label: 'Declined',
    };
  }

  if (input.requestStatus === 'cancelled') {
    return {
      stage: 'cancelled',
      ownerConfirmed,
      requesterConfirmed,
      completed: false,
      label: 'Cancelled',
    };
  }

  if (completed) {
    return {
      stage: 'completed',
      ownerConfirmed: true,
      requesterConfirmed: true,
      completed: true,
      label: 'Reused ✓',
    };
  }

  if (input.requestStatus === 'approved') {
    if (ownerConfirmed || requesterConfirmed) {
      return {
        stage: 'awaiting_other',
        ownerConfirmed,
        requesterConfirmed,
        completed: false,
        label: ownerConfirmed ? 'Waiting for requester' : 'Waiting for owner',
      };
    }
    return {
      stage: 'approved',
      ownerConfirmed: false,
      requesterConfirmed: false,
      completed: false,
      label: 'Approved — confirm pickup',
    };
  }

  return {
    stage: 'requested',
    ownerConfirmed: false,
    requesterConfirmed: false,
    completed: false,
    label: 'Pending approval',
  };
}

/**
 * Parses prefixed Postgres RPC error messages (e.g. "CONFLICT: This item is no longer available.")
 */
export function parseRpcErrorMessage(raw: string | undefined | null): {
  code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'SERVER_ERROR';
  message: string;
} {
  const msg = (raw ?? '').trim();
  if (msg.startsWith('UNAUTHORIZED:')) {
    return { code: 'UNAUTHORIZED', message: msg.replace('UNAUTHORIZED:', '').trim() };
  }
  if (msg.startsWith('FORBIDDEN:')) {
    return { code: 'FORBIDDEN', message: msg.replace('FORBIDDEN:', '').trim() };
  }
  if (msg.startsWith('NOT_FOUND:')) {
    return { code: 'NOT_FOUND', message: msg.replace('NOT_FOUND:', '').trim() };
  }
  if (msg.startsWith('CONFLICT:')) {
    return { code: 'CONFLICT', message: msg.replace('CONFLICT:', '').trim() };
  }
  return {
    code: 'SERVER_ERROR',
    message: 'Could not complete that action right now. Please try again.',
  };
}
