import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';
import { SAMPLE_FRESH_ITEMS } from '@/lib/data/sample-landing';

export const metadata: Metadata = {
  title: 'Item detail',
};

interface ItemDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { id } = await params;
  const matched = SAMPLE_FRESH_ITEMS.find((item) => item.id === id);
  const readableTitle =
    matched?.title ??
    id
      .split('-')
      .map((part) => (part[0] ? part[0].toUpperCase() + part.slice(1) : ''))
      .join(' ');

  return (
    <PhasePlaceholder
      phase="Arriving in Phase 5"
      title={readableTitle}
      description="Full item photo gallery, metadata, inline request form, save toggle, handover timeline, owner actions, and similar items will connect to Supabase here in Phase 5."
    />
  );
}
