import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'Impact',
};

export default function ImpactPage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 7"
      title="Every reuse"
      accent="counts."
      description="Real department bar charts, category donut breakdowns, and campus-wide handover totals powered by Postgres will be built here in Phase 7."
    />
  );
}
