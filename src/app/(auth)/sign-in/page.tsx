import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default function SignInPage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 2"
      title="Welcome"
      accent="back."
      description="College-domain email authentication with Supabase Auth, protected routes, and session-aware navigation will be wired here in Phase 2."
    />
  );
}
