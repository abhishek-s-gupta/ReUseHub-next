import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'Browse',
};

export default function BrowsePage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 4"
      title="Find it."
      accent="Borrow it."
      description="Debounced search, category chips, department filters, condition chips, sorting, and pagination will connect to Supabase here in Phase 4. This route is wired now so navigation stays clean in Phase 1."
    />
  );
}
