import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'List an item',
};

export default function ListItemPage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 3"
      title="List it."
      accent="Let it go."
      description="Photo upload (drag-and-drop + picker), Zod + React Hook Form validation, live preview card, and authenticated Supabase creation will be built here in Phase 3."
    />
  );
}
