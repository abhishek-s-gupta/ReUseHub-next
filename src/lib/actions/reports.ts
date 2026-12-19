'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import { reportListingSchema } from '@/lib/validators/admin';

export interface ReportActionResult {
  ok: boolean;
  code?: 'UNAUTHORIZED' | 'UNCONFIGURED' | 'VALIDATION' | 'DUPLICATE' | 'FORBIDDEN' | 'ERROR';
  error?: string;
}

export async function reportListingAction(input: {
  itemId: string;
  reason: string;
}): Promise<ReportActionResult> {
  const parsed = reportListingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      error: parsed.error.issues[0]?.message ?? 'Please enter a clear reason (10–500 characters).',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Connect Supabase (.env.local) before submitting reports.',
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Please sign in to report a listing.',
    };
  }

  const rate = checkRateLimit(`report-listing:${user.id}`, 5, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'ERROR',
      error: 'Too many reports submitted recently. Please wait a minute and try again.',
    };
  }

  const { data: item } = await supabase
    .from('items')
    .select('id, owner_id, status')
    .eq('id', parsed.data.itemId)
    .maybeSingle();

  if (!item || item.status === 'archived') {
    return { ok: false, code: 'ERROR', error: 'This listing is no longer available to report.' };
  }

  if (item.owner_id === user.id) {
    return { ok: false, code: 'FORBIDDEN', error: 'You cannot report your own listing.' };
  }

  const { error } = await supabase.from('reports').insert({
    item_id: parsed.data.itemId,
    reporter_id: user.id,
    reason: parsed.data.reason,
  });

  if (error) {
    if (error.code === '23505') {
      return {
        ok: false,
        code: 'DUPLICATE',
        error: 'You already have an open report for this listing. An admin will review it soon.',
      };
    }
    return {
      ok: false,
      code: 'ERROR',
      error: error.message.includes('suspended')
        ? 'Your account is suspended and cannot submit reports.'
        : 'Could not submit your report right now.',
    };
  }

  revalidatePath('/admin');
  revalidatePath('/admin/reports');
  return { ok: true };
}
