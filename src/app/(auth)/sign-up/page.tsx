import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'Create account',
};

export default function SignUpPage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 2"
      title="Join your"
      accent="campus."
      description="Account registration restricted to the configured college email domain arrives with Supabase Auth in Phase 2."
    />
  );
}
