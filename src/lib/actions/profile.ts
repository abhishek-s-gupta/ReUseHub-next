'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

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
});

export interface ProfileActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: {
    fullName?: string;
    departmentId?: string;
  };
}

export async function updateProfileAction(input: {
  fullName: string;
  departmentId?: string;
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

  const departmentId =
    parsed.data.departmentId && parsed.data.departmentId.trim().length > 0
      ? Number(parsed.data.departmentId)
      : null;

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      department_id: departmentId,
    })
    .eq('id', user.id);

  if (error) {
    return { ok: false, error: 'Could not save your profile changes.' };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/dashboard');
  return { ok: true };
}
