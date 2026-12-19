'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminAccess } from '@/lib/queries/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import {
  deleteAccountConfirmSchema,
  feedbackSchema,
  siteNoticeSchema,
} from '@/lib/validators/launch';

export interface LaunchActionResult {
  ok: boolean;
  error?: string;
}

export interface SiteNoticeData {
  message: string | null;
  tone: 'butter' | 'persimmon' | 'pine';
  isActive: boolean;
}

export async function getActiveSiteNotice(): Promise<SiteNoticeData | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('site_notices')
      .select('message, tone, is_active')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data || !data.is_active || !data.message) return null;
    return {
      message: data.message,
      tone: data.tone,
      isActive: true,
    };
  } catch {
    return null;
  }
}

export async function submitFeedbackAction(input: {
  message: string;
  contactEmail?: string;
  pagePath?: string;
}): Promise<LaunchActionResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check your feedback.' };
  }

  const rate = checkRateLimit(`feedback:${parsed.data.contactEmail || 'anon'}`, 5, 3_600_000);
  if (!rate.allowed) {
    return { ok: false, error: 'Too many feedback submissions right now. Please try later.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: 'Connect Supabase (.env.local) to save feedback.' };
  }

  const { error } = await supabase.from('feedback').insert({
    message: parsed.data.message,
    contact_email:
      parsed.data.contactEmail && parsed.data.contactEmail.length > 0
        ? parsed.data.contactEmail
        : null,
    page_path: parsed.data.pagePath || null,
  });

  if (error) {
    return { ok: false, error: 'Could not save your feedback right now.' };
  }

  revalidatePath('/admin/launch');
  return { ok: true };
}

export async function updateSiteNoticeAction(input: {
  message: string;
  tone: 'butter' | 'persimmon' | 'pine';
  isActive: boolean;
}): Promise<LaunchActionResult> {
  const parsed = siteNoticeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid notice.' };
  }

  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, error: 'Admin access required.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const { error } = await supabase
    .from('site_notices')
    .update({
      message: parsed.data.message.length > 0 ? parsed.data.message : null,
      tone: parsed.data.tone,
      is_active: parsed.data.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) {
    return { ok: false, error: 'Could not update site notice.' };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/admin/launch');
  return { ok: true };
}

export async function deleteMyAccountAction(confirmation: string): Promise<LaunchActionResult> {
  const parsed = deleteAccountConfirmSchema.safeParse({ confirmation });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Confirmation mismatch.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in first.' };

  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    return { ok: false, error: error.message || 'Could not delete account.' };
  }

  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  return { ok: true };
}
