'use server';

import { revalidatePath } from 'next/cache';
import { siteConfig } from '@/config/site';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAllowedEmailDomain } from '@/lib/supabase/env';
import {
  createSignUpSchema,
  mapAuthErrorMessage,
  sanitizeRedirectPath,
  signInSchema,
  type AuthActionResult,
  type SignInInput,
  type SignUpFormValues,
} from '@/lib/validators/auth';

export interface CurrentUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: 'member' | 'admin';
  initials: string;
  avatarUrl: string | null;
}

export interface DepartmentOption {
  value: string;
  label: string;
}

function deriveInitials(fullName: string, email: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0]) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export async function getCurrentUserSummary(): Promise<CurrentUserSummary | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, role, avatar_path')
      .eq('id', user.id)
      .maybeSingle();

    const email = user.email ?? '';
    const metaName =
      typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
    const fullName = profile?.full_name ?? (metaName || email.split('@')[0] || 'Campus member');
    const role: 'member' | 'admin' = profile?.role === 'admin' ? 'admin' : 'member';
    const avatarUrl = profile?.avatar_path
      ? supabase.storage.from('avatars').getPublicUrl(profile.avatar_path).data.publicUrl
      : null;

    return {
      id: user.id,
      email,
      fullName,
      role,
      initials: deriveInitials(fullName, email),
      avatarUrl,
    };
  } catch {
    return null;
  }
}

export async function getDepartmentsForSignUp(): Promise<{
  options: DepartmentOption[];
  configured: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { options: [], configured: false };
  }

  try {
    const { data, error } = await supabase
      .from('departments')
      .select('id, name')
      .order('name', { ascending: true });

    if (error || !data) {
      return { options: [], configured: true };
    }

    return {
      options: data.map((dept) => ({ value: String(dept.id), label: dept.name })),
      configured: true,
    };
  } catch {
    return { options: [], configured: true };
  }
}

export async function signInAction(input: SignInInput): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error: 'Please check the highlighted fields and try again.',
      fieldErrors: {
        email: flat.email?.[0],
        password: flat.password?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        'Supabase is not configured yet. Copy .env.example to .env.local and add your project URL and anon key.',
    };
  }

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      return {
        ok: false,
        error: mapAuthErrorMessage(error.message),
      };
    }

    revalidatePath('/', 'layout');
    return {
      ok: true,
      redirectTo: sanitizeRedirectPath(parsed.data.next, '/dashboard'),
    };
  } catch (err) {
    const raw = err instanceof Error ? err.message : '';
    return {
      ok: false,
      error: mapAuthErrorMessage(raw || 'network'),
    };
  }
}

export async function signUpAction(input: SignUpFormValues): Promise<AuthActionResult> {
  const allowedDomain = getAllowedEmailDomain();
  const schema = createSignUpSchema(allowedDomain);
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error: 'Please check the highlighted fields and try again.',
      fieldErrors: {
        fullName: flat.fullName?.[0],
        departmentId: flat.departmentId?.[0],
        email: flat.email?.[0],
        password: flat.password?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        'Supabase is not configured yet. Copy .env.example to .env.local and add your project URL and anon key.',
    };
  }

  const siteUrl = siteConfig.url;
  const nextPath = sanitizeRedirectPath(parsed.data.next, '/dashboard');

  const parsedDepartmentId =
    parsed.data.departmentId && parsed.data.departmentId.trim().length > 0
      ? Number(parsed.data.departmentId)
      : null;

  try {
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${siteUrl}/sign-in?next=${encodeURIComponent(nextPath)}`,
        data: {
          full_name: parsed.data.fullName,
          department_id: parsedDepartmentId ? String(parsedDepartmentId) : undefined,
        },
      },
    });

    if (error) {
      return {
        ok: false,
        error: mapAuthErrorMessage(error.message),
      };
    }

    // Supabase returns an empty identities array when email already exists with confirmation enabled
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        ok: false,
        error: 'An account with this college email already exists. Try signing in instead.',
      };
    }

    revalidatePath('/', 'layout');

    if (data.session) {
      return {
        ok: true,
        redirectTo: nextPath,
        message: `Welcome to ${siteConfig.name}! Your campus account is ready.`,
      };
    }

    return {
      ok: true,
      message: `Account created! Check ${parsed.data.email} to confirm your address before signing in.`,
    };
  } catch (err) {
    const raw = err instanceof Error ? err.message : '';
    return {
      ok: false,
      error: mapAuthErrorMessage(raw || 'network'),
    };
  }
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath('/', 'layout');
  redirect('/');
}
