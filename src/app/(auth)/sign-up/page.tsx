import type { Metadata } from 'next';
import { AuthShell } from '@/components/features/AuthShell';
import { SignUpForm } from '@/components/features/SignUpForm';
import { getDepartmentsForSignUp } from '@/lib/actions/auth';
import { getAllowedEmailDomain } from '@/lib/supabase/env';
import { sanitizeRedirectPath } from '@/lib/validators/auth';

export const metadata: Metadata = {
  title: 'Create account',
};

interface SignUpPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, '/dashboard');
  const allowedDomain = getAllowedEmailDomain();
  const { options, configured } = await getDepartmentsForSignUp();

  return (
    <AuthShell>
      <SignUpForm
        nextPath={nextPath}
        allowedDomain={allowedDomain}
        departments={options}
        supabaseConfigured={configured}
      />
    </AuthShell>
  );
}
