import { z } from 'zod';
import type { OfferStatus, WantedStatus } from '@/lib/supabase/database.types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_WANTED_DESCRIPTION_LENGTH = 1000;
export const MAX_WANTED_OFFER_MESSAGE_LENGTH = 500;

export const createWantedPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters.')
    .max(80, 'Title must be 80 characters or fewer.'),
  description: z
    .string()
    .trim()
    .max(
      MAX_WANTED_DESCRIPTION_LENGTH,
      `Description must be ${MAX_WANTED_DESCRIPTION_LENGTH} characters or fewer.`,
    )
    .optional(),
  categoryId: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val.trim().length === 0) return true;
      const n = Number(val);
      return Number.isInteger(n) && n > 0;
    }, 'Select a valid category.'),
  neededBy: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val.trim().length === 0) return true;
      return /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
    }, 'Enter a valid date (YYYY-MM-DD).'),
});

export const createWantedOfferSchema = z
  .object({
    wantedId: z.string().regex(UUID_REGEX, 'Invalid wanted post identifier.'),
    itemId: z
      .string()
      .optional()
      .refine((val) => !val || val.trim() === '' || UUID_REGEX.test(val.trim()), {
        message: 'Select a valid item.',
      }),
    message: z
      .string()
      .trim()
      .max(
        MAX_WANTED_OFFER_MESSAGE_LENGTH,
        `Message must be ${MAX_WANTED_OFFER_MESSAGE_LENGTH} characters or fewer.`,
      )
      .optional(),
  })
  .refine(
    (data) =>
      Boolean(data.itemId && data.itemId.trim().length > 0) ||
      Boolean(data.message && data.message.trim().length > 0),
    {
      message: 'Pick one of your available items or write a short message.',
      path: ['message'],
    },
  );

export const wantedIdSchema = z.object({
  wantedId: z.string().regex(UUID_REGEX, 'Invalid wanted post identifier.'),
});

export const offerIdSchema = z.object({
  offerId: z.string().regex(UUID_REGEX, 'Invalid offer identifier.'),
});

export type CreateWantedPostInput = z.infer<typeof createWantedPostSchema>;
export type CreateWantedOfferInput = z.infer<typeof createWantedOfferSchema>;

export function buildWantedPostHrefFromQuery(query: string | undefined): string {
  const trimmed = (query ?? '').trim().slice(0, 80);
  if (!trimmed) return '/wanted/new';
  return `/wanted/new?q=${encodeURIComponent(trimmed)}`;
}

export function formatWantedStatusBadge(status: WantedStatus): {
  label: string;
  variant: 'available' | 'butter' | 'sand';
} {
  switch (status) {
    case 'open':
      return { label: 'Open', variant: 'available' };
    case 'fulfilled':
      return { label: 'Fulfilled', variant: 'butter' };
    case 'closed':
      return { label: 'Closed', variant: 'sand' };
  }
}

export function formatOfferStatusBadge(status: OfferStatus): {
  label: string;
  variant: 'butter' | 'available' | 'sand' | 'persimmon';
} {
  switch (status) {
    case 'pending':
      return { label: 'Pending', variant: 'butter' };
    case 'accepted':
      return { label: 'Accepted', variant: 'available' };
    case 'declined':
      return { label: 'Declined', variant: 'sand' };
    case 'withdrawn':
      return { label: 'Withdrawn', variant: 'sand' };
  }
}

export function sanitizeWantedSearch(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[,%()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}
