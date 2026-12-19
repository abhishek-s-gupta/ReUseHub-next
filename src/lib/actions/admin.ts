'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminAccess } from '@/lib/queries/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  adminItemModerationSchema,
  adminResolveReportSchema,
  adminUserSuspendSchema,
} from '@/lib/validators/admin';

export interface AdminActionResult {
  ok: boolean;
  error?: string;
}

function revalidateAdminViews(itemId?: string) {
  revalidatePath('/admin');
  revalidatePath('/admin/listings');
  revalidatePath('/admin/users');
  revalidatePath('/admin/reports');
  revalidatePath('/admin/audit');
  revalidatePath('/browse');
  revalidatePath('/dashboard');
  revalidatePath('/impact');
  if (itemId) {
    revalidatePath(`/items/${itemId}`);
  }
}

export async function adminArchiveItemAction(input: {
  itemId: string;
  reason?: string;
}): Promise<AdminActionResult> {
  const parsed = adminItemModerationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, error: 'Admin access required.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const { error } = await supabase.rpc('admin_archive_item', {
    p_item_id: parsed.data.itemId,
    p_reason: parsed.data.reason ?? null,
  });

  if (error) {
    return { ok: false, error: error.message || 'Could not archive listing.' };
  }

  revalidateAdminViews(parsed.data.itemId);
  return { ok: true };
}

export async function adminRemoveItemAction(input: {
  itemId: string;
  reason?: string;
}): Promise<AdminActionResult> {
  const parsed = adminItemModerationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, error: 'Admin access required.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const { data, error } = await supabase.rpc('admin_remove_item', {
    p_item_id: parsed.data.itemId,
    p_reason: parsed.data.reason ?? null,
  });

  if (error) {
    return { ok: false, error: error.message || 'Could not remove listing.' };
  }

  // Best-effort cleanup of deleted listing storage files
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const rawPaths = (data as { image_paths?: unknown }).image_paths;
    if (Array.isArray(rawPaths)) {
      const paths = rawPaths.filter((p): p is string => typeof p === 'string' && p.length > 0);
      if (paths.length > 0) {
        try {
          await supabase.storage.from('item-images').remove(paths);
        } catch {
          // Non-fatal cleanup error
        }
      }
    }
  }

  revalidateAdminViews(parsed.data.itemId);
  return { ok: true };
}

export async function adminSetUserSuspendedAction(input: {
  userId: string;
  suspend: boolean;
  reason?: string;
}): Promise<AdminActionResult> {
  const parsed = adminUserSuspendSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, error: 'Admin access required.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const { error } = await supabase.rpc('admin_set_user_suspended', {
    p_user_id: parsed.data.userId,
    p_suspend: parsed.data.suspend,
    p_reason: parsed.data.reason ?? null,
  });

  if (error) {
    return { ok: false, error: error.message || 'Could not update user status.' };
  }

  revalidateAdminViews();
  return { ok: true };
}

export async function adminResolveReportAction(input: {
  reportId: string;
  resolution: 'resolved' | 'dismissed';
  note?: string;
  archiveItem?: boolean;
}): Promise<AdminActionResult> {
  const parsed = adminResolveReportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }

  const access = await requireAdminAccess();
  if (access.state !== 'ok') {
    return { ok: false, error: 'Admin access required.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };

  const { error } = await supabase.rpc('admin_resolve_report', {
    p_report_id: parsed.data.reportId,
    p_resolution: parsed.data.resolution,
    p_note: parsed.data.note ?? null,
    p_archive_item: parsed.data.archiveItem ?? false,
  });

  if (error) {
    return { ok: false, error: error.message || 'Could not update report.' };
  }

  revalidateAdminViews();
  return { ok: true };
}
