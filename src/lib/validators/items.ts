import { z } from 'zod';
import type { ItemCondition } from '@/lib/supabase/database.types';
import type { ItemIllustrationKind } from '@/lib/data/sample-landing';

export const MAX_ITEM_PHOTOS = 4;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB per PRD.md
export const ALLOWED_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedPhotoMimeType = (typeof ALLOWED_PHOTO_MIME_TYPES)[number];

export const ITEM_CONDITION_OPTIONS: readonly {
  value: ItemCondition;
  label: string;
  description: string;
}[] = [
  { value: 'like_new', label: 'Like new', description: 'Barely used, looks fresh' },
  { value: 'good', label: 'Good', description: 'Works well, light wear' },
  { value: 'fair', label: 'Fair', description: 'Usable, visible wear' },
];

export const CONDITION_LABELS: Record<ItemCondition, string> = {
  like_new: 'Like new',
  good: 'Good',
  fair: 'Fair',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/**
 * Validates that a storage object path strictly belongs to {userId}/{itemId}/
 * with an allowed image extension and no traversal or URL schemes.
 */
export function isValidOwnedItemImagePath(path: string, userId: string, itemId: string): boolean {
  if (!path || path.includes('..') || path.includes('\\') || path.includes('://')) {
    return false;
  }
  const expectedPrefix = `${userId}/${itemId}/`;
  if (!path.startsWith(expectedPrefix)) {
    return false;
  }
  const filename = path.slice(expectedPrefix.length);
  if (!filename || filename.includes('/')) {
    return false;
  }
  return /\.(jpe?g|png|webp)$/i.test(filename);
}

export function extensionForMime(mime: AllowedPhotoMimeType): 'jpg' | 'png' | 'webp' {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
    default:
      return 'jpg';
  }
}

export function buildItemImagePath(
  userId: string,
  itemId: string,
  mime: AllowedPhotoMimeType,
  uniqueId: string,
): string {
  const ext = extensionForMime(mime);
  return `${userId}/${itemId}/${uniqueId}.${ext}`;
}

export interface PhotoValidationResult {
  accepted: File[];
  errors: string[];
}

export function isAllowedPhotoMime(mime: string): mime is AllowedPhotoMimeType {
  return (ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(mime);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Validates candidate image files against count (max 4), type (jpeg/png/webp), and size (<= 5 MB).
 */
export function validatePhotoFiles(
  incoming: readonly File[],
  existingCount: number,
): PhotoValidationResult {
  const accepted: File[] = [];
  const errors: string[] = [];
  const remainingSlots = Math.max(0, MAX_ITEM_PHOTOS - existingCount);

  if (remainingSlots === 0) {
    return {
      accepted: [],
      errors: [`You can upload up to ${MAX_ITEM_PHOTOS} photos per item. Remove one to add more.`],
    };
  }

  for (const file of incoming) {
    if (!isAllowedPhotoMime(file.type)) {
      errors.push(`"${file.name}" is not a JPEG, PNG, or WebP image.`);
      continue;
    }

    if (file.size === 0) {
      errors.push(`"${file.name}" appears to be empty.`);
      continue;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      errors.push(`"${file.name}" is ${formatBytes(file.size)}. Maximum size is 5 MB per photo.`);
      continue;
    }

    if (accepted.length >= remainingSlots) {
      errors.push(
        `Only ${MAX_ITEM_PHOTOS} photos are allowed per item. "${file.name}" was skipped.`,
      );
      continue;
    }

    accepted.push(file);
  }

  return { accepted, errors };
}

/**
 * Shared client-side form schema (string IDs for HTML <select> compatibility).
 */
export const itemFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Item name must be at least 3 characters.')
    .max(80, 'Item name must be 80 characters or fewer.'),
  categoryId: z
    .string()
    .trim()
    .min(1, 'Select a category.')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n > 0;
    }, 'Select a valid category.'),
  departmentId: z
    .string()
    .trim()
    .min(1, 'Select a department.')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n > 0;
    }, 'Select a valid department.'),
  condition: z.enum(['like_new', 'good', 'fair'], {
    errorMap: () => ({ message: 'Choose the item condition.' }),
  }),
  pickupSpot: z
    .string()
    .trim()
    .min(2, 'Enter a pickup spot on campus (e.g. Block C, Lab 2).')
    .max(120, 'Pickup spot must be 120 characters or fewer.'),
  description: z.string().trim().max(2000, 'Notes must be 2,000 characters or fewer.').optional(),
});

export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const createItemServerSchema = itemFormSchema.extend({
  itemId: z.string().regex(UUID_REGEX, 'Invalid item identifier.'),
  imagePaths: z
    .array(z.string().min(1))
    .max(MAX_ITEM_PHOTOS, `Maximum ${MAX_ITEM_PHOTOS} photos allowed.`),
});

export type CreateItemServerInput = z.infer<typeof createItemServerSchema>;

export const updateItemServerSchema = itemFormSchema.extend({
  itemId: z.string().regex(UUID_REGEX, 'Invalid item identifier.'),
  orderedImagePaths: z
    .array(z.string().min(1))
    .max(MAX_ITEM_PHOTOS, `Maximum ${MAX_ITEM_PHOTOS} photos allowed.`),
  newUploadedPaths: z.array(z.string().min(1)).max(MAX_ITEM_PHOTOS),
  removedPaths: z.array(z.string().min(1)).max(MAX_ITEM_PHOTOS),
});

export type UpdateItemServerInput = z.infer<typeof updateItemServerSchema>;

export type ItemActionErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'UNCONFIGURED'
  | 'CONFLICT'
  | 'SERVER_ERROR';

export interface ItemActionResult {
  ok: boolean;
  itemId?: string;
  error?: string;
  code?: ItemActionErrorCode;
  fieldErrors?: Partial<Record<keyof ItemFormValues | 'photos', string>>;
}

/**
 * Picks an editorial fallback illustration tile based on DB category name.
 */
export function getCategoryIllustration(categoryName: string | undefined): ItemIllustrationKind {
  const name = (categoryName ?? '').toLowerCase();
  if (name.includes('book') || name.includes('stationery')) return 'textbooks';
  if (name.includes('calc')) return 'calculator';
  if (name.includes('draw') || name.includes('workshop') || name.includes('project')) {
    return 'drawing-kit';
  }
  return 'arduino';
}
