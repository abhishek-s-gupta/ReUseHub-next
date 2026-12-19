import { describe, expect, it } from 'vitest';
import {
  createRequestSchema,
  formatRelativeDate,
  MAX_REQUEST_MESSAGE_LENGTH,
  resolveItemActionState,
} from '@/lib/validators/requests';

const SAMPLE_UUID = 'a0000000-0000-4000-8000-000000000001';

describe('createRequestSchema', () => {
  it('accepts valid UUID with optional message up to 500 chars', () => {
    expect(createRequestSchema.safeParse({ itemId: SAMPLE_UUID }).success).toBe(true);
    expect(
      createRequestSchema.safeParse({
        itemId: SAMPLE_UUID,
        message: 'A'.repeat(MAX_REQUEST_MESSAGE_LENGTH),
      }).success,
    ).toBe(true);
  });

  it('rejects messages over 500 chars and malformed UUIDs', () => {
    expect(
      createRequestSchema.safeParse({
        itemId: SAMPLE_UUID,
        message: 'A'.repeat(MAX_REQUEST_MESSAGE_LENGTH + 1),
      }).success,
    ).toBe(false);
    expect(createRequestSchema.safeParse({ itemId: 'not-a-uuid', message: 'hi' }).success).toBe(
      false,
    );
  });
});

describe('resolveItemActionState', () => {
  it('prioritizes owner view and terminal handed_over state', () => {
    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: true,
        itemStatus: 'available',
        userRequestStatus: null,
      }),
    ).toBe('owner');

    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: false,
        itemStatus: 'handed_over',
        userRequestStatus: 'completed',
      }),
    ).toBe('handed_over');
  });

  it('returns exact CTA modes for guests, requesters, and reserved items', () => {
    expect(
      resolveItemActionState({
        isSignedIn: false,
        isOwner: false,
        itemStatus: 'available',
        userRequestStatus: null,
      }),
    ).toBe('guest');

    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: false,
        itemStatus: 'available',
        userRequestStatus: null,
      }),
    ).toBe('can_request');

    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: false,
        itemStatus: 'available',
        userRequestStatus: 'pending',
      }),
    ).toBe('requested');

    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: false,
        itemStatus: 'reserved',
        userRequestStatus: 'approved',
      }),
    ).toBe('approved');

    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: false,
        itemStatus: 'reserved',
        userRequestStatus: null,
      }),
    ).toBe('reserved');

    expect(
      resolveItemActionState({
        isSignedIn: true,
        isOwner: false,
        itemStatus: 'available',
        userRequestStatus: 'declined',
      }),
    ).toBe('declined');
  });
});

describe('formatRelativeDate', () => {
  const now = new Date('2026-12-19T12:00:00Z');

  it('formats timestamps into readable campus strings', () => {
    expect(formatRelativeDate('2026-12-19T11:59:45Z', now)).toBe('Just now');
    expect(formatRelativeDate('2026-12-19T11:45:00Z', now)).toBe('15 min ago');
    expect(formatRelativeDate('2026-12-19T11:00:00Z', now)).toBe('1 hr ago');
    expect(formatRelativeDate('2026-12-19T08:00:00Z', now)).toBe('4 hrs ago');
    expect(formatRelativeDate('2026-12-18T12:00:00Z', now)).toBe('Yesterday');
    expect(formatRelativeDate('2026-12-16T12:00:00Z', now)).toBe('3 days ago');
  });
});
