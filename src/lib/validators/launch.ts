import { z } from 'zod';

export const feedbackSchema = z.object({
  message: z
    .string()
    .trim()
    .min(5, 'Please write at least 5 characters.')
    .max(500, 'Feedback must be 500 characters or fewer.'),
  contactEmail: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || val.length === 0 || z.string().email().safeParse(val).success,
      'Enter a valid email or leave blank.',
    ),
  pagePath: z.string().trim().max(200).optional(),
});

export const siteNoticeSchema = z.object({
  message: z.string().trim().max(240, 'Banner message must be 240 characters or fewer.'),
  tone: z.enum(['butter', 'persimmon', 'pine']),
  isActive: z.boolean(),
});

export const deleteAccountConfirmSchema = z.object({
  confirmation: z.literal('DELETE', {
    errorMap: () => ({ message: 'Type DELETE in uppercase to confirm account removal.' }),
  }),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type SiteNoticeInput = z.infer<typeof siteNoticeSchema>;
