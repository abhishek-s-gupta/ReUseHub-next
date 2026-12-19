import { z } from 'zod';

export const AI_RATE_LIMIT_PER_HOUR = 20;
export const AI_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const AI_REQUEST_TIMEOUT_MS = 12_000;
export const MAX_AI_IMAGE_BYTES = 1_500_000; // ~1.5 MB decoded cap after ~1024px resize
export const MAX_AI_TITLE_LENGTH = 80;
export const MAX_AI_DESCRIPTION_LENGTH = 300;

export const ALLOWED_AI_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedAiImageMime = (typeof ALLOWED_AI_IMAGE_MIMES)[number];

/**
 * Strips Markdown code fences (```json ... ```) and trims surrounding text to the outer JSON object.
 */
export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

export interface ListingSuggestion {
  title: string;
  category: string;
  condition: 'like_new' | 'good' | 'fair';
  description: string;
  confidence: number;
  containsPerson: boolean;
}

export function createListingSuggestionSchema(allowedCategories: readonly string[]) {
  const lookup = new Map<string, string>();
  for (const cat of allowedCategories) {
    lookup.set(cat.trim().toLowerCase(), cat.trim());
  }

  return z.object({
    title: z
      .string()
      .trim()
      .min(3, 'Suggested title is too short.')
      .max(MAX_AI_TITLE_LENGTH, `Suggested title exceeds ${MAX_AI_TITLE_LENGTH} characters.`),
    category: z
      .string()
      .trim()
      .transform((val) => lookup.get(val.toLowerCase()) ?? '')
      .refine((val) => val.length > 0, 'Suggested category is not in the campus category list.'),
    condition: z.enum(['like_new', 'good', 'fair']),
    description: z
      .string()
      .trim()
      .min(1, 'Suggested description is empty.')
      .max(
        MAX_AI_DESCRIPTION_LENGTH,
        `Suggested description exceeds ${MAX_AI_DESCRIPTION_LENGTH} characters.`,
      ),
    confidence: z.number().finite().min(0).max(1),
    containsPerson: z.boolean().optional().default(false),
  });
}

export type ParseSuggestionResult =
  { ok: true; data: ListingSuggestion } | { ok: false; error: string };

export function parseListingSuggestionJson(
  rawText: string,
  allowedCategories: readonly string[],
): ParseSuggestionResult {
  if (!rawText || rawText.trim().length === 0) {
    return { ok: false, error: 'Model returned an empty response.' };
  }

  const cleaned = stripCodeFences(rawText);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: 'Could not parse JSON from model output.' };
  }

  const schema = createListingSuggestionSchema(allowedCategories);
  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      error: validated.error.issues[0]?.message ?? 'Suggestion failed schema validation.',
    };
  }

  return { ok: true, data: validated.data };
}

export const suggestListingInputSchema = z.object({
  imageBase64: z.string().min(10).max(2_200_000).optional(),
  mimeType: z.enum(ALLOWED_AI_IMAGE_MIMES).optional(),
  imagePath: z.string().min(1).max(300).optional(),
});

export const improveDescriptionInputSchema = z.object({
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(5, 'Add a short note first so AI can improve it.').max(2000),
  category: z.string().trim().max(80).optional(),
});

export const improvedDescriptionOutputSchema = z.object({
  description: z.string().trim().min(5).max(MAX_AI_DESCRIPTION_LENGTH),
});
