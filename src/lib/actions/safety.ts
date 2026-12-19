'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { blockUserSchema, handoverFeedbackSchema, reportUserSchema } from '@/lib/validators/safety';

export interface SafetyActionResult {
  ok: boolean;
  error?: string;
}

export interface FeedbackSummary {
  totalRatings: number;
  asDescribedPercent: number | null;
}

export async function blockUserAction(blockedUserId: string): Promise<SafetyActionResult> {
  const parsed = blockUserSchema.safeParse({ blockedUserId });
  if (!parsed.success) return { ok: false, error: 'Invalid user identifier.' };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in first.' };
  if (user.id === parsed.data.blockedUserId) {
    return { ok: false, error: 'You cannot block yourself.' };
  }

  const { error } = await supabase.from('user_blocks').insert({
    blocker_id: user.id,
    blocked_id: parsed.data.blockedUserId,
  });

  if (error && error.code !== '23505') {
    return { ok: false, error: 'Could not block user right now.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/browse');
  return { ok: true };
}

export async function unblockUserAction(blockedUserId: string): Promise<SafetyActionResult> {
  const parsed = blockUserSchema.safeParse({ blockedUserId });
  if (!parsed.success) return { ok: false, error: 'Invalid user identifier.' };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in first.' };

  const { error } = await supabase
    .from('user_blocks')
    .delete()
    .eq('blocker_id', user.id)
    .eq('blocked_id', parsed.data.blockedUserId);

  if (error) {
    return { ok: false, error: 'Could not unblock user right now.' };
  }

  revalidatePath('/dashboard');
  return { ok: true };
}

export async function reportUserAction(input: {
  targetUserId: string;
  reason: string;
}): Promise<SafetyActionResult> {
  const parsed = reportUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid report.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in to report a user.' };
  if (user.id === parsed.data.targetUserId) {
    return { ok: false, error: 'You cannot report yourself.' };
  }

  const { data: allowed } = await supabase.rpc('check_db_rate_limit', {
    p_action: 'report',
    p_limit: 5,
    p_window_seconds: 3600,
  });
  if (allowed === false) {
    return {
      ok: false,
      error: 'You have submitted several reports this hour. Please wait before sending another.',
    };
  }

  const { error } = await supabase.from('reports').insert({
    target_user_id: parsed.data.targetUserId,
    reporter_id: user.id,
    reason: parsed.data.reason,
  });

  if (error) {
    return { ok: false, error: 'Could not submit user report right now.' };
  }

  revalidatePath('/admin/reports');
  return { ok: true };
}

export async function submitHandoverFeedbackAction(input: {
  handoverId: string;
  targetUserId: string;
  rating: 'yes' | 'mostly' | 'no';
  comment?: string;
}): Promise<SafetyActionResult> {
  const parsed = handoverFeedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid feedback.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in first.' };

  const { error } = await supabase.from('handover_feedback').insert({
    handover_id: parsed.data.handoverId,
    author_id: user.id,
    target_user_id: parsed.data.targetUserId,
    rating: parsed.data.rating,
    comment: parsed.data.comment && parsed.data.comment.length > 0 ? parsed.data.comment : null,
  });

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'You already submitted feedback for this handover.' };
    }
    return { ok: false, error: 'Could not submit feedback right now.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/profile');
  return { ok: true };
}
