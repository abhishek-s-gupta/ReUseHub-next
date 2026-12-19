'use server';

import {
  callAnthropicForSuggestion,
  callAnthropicToImproveDescription,
  isAnthropicConfigured,
} from '@/lib/ai/anthropic';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import {
  AI_GLOBAL_RATE_LIMIT_PER_HOUR,
  AI_RATE_LIMIT_PER_HOUR,
  AI_RATE_LIMIT_WINDOW_MS,
  ALLOWED_AI_IMAGE_MIMES,
  hasValidImageMagicBytes,
  improveDescriptionInputSchema,
  MAX_AI_IMAGE_BYTES,
  suggestListingInputSchema,
  type AllowedAiImageMime,
  type ListingSuggestion,
} from '@/lib/validators/ai-assist';

export interface SuggestListingResult {
  ok: boolean;
  code?:
    | 'UNAUTHORIZED'
    | 'UNAVAILABLE'
    | 'RATE_LIMIT'
    | 'VALIDATION'
    | 'TIMEOUT'
    | 'PARSE_ERROR'
    | 'API_ERROR';
  error?: string;
  suggestion?: ListingSuggestion;
}

export interface ImproveDescriptionResult {
  ok: boolean;
  code?:
    | 'UNAUTHORIZED'
    | 'UNAVAILABLE'
    | 'RATE_LIMIT'
    | 'VALIDATION'
    | 'TIMEOUT'
    | 'PARSE_ERROR'
    | 'API_ERROR';
  error?: string;
  description?: string;
}

function estimateBase64Bytes(b64: string): number {
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

export async function suggestListingAction(input: {
  imageBase64?: string;
  mimeType?: AllowedAiImageMime;
  imagePath?: string;
}): Promise<SuggestListingResult> {
  if (!isAnthropicConfigured()) {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      error: 'AI listing assist is not configured on this server.',
    };
  }

  const parsed = suggestListingInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid photo payload.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNAVAILABLE', error: 'Supabase is not configured.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to use AI suggestions.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_suspended')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.is_suspended) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Suspended accounts cannot use AI assist.' };
  }

  // Unified per-user budget across suggest + improve, plus global per-instance cap
  const userRate = checkRateLimit(
    `ai-budget:${user.id}`,
    AI_RATE_LIMIT_PER_HOUR,
    AI_RATE_LIMIT_WINDOW_MS,
  );
  const globalRate = checkRateLimit(
    'ai-global',
    AI_GLOBAL_RATE_LIMIT_PER_HOUR,
    AI_RATE_LIMIT_WINDOW_MS,
  );
  if (!userRate.allowed || !globalRate.allowed) {
    return {
      ok: false,
      code: 'RATE_LIMIT',
      error:
        'AI suggestion limit reached for now (20/hour per account). You can keep filling the form manually.',
    };
  }

  let imageBase64 = parsed.data.imageBase64 ?? '';
  let mimeType: AllowedAiImageMime = parsed.data.mimeType ?? 'image/jpeg';

  // Option A: Read existing uploaded photo from storage (strictly own folder only)
  if (!imageBase64 && parsed.data.imagePath) {
    const path = parsed.data.imagePath;
    if (
      !path.startsWith(`${user.id}/`) ||
      path.includes('..') ||
      path.includes('\\') ||
      path.includes('://')
    ) {
      return { ok: false, code: 'VALIDATION', error: 'Invalid storage photo path.' };
    }

    const { data: blob, error: dlError } = await supabase.storage
      .from('item-images')
      .download(path);
    if (dlError || !blob) {
      return { ok: false, code: 'VALIDATION', error: 'Could not read uploaded photo.' };
    }
    if (blob.size > MAX_AI_IMAGE_BYTES) {
      return {
        ok: false,
        code: 'VALIDATION',
        error: 'Photo is too large for AI analysis (max 1.5 MB after resize).',
      };
    }

    const detectedMime = ALLOWED_AI_IMAGE_MIMES.find((m) => m === blob.type);
    mimeType = detectedMime ?? 'image/jpeg';
    const buf = Buffer.from(await blob.arrayBuffer());
    imageBase64 = buf.toString('base64');
  }

  if (
    !imageBase64 ||
    estimateBase64Bytes(imageBase64) > MAX_AI_IMAGE_BYTES ||
    !hasValidImageMagicBytes(imageBase64, mimeType)
  ) {
    return {
      ok: false,
      code: 'VALIDATION',
      error: 'Please provide a valid JPEG, PNG, or WebP photo (max 1.5 MB).',
    };
  }

  // Load real categories from the database (never trust client-provided categories)
  const { data: categoryRows, error: catError } = await supabase
    .from('categories')
    .select('name')
    .order('name', { ascending: true });

  if (catError || !categoryRows || categoryRows.length === 0) {
    return { ok: false, code: 'API_ERROR', error: 'Could not load campus categories.' };
  }

  const categories = categoryRows.map((c) => c.name);
  const aiRes = await callAnthropicForSuggestion({
    imageBase64,
    mimeType,
    categories,
  });

  if (!aiRes.ok) {
    return { ok: false, code: aiRes.code, error: aiRes.error };
  }

  return { ok: true, suggestion: aiRes.data };
}

export async function improveDescriptionAction(input: {
  title: string;
  description: string;
  category?: string;
}): Promise<ImproveDescriptionResult> {
  if (!isAnthropicConfigured()) {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      error: 'AI writing assist is not configured on this server.',
    };
  }

  const parsed = improveDescriptionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      error: parsed.error.issues[0]?.message ?? 'Add a short note before improving.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNAVAILABLE', error: 'Supabase is not configured.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_suspended')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.is_suspended) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Suspended accounts cannot use AI assist.' };
  }

  const userRate = checkRateLimit(
    `ai-budget:${user.id}`,
    AI_RATE_LIMIT_PER_HOUR,
    AI_RATE_LIMIT_WINDOW_MS,
  );
  const globalRate = checkRateLimit(
    'ai-global',
    AI_GLOBAL_RATE_LIMIT_PER_HOUR,
    AI_RATE_LIMIT_WINDOW_MS,
  );
  if (!userRate.allowed || !globalRate.allowed) {
    return {
      ok: false,
      code: 'RATE_LIMIT',
      error: 'AI limit reached for now (20/hour per account). Please try again later.',
    };
  }

  const res = await callAnthropicToImproveDescription(parsed.data);
  if (!res.ok) {
    return { ok: false, code: res.code, error: res.error };
  }

  return { ok: true, description: res.data.description };
}
