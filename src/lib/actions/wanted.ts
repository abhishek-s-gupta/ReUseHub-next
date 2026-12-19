'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import {
  createWantedOfferSchema,
  createWantedPostSchema,
  offerIdSchema,
  wantedIdSchema,
} from '@/lib/validators/wanted';

export interface WantedActionResult {
  ok: boolean;
  code?: 'UNAUTHORIZED' | 'UNCONFIGURED' | 'VALIDATION' | 'FORBIDDEN' | 'CONFLICT' | 'ERROR';
  error?: string;
  wantedId?: string;
  offerId?: string;
  itemId?: string | null;
}

export async function createWantedPostAction(input: {
  title: string;
  description?: string;
  categoryId?: string;
  neededBy?: string;
}): Promise<WantedActionResult> {
  const parsed = createWantedPostSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      error: parsed.error.issues[0]?.message ?? 'Please check your request details.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Connect Supabase (.env.local) before posting a request.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to post a request.' };
  }

  const rate = checkRateLimit(`create-wanted:${user.id}`, 10, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'CONFLICT',
      error: 'Too many wanted posts in a short time. Please wait a minute.',
    };
  }

  const { title, description, categoryId, neededBy } = parsed.data;
  const { data, error } = await supabase
    .from('wanted_posts')
    .insert({
      author_id: user.id,
      title,
      description: description && description.length > 0 ? description : null,
      category_id: categoryId && categoryId.length > 0 ? Number(categoryId) : null,
      needed_by: neededBy && neededBy.length > 0 ? neededBy : null,
      status: 'open',
    })
    .select('id')
    .single();

  if (error || !data) {
    return {
      ok: false,
      code: 'ERROR',
      error: error?.message.includes('suspended')
        ? 'Your account is suspended and cannot post requests.'
        : 'Could not publish your wanted post right now.',
    };
  }

  revalidatePath('/wanted');
  return { ok: true, wantedId: data.id };
}

export async function closeWantedPostAction(wantedId: string): Promise<WantedActionResult> {
  const parsed = wantedIdSchema.safeParse({ wantedId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid post identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, code: 'UNCONFIGURED', error: 'Supabase not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };

  const { data, error } = await supabase
    .from('wanted_posts')
    .update({ status: 'closed' })
    .eq('id', parsed.data.wantedId)
    .eq('author_id', user.id)
    .eq('status', 'open')
    .select('id')
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: error?.message || 'Could not close this post (it may already be closed or not yours).',
    };
  }

  revalidatePath('/wanted');
  revalidatePath(`/wanted/${parsed.data.wantedId}`);
  return { ok: true };
}

export async function renewWantedPostAction(wantedId: string): Promise<WantedActionResult> {
  const parsed = wantedIdSchema.safeParse({ wantedId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid post identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, code: 'UNCONFIGURED', error: 'Supabase not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };

  const nextExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('wanted_posts')
    .update({ status: 'open', expires_at: nextExpiry })
    .eq('id', parsed.data.wantedId)
    .eq('author_id', user.id)
    .neq('status', 'fulfilled')
    .select('id')
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      code: 'CONFLICT',
      error: error?.message.includes('Fulfilled')
        ? 'Fulfilled posts cannot be reopened.'
        : 'Could not renew this post (fulfilled posts cannot be reopened).',
    };
  }

  revalidatePath('/wanted');
  revalidatePath(`/wanted/${parsed.data.wantedId}`);
  return { ok: true };
}

export async function createWantedOfferAction(input: {
  wantedId: string;
  itemId?: string;
  message?: string;
}): Promise<WantedActionResult> {
  const parsed = createWantedOfferSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      error: parsed.error.issues[0]?.message ?? 'Please pick an item or add a message.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Connect Supabase (.env.local) before submitting offers.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to offer an item.' };
  }

  const rate = checkRateLimit(`wanted-offer:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return { ok: false, code: 'CONFLICT', error: 'Too many offers right now. Please wait.' };
  }

  const { wantedId, itemId, message } = parsed.data;

  const { data: post } = await supabase
    .from('wanted_posts')
    .select('id, author_id, status, expires_at')
    .eq('id', wantedId)
    .maybeSingle();

  if (!post || post.status !== 'open' || new Date(post.expires_at).getTime() <= Date.now()) {
    return { ok: false, code: 'CONFLICT', error: 'This wanted post is no longer open.' };
  }

  if (post.author_id === user.id) {
    return { ok: false, code: 'FORBIDDEN', error: 'You cannot make an offer on your own post.' };
  }

  const normalizedItemId = itemId && itemId.trim().length > 0 ? itemId.trim() : null;
  if (normalizedItemId) {
    const { data: item } = await supabase
      .from('items')
      .select('id, owner_id, status')
      .eq('id', normalizedItemId)
      .maybeSingle();

    if (!item || item.owner_id !== user.id || item.status !== 'available') {
      return {
        ok: false,
        code: 'VALIDATION',
        error: 'Choose one of your own currently available items.',
      };
    }
  }

  const { data, error } = await supabase
    .from('wanted_offers')
    .insert({
      wanted_id: wantedId,
      responder_id: user.id,
      item_id: normalizedItemId,
      message: message && message.length > 0 ? message : null,
      status: 'pending',
    })
    .select('id')
    .single();

  if (error || !data) {
    if (error?.code === '23505') {
      return {
        ok: false,
        code: 'CONFLICT',
        error: 'You have already submitted an offer for this wanted post.',
      };
    }
    return {
      ok: false,
      code: 'ERROR',
      error: error?.message.includes('suspended')
        ? 'Your account is suspended and cannot submit offers.'
        : 'Could not submit your offer right now.',
    };
  }

  revalidatePath('/wanted');
  revalidatePath(`/wanted/${wantedId}`);
  return { ok: true, offerId: data.id };
}

export async function withdrawWantedOfferAction(
  offerId: string,
  wantedId: string,
): Promise<WantedActionResult> {
  const parsed = offerIdSchema.safeParse({ offerId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid offer identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, code: 'UNCONFIGURED', error: 'Supabase not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };

  const { data, error } = await supabase
    .from('wanted_offers')
    .update({ status: 'withdrawn' })
    .eq('id', parsed.data.offerId)
    .eq('responder_id', user.id)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      code: 'CONFLICT',
      error: error?.message || 'Only your own pending offers can be withdrawn.',
    };
  }

  revalidatePath('/wanted');
  revalidatePath(`/wanted/${wantedId}`);
  return { ok: true };
}

export async function acceptWantedOfferAction(offerId: string): Promise<WantedActionResult> {
  const parsed = offerIdSchema.safeParse({ offerId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid offer identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, code: 'UNCONFIGURED', error: 'Supabase not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };

  const { data, error } = await supabase.rpc('accept_wanted_offer', {
    p_offer_id: parsed.data.offerId,
  });

  if (error) {
    return {
      ok: false,
      code: error.message.toLowerCase().includes('forbidden') ? 'FORBIDDEN' : 'CONFLICT',
      error: error.message || 'Could not accept offer.',
    };
  }

  const payload = data as { wanted_id?: string; item_id?: string | null } | null;
  revalidatePath('/wanted');
  revalidatePath('/browse');
  revalidatePath('/dashboard');
  if (payload?.wanted_id) {
    revalidatePath(`/wanted/${payload.wanted_id}`);
  }
  if (payload?.item_id) {
    revalidatePath(`/items/${payload.item_id}`);
  }
  return { ok: true, wantedId: payload?.wanted_id, itemId: payload?.item_id ?? null };
}

export async function declineWantedOfferAction(
  offerId: string,
  wantedId: string,
): Promise<WantedActionResult> {
  const parsed = offerIdSchema.safeParse({ offerId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid offer identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, code: 'UNCONFIGURED', error: 'Supabase not configured.' };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };

  const { data, error } = await supabase
    .from('wanted_offers')
    .update({ status: 'declined' })
    .eq('id', parsed.data.offerId)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: error?.message || 'Only pending offers on your open post can be declined.',
    };
  }

  revalidatePath('/wanted');
  revalidatePath(`/wanted/${wantedId}`);
  return { ok: true };
}
