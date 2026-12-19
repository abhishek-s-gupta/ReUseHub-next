'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  cancelRequestSchema,
  createRequestSchema,
  toggleSavedItemSchema,
  type CancelRequestInput,
  type CreateRequestInput,
  type ToggleSavedItemInput,
} from '@/lib/validators/requests';

export type RequestActionErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION'
  | 'UNCONFIGURED'
  | 'SERVER_ERROR';

export interface RequestActionResult {
  ok: boolean;
  code?: RequestActionErrorCode;
  error?: string;
  requestId?: string;
  saved?: boolean;
}

export async function createRequestAction(input: CreateRequestInput): Promise<RequestActionResult> {
  const parsed = createRequestSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      code: 'VALIDATION',
      error: flat.message?.[0] ?? flat.itemId?.[0] ?? 'Please check your request message.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Supabase is not configured yet. Connect .env.local to send requests.',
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
      error: 'Please sign in to request this item.',
    };
  }

  const { itemId, message } = parsed.data;

  const { data: item, error: itemError } = await supabase
    .from('items')
    .select('id, owner_id, status')
    .eq('id', itemId)
    .maybeSingle();

  if (itemError || !item) {
    return { ok: false, code: 'NOT_FOUND', error: 'This item could not be found.' };
  }

  if (item.owner_id === user.id) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You cannot request your own listing.',
    };
  }

  if (item.status !== 'available') {
    return {
      ok: false,
      code: 'CONFLICT',
      error: 'This item is no longer available to request.',
    };
  }

  const { data: existingReq } = await supabase
    .from('requests')
    .select('id, status')
    .eq('item_id', itemId)
    .eq('requester_id', user.id)
    .maybeSingle();

  if (existingReq) {
    return {
      ok: false,
      code: 'CONFLICT',
      error: 'You have already sent a request for this item.',
    };
  }

  // Note: DB trigger trg_notify_owner_on_request atomically creates the owner's notification.
  const { data: inserted, error: insertError } = await supabase
    .from('requests')
    .insert({
      item_id: itemId,
      requester_id: user.id,
      message: message && message.length > 0 ? message : null,
      status: 'pending',
    })
    .select('id')
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      return {
        ok: false,
        code: 'CONFLICT',
        error: 'You have already sent a request for this item.',
      };
    }
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Could not send your request right now. Please try again.',
    };
  }

  revalidatePath(`/items/${itemId}`);
  revalidatePath('/dashboard');
  revalidatePath('/notifications');

  return { ok: true, requestId: inserted.id };
}

export async function cancelRequestAction(input: CancelRequestInput): Promise<RequestActionResult> {
  const parsed = cancelRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid request identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNCONFIGURED', error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };
  }

  const { data: existing, error: fetchError } = await supabase
    .from('requests')
    .select('id, requester_id, status')
    .eq('id', parsed.data.requestId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, code: 'NOT_FOUND', error: 'Request not found.' };
  }

  if (existing.requester_id !== user.id) {
    return { ok: false, code: 'FORBIDDEN', error: 'You can only cancel your own request.' };
  }

  if (existing.status !== 'pending' && existing.status !== 'approved') {
    return { ok: false, code: 'CONFLICT', error: 'This request can no longer be cancelled.' };
  }

  const { error: updateError } = await supabase
    .from('requests')
    .update({ status: 'cancelled' })
    .eq('id', parsed.data.requestId);

  if (updateError) {
    return { ok: false, code: 'SERVER_ERROR', error: 'Could not cancel your request right now.' };
  }

  revalidatePath(`/items/${parsed.data.itemId}`);
  revalidatePath('/dashboard');

  return { ok: true, requestId: parsed.data.requestId };
}

export async function toggleSavedItemAction(
  input: ToggleSavedItemInput,
): Promise<RequestActionResult> {
  const parsed = toggleSavedItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid item identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Connect Supabase in .env.local to save items.',
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to save items.' };
  }

  const { itemId } = parsed.data;

  const { data: existing } = await supabase
    .from('saved_items')
    .select('item_id')
    .eq('user_id', user.id)
    .eq('item_id', itemId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('saved_items')
      .delete()
      .eq('user_id', user.id)
      .eq('item_id', itemId);

    if (error) {
      return { ok: false, code: 'SERVER_ERROR', error: 'Could not remove saved item.' };
    }

    revalidatePath(`/items/${itemId}`);
    revalidatePath('/dashboard');
    return { ok: true, saved: false };
  }

  const { error } = await supabase.from('saved_items').insert({
    user_id: user.id,
    item_id: itemId,
  });

  if (error) {
    return { ok: false, code: 'SERVER_ERROR', error: 'Could not save this item.' };
  }

  revalidatePath(`/items/${itemId}`);
  revalidatePath('/dashboard');
  return { ok: true, saved: true };
}
