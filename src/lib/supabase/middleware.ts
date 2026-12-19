import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@/lib/supabase/database.types';
import { getPublicSupabaseEnv } from '@/lib/supabase/env';

const PROTECTED_PREFIXES = [
  '/list',
  '/dashboard',
  '/notifications',
  '/saved',
  '/profile',
  '/admin',
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Refreshes the Supabase session cookie and redirects unauthenticated visitors
 * away from protected routes (/list, /dashboard, /notifications).
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({
    request,
  });

  const env = getPublicSupabaseEnv();
  const { pathname, search } = request.nextUrl;

  if (!env) {
    // Allow browsing & design verification when Supabase env vars are not yet connected.
    // Protected routes stay reachable or redirect clearly — never crash with 500.
    return response;
  }

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtectedPath(pathname) && !user) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = '/sign-in';
    const nextPath = `${pathname}${search}`;
    signInUrl.search = `?next=${encodeURIComponent(nextPath)}`;
    return NextResponse.redirect(signInUrl);
  }

  // Keep signed-in users out of auth pages
  if ((pathname === '/sign-in' || pathname === '/sign-up') && user) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    dashboardUrl.search = '';
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}
