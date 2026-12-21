import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { sanitizeRedirectPath } from '@/lib/validators/auth';

/**
 * Server-side auth callback handler: exchanges PKCE code for a session or
 * forwards confirmation errors directly to /sign-in with zero blank page flash.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const nextPath = sanitizeRedirectPath(searchParams.get('next'), '/dashboard');
  const errorCode = searchParams.get('error_code');
  const error = searchParams.get('error');

  if (errorCode || error) {
    const signInUrl = new URL('/sign-in', origin);
    if (errorCode) signInUrl.searchParams.set('error_code', errorCode);
    if (error) signInUrl.searchParams.set('error', error);
    if (nextPath !== '/dashboard') signInUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(signInUrl);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        const signInUrl = new URL('/sign-in', origin);
        signInUrl.searchParams.set('error_code', 'otp_expired');
        return NextResponse.redirect(signInUrl);
      }
    }
    return NextResponse.redirect(new URL(nextPath, origin));
  }

  return NextResponse.redirect(new URL('/sign-in', origin));
}
