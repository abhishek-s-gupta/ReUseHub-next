import type { Metadata } from 'next';
import { AuthShell } from '@/components/features/AuthShell';
import { SignInForm } from '@/components/features/SignInForm';
import { getAllowedEmailDomain, isSupabaseConfigured } from '@/lib/supabase/env';
import { sanitizeRedirectPath } from '@/lib/validators/auth';

export const metadata: Metadata = {
  title: 'Sign in',
};

interface SignInPageProps {
  searchParams: Promise<{ next?: string; error?: string; error_code?: string }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, '/dashboard');
  const allowedDomain = getAllowedEmailDomain();
  const supabaseConfigured = isSupabaseConfigured();

  return (
    <AuthShell>
      <SignInForm
        nextPath={nextPath}
        allowedDomain={allowedDomain}
        supabaseConfigured={supabaseConfigured}
        initialErrorCode={params.error_code}
        initialError={params.error}
      />
    </AuthShell>
  );
}
