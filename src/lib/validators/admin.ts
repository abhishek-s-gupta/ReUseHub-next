import { z } from 'zod';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_REPORT_REASON_LENGTH = 500;
export const MIN_REPORT_REASON_LENGTH = 10;
export const MAX_ADMIN_REASON_LENGTH = 300;

export const reportListingSchema = z.object({
  itemId: z.string().regex(UUID_REGEX, 'Invalid listing identifier.'),
  reason: z
    .string()
    .trim()
    .min(
      MIN_REPORT_REASON_LENGTH,
      `Please provide at least ${MIN_REPORT_REASON_LENGTH} characters explaining the issue.`,
    )
    .max(
      MAX_REPORT_REASON_LENGTH,
      `Reason must be ${MAX_REPORT_REASON_LENGTH} characters or fewer.`,
    ),
});

export const adminItemModerationSchema = z.object({
  itemId: z.string().regex(UUID_REGEX, 'Invalid listing identifier.'),
  reason: z
    .string()
    .trim()
    .max(MAX_ADMIN_REASON_LENGTH, `Reason must be ${MAX_ADMIN_REASON_LENGTH} characters or fewer.`)
    .optional(),
});

export const adminUserSuspendSchema = z.object({
  userId: z.string().regex(UUID_REGEX, 'Invalid user identifier.'),
  suspend: z.boolean(),
  reason: z
    .string()
    .trim()
    .max(MAX_ADMIN_REASON_LENGTH, `Reason must be ${MAX_ADMIN_REASON_LENGTH} characters or fewer.`)
    .optional(),
});

export const adminResolveReportSchema = z.object({
  reportId: z.string().regex(UUID_REGEX, 'Invalid report identifier.'),
  resolution: z.enum(['resolved', 'dismissed']),
  note: z
    .string()
    .trim()
    .max(MAX_REPORT_REASON_LENGTH, `Note must be ${MAX_REPORT_REASON_LENGTH} characters or fewer.`)
    .optional(),
  archiveItem: z.boolean().optional().default(false),
});

export type ReportListingInput = z.infer<typeof reportListingSchema>;
export type AdminItemModerationInput = z.infer<typeof adminItemModerationSchema>;
export type AdminUserSuspendInput = z.infer<typeof adminUserSuspendSchema>;
export type AdminResolveReportInput = z.infer<typeof adminResolveReportSchema>;

export interface AuditActionMeta {
  label: string;
  tone: 'persimmon' | 'butter' | 'available' | 'sand';
}

export function formatAuditAction(action: string): AuditActionMeta {
  switch (action) {
    case 'archive_item':
      return { label: 'Listing archived', tone: 'butter' };
    case 'remove_item':
      return { label: 'Listing removed', tone: 'persimmon' };
    case 'suspend_user':
      return { label: 'User suspended', tone: 'persimmon' };
    case 'unsuspend_user':
      return { label: 'User restored', tone: 'available' };
    case 'resolve_report':
      return { label: 'Report resolved', tone: 'available' };
    case 'dismiss_report':
      return { label: 'Report dismissed', tone: 'sand' };
    default:
      return { label: action.replace(/_/g, ' '), tone: 'sand' };
  }
}

export function sanitizeAdminSearch(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[,%()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}
