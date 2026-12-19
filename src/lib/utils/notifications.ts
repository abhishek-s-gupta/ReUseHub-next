import type { Json } from '@/lib/supabase/database.types';

export type NotificationKind =
  | 'request_received'
  | 'request_approved'
  | 'request_declined'
  | 'request_cancelled'
  | 'handover_confirmation_needed'
  | 'handover_completed'
  | 'match'
  | 'other';

export interface NotificationPresentation {
  type: NotificationKind;
  title: string;
  body: string;
  href: string;
  accent: 'persimmon' | 'available' | 'butter' | 'sand';
}

function readString(payload: Record<string, Json | undefined>, key: string): string | null {
  const val = payload[key];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

/**
 * Safely maps raw notification type + JSON payload into crisp copy, accent, and deep link.
 */
export function formatNotification(type: string, rawPayload: Json): NotificationPresentation {
  const payload =
    rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload) ? rawPayload : {};

  const itemId = readString(payload, 'item_id');
  const itemTitle = readString(payload, 'item_title') ?? 'an item';
  const requesterName = readString(payload, 'requester_name') ?? 'A campus member';
  const pickupSpot = readString(payload, 'pickup_spot');
  const reason = readString(payload, 'reason');
  const href = itemId ? `/items/${encodeURIComponent(itemId)}` : '/dashboard';

  switch (type) {
    case 'request_received':
      return {
        type: 'request_received',
        title: 'New request received',
        body: `${requesterName} requested "${itemTitle}".`,
        href,
        accent: 'persimmon',
      };
    case 'request_approved':
      return {
        type: 'request_approved',
        title: 'Request approved',
        body: pickupSpot
          ? `Your request for "${itemTitle}" was approved. Pickup: ${pickupSpot}.`
          : `Your request for "${itemTitle}" was approved.`,
        href,
        accent: 'available',
      };
    case 'request_declined':
      return {
        type: 'request_declined',
        title: 'Request declined',
        body: reason
          ? `"${itemTitle}" — ${reason}`
          : `Your request for "${itemTitle}" was declined.`,
        href,
        accent: 'sand',
      };
    case 'request_cancelled':
      return {
        type: 'request_cancelled',
        title: 'Request cancelled',
        body: `${requesterName} cancelled their request for "${itemTitle}".`,
        href,
        accent: 'sand',
      };
    case 'handover_confirmation_needed':
      return {
        type: 'handover_confirmation_needed',
        title: 'Handover confirmation needed',
        body: `The other party confirmed pickup for "${itemTitle}". Please confirm yours.`,
        href,
        accent: 'butter',
      };
    case 'handover_completed':
      return {
        type: 'handover_completed',
        title: 'Handover completed!',
        body: `"${itemTitle}" has been handed over and recorded in the reuse log.`,
        href,
        accent: 'available',
      };
    case 'match': {
      const wantedTitle = readString(payload, 'wanted_title') ?? 'your wanted post';
      return {
        type: 'match',
        title: 'Match found on campus!',
        body: `"${itemTitle}" may match "${wantedTitle}".`,
        href,
        accent: 'butter',
      };
    }
    case 'wanted_offer_accepted': {
      const wantedId = readString(payload, 'wanted_id');
      const title = readString(payload, 'title') ?? 'a wanted post';
      return {
        type: 'request_approved',
        title: 'Offer accepted!',
        body: `Your offer for "${title}" was accepted.`,
        href: itemId ? href : wantedId ? `/wanted/${encodeURIComponent(wantedId)}` : '/wanted',
        accent: 'available',
      };
    }
    case 'wanted_offer_declined': {
      const wantedId = readString(payload, 'wanted_id');
      const title = readString(payload, 'title') ?? 'a wanted post';
      return {
        type: 'request_declined',
        title: 'Offer declined',
        body: `Another offer was chosen for "${title}".`,
        href: wantedId ? `/wanted/${encodeURIComponent(wantedId)}` : '/wanted',
        accent: 'sand',
      };
    }
    case 'listing_moderated':
      return {
        type: 'other',
        title: 'Listing updated by admin',
        body: reason
          ? `"${itemTitle}" was moderated — ${reason}`
          : `"${itemTitle}" was moderated by a campus admin.`,
        href: itemId ? href : '/dashboard',
        accent: 'butter',
      };
    case 'account_suspended':
      return {
        type: 'other',
        title: 'Account suspended',
        body: reason
          ? `Your account was suspended: ${reason}`
          : 'Your account was suspended by a campus admin.',
        href: '/profile',
        accent: 'persimmon',
      };
    case 'account_restored':
      return {
        type: 'other',
        title: 'Account restored',
        body: 'Your account suspension has been lifted. You can list and request items again.',
        href: '/dashboard',
        accent: 'available',
      };
    default:
      return {
        type: 'other',
        title: 'Campus update',
        body: `There is a new update on "${itemTitle}".`,
        href,
        accent: 'sand',
      };
  }
}

export function isValidAvatarPath(path: string, userId: string): boolean {
  if (!path || path.includes('..') || path.includes('\\') || path.includes('://')) {
    return false;
  }
  const prefix = `${userId}/`;
  if (!path.startsWith(prefix)) return false;
  const filename = path.slice(prefix.length);
  if (!filename || filename.includes('/')) return false;
  return /\.(jpe?g|png|webp)$/i.test(filename);
}
