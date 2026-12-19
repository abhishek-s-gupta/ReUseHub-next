import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ItemDetailClient } from '@/components/features/ItemDetailClient';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';
import { siteConfig } from '@/config/site';
import { SAMPLE_FRESH_ITEMS } from '@/lib/data/sample-landing';
import { getItemDetail } from '@/lib/queries/item-detail';
import { CONDITION_LABELS, isValidUuid } from '@/lib/validators/items';

export const dynamic = 'force-dynamic';

interface ItemDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ItemDetailPageProps): Promise<Metadata> {
  const { id } = await params;

  if (isValidUuid(id)) {
    const result = await getItemDetail(id);
    if (result.state === 'ok') {
      const { item } = result;
      const firstPhoto = item.images[0]?.url;
      const desc =
        item.description?.slice(0, 160) ??
        `${CONDITION_LABELS[item.condition]} condition · Pickup at ${item.pickupSpot} (${item.departmentName}).`;

      return {
        title: item.title,
        description: desc,
        openGraph: {
          title: `${item.title} · ${siteConfig.name}`,
          description: desc,
          images: firstPhoto ? [{ url: firstPhoto, alt: item.title }] : undefined,
        },
      };
    }
  }

  return {
    title: 'Item detail',
    description: `Discover and request reusable campus items on ${siteConfig.name}.`,
  };
}

export default async function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { id } = await params;

  // Support friendly local preview slugs from Phase 1 landing page only when Supabase isn't configured
  const result = await getItemDetail(id);

  if (result.state === 'unconfigured') {
    const sample = SAMPLE_FRESH_ITEMS.find((entry) => entry.id === id);
    if (sample) {
      const categoryLabel =
        sample.illustration === 'drawing-kit'
          ? 'Drawing tools'
          : sample.illustration === 'arduino'
            ? 'Electronics'
            : sample.illustration === 'calculator'
              ? 'Calculators'
              : 'Textbooks';

      return (
        <ItemDetailClient
          item={{
            id: sample.id,
            title: sample.title,
            description:
              'Preview listing from the Phase 1 landing page. Connect Supabase in .env.local to load real photos, owner profiles, live requests, and saved bookmarks.',
            condition: 'good',
            pickupSpot: sample.pickupSpot,
            status: sample.status === 'Pending' ? 'reserved' : 'available',
            createdAt: new Date().toISOString(),
            categoryId: null,
            categoryName: categoryLabel,
            departmentName: sample.department,
            images: [],
            owner: {
              id: 'sample-owner',
              fullName: 'Campus member',
              departmentName: sample.department,
              initials: 'CM',
              reusedCount: 0,
            },
            isSignedIn: false,
            isOwner: false,
            isAdmin: false,
            isSaved: false,
            userRequest: null,
            ownerRequests: [],
            pendingRequestCount: 0,
            similarItems: [],
          }}
        />
      );
    }

    return (
      <PhasePlaceholder
        phase="Supabase not connected"
        title="Item"
        accent="detail."
        description="Connect Supabase in .env.local and run supabase db reset to view live item galleries, request items, save bookmarks, and see similar listings."
      />
    );
  }

  if (result.state === 'not_found') {
    notFound();
  }

  if (result.state === 'error') {
    return (
      <PhasePlaceholder
        phase="Error"
        title="Could not load"
        accent="item."
        description={result.message}
      />
    );
  }

  return <ItemDetailClient item={result.item} />;
}
