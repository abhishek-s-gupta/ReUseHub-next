import { z } from 'zod';
import type { ItemStatus, RequestStatus } from '@/lib/supabase/database.types';

export const MAX_REQUEST_MESSAGE_LENGTH = 500;

const uuidSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
    message: 'Invalid identifier.',
  });

export const createRequestSchema = z.object({
  itemId: uuidSchema,
  message: z
    .string()
    .trim()
    .max(
      MAX_REQUEST_MESSAGE_LENGTH,
      `Message must be ${MAX_REQUEST_MESSAGE_LENGTH} characters or fewer.`,
    )
    .optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const cancelRequestSchema = z.object({
  requestId: uuidSchema,
  itemId: uuidSchema,
});

export type CancelRequestInput = z.infer<typeof cancelRequestSchema>;

export const toggleSavedItemSchema = z.object({
  itemId: uuidSchema,
});

export type ToggleSavedItemInput = z.infer<typeof toggleSavedItemSchema>;

export type ItemActionState =
  | 'guest'
  | 'owner'
  | 'can_request'
  | 'requested'
  | 'approved'
  | 'reserved'
  | 'handed_over'
  | 'declined'
  | 'cancelled';

export interface ResolveActionStateInput {
  isSignedIn: boolean;
  isOwner: boolean;
  itemStatus: ItemStatus;
  userRequestStatus: RequestStatus | null;
}

/**
 * Pure state resolver for /items/[id] CTA buttons.
 */
export function resolveItemActionState({
  isSignedIn,
  isOwner,
  itemStatus,
  userRequestStatus,
}: ResolveActionStateInput): ItemActionState {
  if (isOwner) return 'owner';

  if (itemStatus === 'handed_over') return 'handed_over';

  if (!isSignedIn) {
    return itemStatus === 'reserved' ? 'reserved' : 'guest';
  }

  if (userRequestStatus === 'approved') return 'approved';
  if (userRequestStatus === 'pending') return 'requested';
  if (itemStatus === 'reserved') return 'reserved';
  if (userRequestStatus === 'declined') return 'declined';
  if (userRequestStatus === 'cancelled') return 'cancelled';

  return 'can_request';
}

export function formatRelativeDate(isoDate: string, now: Date = new Date()): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hr ago' : `${hours} hrs ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function deriveDisplayInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
  }
  if (parts[0]) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'CM';
}
