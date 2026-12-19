import { z } from 'zod';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_FEEDBACK_COMMENT_LENGTH = 200;

const PRIVATE_ADDRESS_PATTERN =
  /\b(hostel\s+room|room\s*(no\.?|#)?\s*\d+|flat\s*(no\.?|#)?\s*\d+|apartment|apt\.?\s*\d+|home\s+address|my\s+home|house\s*(no\.?|#)?\s*\d+|door\s*(no\.?|#)?\s*\d+|bhk)/i;

/**
 * Checks whether pickup free-text appears to contain a private home or hostel-room address.
 */
export function hasPrivateAddressRisk(text: string): boolean {
  if (!text || text.trim().length === 0) return false;
  return PRIVATE_ADDRESS_PATTERN.test(text);
}

export const blockUserSchema = z.object({
  blockedUserId: z.string().regex(UUID_REGEX, 'Invalid user identifier.'),
});

export const reportUserSchema = z.object({
  targetUserId: z.string().regex(UUID_REGEX, 'Invalid user identifier.'),
  reason: z
    .string()
    .trim()
    .min(10, 'Please explain the issue in at least 10 characters.')
    .max(500, 'Reason must be 500 characters or fewer.'),
});

export const handoverFeedbackSchema = z.object({
  handoverId: z.string().regex(UUID_REGEX, 'Invalid handover identifier.'),
  targetUserId: z.string().regex(UUID_REGEX, 'Invalid user identifier.'),
  rating: z.enum(['yes', 'mostly', 'no']),
  comment: z
    .string()
    .trim()
    .max(
      MAX_FEEDBACK_COMMENT_LENGTH,
      `Comment must be ${MAX_FEEDBACK_COMMENT_LENGTH} characters or fewer.`,
    )
    .optional(),
});

export type HandoverFeedbackInput = z.infer<typeof handoverFeedbackSchema>;
export type ReportUserInput = z.infer<typeof reportUserSchema>;
