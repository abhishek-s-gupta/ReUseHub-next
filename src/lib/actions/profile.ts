'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isValidAvatarPath } from '@/lib/utils/notifications';
import { checkRateLimit } from '@/lib/utils/rate-limit';

const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name must be 100 characters or fewer.'),
  departmentId: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val.trim().length === 0) return true;
      const n = Number(val);
      return Number.isInteger(n) && n > 0;
    }, 'Select a valid department.'),
  avatarPath: z.string().nullable().optional(),
  previousAvatarPath: z.string().nullable().optional(),
});

export interface ProfileActionResult {
  ok: boolean;
  error?: string;
  avatarUrl?: string | null;
  fieldErrors?: {
    fullName?: string;
    departmentId?: string;
    avatarPath?: string;
  };
}

export async function updateProfileAction(input: {
  fullName: string;
  departmentId?: string;
  avatarPath?: string | null;
  previousAvatarPath?: string | null;
}): Promise<ProfileActionResult> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error: 'Please check your profile details.',
      fieldErrors: {
        fullName: flat.fullName?.[0],
        departmentId: flat.departmentId?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'Please sign in first.' };
  }

  const rate = checkRateLimit(`update-profile:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return { ok: false, error: 'Too many profile updates. Please wait a minute and try again.' };
  }

  const { fullName, departmentId, avatarPath, previousAvatarPath } = parsed.data;

  // Validate avatarPath ownership strictly if provided
  if (avatarPath && !isValidAvatarPath(avatarPath, user.id)) {
    return {
      ok: false,
      error: 'Invalid avatar path.',
      fieldErrors: { avatarPath: 'Please upload a valid JPEG, PNG, or WebP avatar.' },
    };
  }

  const parsedDepartmentId =
    departmentId && departmentId.trim().length > 0 ? Number(departmentId) : null;

  const updatePayload: {
    full_name: string;
    department_id: number | null;
    avatar_path?: string | null;
  } = {
    full_name: fullName,
    department_id: parsedDepartmentId,
  };

  if (avatarPath !== undefined) {
    updatePayload.avatar_path = avatarPath;
  }

  const { error } = await supabase.from('profiles').update(updatePayload).eq('id', user.id);

  if (error) {
    return { ok: false, error: 'Could not save your profile changes.' };
  }

  // Clean up old avatar file when replaced or cleared
  if (
    previousAvatarPath &&
    previousAvatarPath !== avatarPath &&
    isValidAvatarPath(previousAvatarPath, user.id)
  ) {
    try {
      await supabase.storage.from('avatars').remove([previousAvatarPath]);
    } catch {
      // Best-effort cleanup
    }
  }

  const avatarUrl =
    avatarPath && avatarPath.length > 0
      ? supabase.storage.from('avatars').getPublicUrl(avatarPath).data.publicUrl
      : avatarPath === null
        ? null
        : undefined;

  revalidatePath('/', 'layout');
  revalidatePath('/dashboard');
  revalidatePath('/profile');

  return { ok: true, avatarUrl };
}
