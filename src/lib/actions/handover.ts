'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { parseRpcErrorMessage, requestRpcSchema } from '@/lib/validators/handover';

export interface HandoverActionResult {
  ok: boolean;
  code?:
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'VALIDATION'
    | 'UNCONFIGURED'
    | 'SERVER_ERROR';
  error?: string;
  completed?: boolean;
  ownerConfirmed?: boolean;
  requesterConfirmed?: boolean;
  declinedCount?: number;
  itemReopened?: boolean;
}

function revalidateWorkflowPaths(itemId?: string) {
  revalidatePath('/');
  revalidatePath('/browse');
  revalidatePath('/dashboard');
  revalidatePath('/impact');
  revalidatePath('/notifications');
  if (itemId) {
    revalidatePath(`/items/${itemId}`);
  }
}

export async function approveRequestAction(requestId: string): Promise<HandoverActionResult> {
  const parsed = requestRpcSchema.safeParse({ requestId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid request identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNCONFIGURED', error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to approve requests.' };
  }

  const { data, error } = await supabase.rpc('approve_request', {
    p_request_id: parsed.data.requestId,
  });

  if (error) {
    const mapped = parseRpcErrorMessage(error.message);
    return { ok: false, code: mapped.code, error: mapped.message };
  }

  const result = data as { item_id?: string; declined_count?: number } | null;
  revalidateWorkflowPaths(result?.item_id);

  return {
    ok: true,
    declinedCount: result?.declined_count ?? 0,
  };
}

export async function declineRequestAction(requestId: string): Promise<HandoverActionResult> {
  const parsed = requestRpcSchema.safeParse({ requestId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid request identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNCONFIGURED', error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to decline requests.' };
  }

  const { data, error } = await supabase.rpc('decline_request', {
    p_request_id: parsed.data.requestId,
  });

  if (error) {
    const mapped = parseRpcErrorMessage(error.message);
    return { ok: false, code: mapped.code, error: mapped.message };
  }

  const result = data as { item_id?: string; item_reopened?: boolean } | null;
  revalidateWorkflowPaths(result?.item_id);

  return {
    ok: true,
    itemReopened: Boolean(result?.item_reopened),
  };
}

export async function confirmHandoverAction(requestId: string): Promise<HandoverActionResult> {
  const parsed = requestRpcSchema.safeParse({ requestId });
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', error: 'Invalid request identifier.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNCONFIGURED', error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to confirm handovers.' };
  }

  const { data, error } = await supabase.rpc('confirm_handover', {
    p_request_id: parsed.data.requestId,
  });

  if (error) {
    const mapped = parseRpcErrorMessage(error.message);
    return { ok: false, code: mapped.code, error: mapped.message };
  }

  const result = data as {
    item_id?: string;
    completed?: boolean;
    owner_confirmed?: boolean;
    requester_confirmed?: boolean;
  } | null;

  revalidateWorkflowPaths(result?.item_id);

  return {
    ok: true,
    completed: Boolean(result?.completed),
    ownerConfirmed: Boolean(result?.owner_confirmed),
    requesterConfirmed: Boolean(result?.requester_confirmed),
  };
}
