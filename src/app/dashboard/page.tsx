import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'My hub',
};

export default function DashboardPage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 7"
      title="Your reuse"
      accent="hub."
      description="Live KPI cards, reuse trend chart, incoming requests to approve or decline, handover confirmations, and your listings manager will arrive in Phases 6–7."
    />
  );
}
