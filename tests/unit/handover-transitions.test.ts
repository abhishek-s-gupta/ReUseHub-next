import { describe, expect, it } from 'vitest';
import {
  canTransitionItemStatus,
  canTransitionRequestStatus,
  computeHandoverProgress,
  parseRpcErrorMessage,
} from '@/lib/validators/handover';

describe('item status transitions', () => {
  it('allows valid system and owner transitions', () => {
    expect(canTransitionItemStatus('available', 'reserved', 'system')).toBe(true);
    expect(canTransitionItemStatus('reserved', 'available', 'system')).toBe(true);
    expect(canTransitionItemStatus('reserved', 'handed_over', 'system')).toBe(true);
    expect(canTransitionItemStatus('available', 'archived', 'owner')).toBe(true);
    expect(canTransitionItemStatus('reserved', 'archived', 'owner')).toBe(true);
  });

  it('blocks illegal transitions and unauthorized actors', () => {
    // Requesters can never mutate item status
    expect(canTransitionItemStatus('available', 'reserved', 'requester')).toBe(false);
    expect(canTransitionItemStatus('reserved', 'handed_over', 'requester')).toBe(false);

    // Owners cannot forge handed_over or reserve directly without RPC
    expect(canTransitionItemStatus('reserved', 'handed_over', 'owner')).toBe(false);
    expect(canTransitionItemStatus('available', 'reserved', 'owner')).toBe(false);

    // handed_over is terminal (even for system)
    expect(canTransitionItemStatus('handed_over', 'available', 'system')).toBe(false);
    expect(canTransitionItemStatus('handed_over', 'archived', 'owner')).toBe(false);

    // Cannot jump straight from available to handed_over
    expect(canTransitionItemStatus('available', 'handed_over', 'system')).toBe(false);

    // Self-transitions blocked
    expect(canTransitionItemStatus('available', 'available', 'system')).toBe(false);
  });
});

describe('request status transitions', () => {
  it('allows valid owner, requester, and system transitions', () => {
    expect(canTransitionRequestStatus('pending', 'approved', 'owner')).toBe(true);
    expect(canTransitionRequestStatus('pending', 'declined', 'owner')).toBe(true);
    expect(canTransitionRequestStatus('approved', 'declined', 'owner')).toBe(true);

    expect(canTransitionRequestStatus('pending', 'cancelled', 'requester')).toBe(true);
    expect(canTransitionRequestStatus('approved', 'cancelled', 'requester')).toBe(true);

    expect(canTransitionRequestStatus('approved', 'completed', 'system')).toBe(true);
  });

  it('blocks every illegal request transition', () => {
    // Requester cannot approve, decline, or complete own request
    expect(canTransitionRequestStatus('pending', 'approved', 'requester')).toBe(false);
    expect(canTransitionRequestStatus('pending', 'declined', 'requester')).toBe(false);
    expect(canTransitionRequestStatus('approved', 'completed', 'requester')).toBe(false);

    // Owner cannot skip directly to completed without handover RPC
    expect(canTransitionRequestStatus('pending', 'completed', 'owner')).toBe(false);
    expect(canTransitionRequestStatus('approved', 'completed', 'owner')).toBe(false);

    // Terminal states cannot be reopened
    expect(canTransitionRequestStatus('completed', 'cancelled', 'requester')).toBe(false);
    expect(canTransitionRequestStatus('completed', 'declined', 'owner')).toBe(false);
    expect(canTransitionRequestStatus('declined', 'approved', 'owner')).toBe(false);
    expect(canTransitionRequestStatus('cancelled', 'pending', 'requester')).toBe(false);
    expect(canTransitionRequestStatus('cancelled', 'approved', 'owner')).toBe(false);

    // Race simulation: approving an already-approved or declined request must fail
    expect(canTransitionRequestStatus('approved', 'approved', 'owner')).toBe(false);
    expect(canTransitionRequestStatus('declined', 'approved', 'system')).toBe(false);
  });
});

describe('computeHandoverProgress', () => {
  it('tracks every stage from requested through completed', () => {
    expect(
      computeHandoverProgress({
        requestStatus: 'pending',
        ownerConfirmedAt: null,
        requesterConfirmedAt: null,
        completedAt: null,
      }).stage,
    ).toBe('requested');

    expect(
      computeHandoverProgress({
        requestStatus: 'approved',
        ownerConfirmedAt: null,
        requesterConfirmedAt: null,
        completedAt: null,
      }).stage,
    ).toBe('approved');

    const awaitingRequester = computeHandoverProgress({
      requestStatus: 'approved',
      ownerConfirmedAt: '2026-12-19T10:00:00Z',
      requesterConfirmedAt: null,
      completedAt: null,
    });
    expect(awaitingRequester.stage).toBe('awaiting_other');
    expect(awaitingRequester.label).toBe('Waiting for requester');

    const done = computeHandoverProgress({
      requestStatus: 'completed',
      ownerConfirmedAt: '2026-12-19T10:00:00Z',
      requesterConfirmedAt: '2026-12-19T10:05:00Z',
      completedAt: '2026-12-19T10:05:00Z',
    });
    expect(done.completed).toBe(true);
    expect(done.stage).toBe('completed');
  });
});

describe('parseRpcErrorMessage', () => {
  it('parses prefixed Postgres RPC errors into typed codes', () => {
    expect(parseRpcErrorMessage('CONFLICT: This item is no longer available.')).toEqual({
      code: 'CONFLICT',
      message: 'This item is no longer available.',
    });
    expect(parseRpcErrorMessage('FORBIDDEN: Only the item owner can approve.')).toEqual({
      code: 'FORBIDDEN',
      message: 'Only the item owner can approve.',
    });
    expect(parseRpcErrorMessage('UNAUTHORIZED: Please sign in.')).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Please sign in.',
    });
    expect(parseRpcErrorMessage('unexpected postgres text').code).toBe('SERVER_ERROR');
  });
});
