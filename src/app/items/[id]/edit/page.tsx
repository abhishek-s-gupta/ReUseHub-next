import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ForbiddenView } from '@/components/features/ForbiddenView';
import { ItemForm } from '@/components/features/ItemForm';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';
import { getCatalogLookups, getItemForEdit } from '@/lib/actions/items';
import { isAnthropicConfigured } from '@/lib/ai/anthropic';

export const metadata: Metadata = {
  title: 'Edit listing',
};

interface EditItemPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditItemPage({ params }: EditItemPageProps) {
  const { id } = await params;

  const [result, lookups] = await Promise.all([getItemForEdit(id), getCatalogLookups()]);

  if (result.state === 'unconfigured') {
    return (
      <PhasePlaceholder
        phase="Supabase not connected"
        title="Edit"
        accent="listing."
        description="Connect Supabase in .env.local to load your listing, verify ownership (403 protection for non-owners), edit photos, or archive it."
      />
    );
  }

  if (result.state === 'unauthenticated') {
    redirect(`/sign-in?next=${encodeURIComponent(`/items/${id}/edit`)}`);
  }

  if (result.state === 'forbidden') {
    return <ForbiddenView backHref={`/items/${id}`} backLabel="Back to item" />;
  }

  if (result.state === 'not_found') {
    notFound();
  }

  if (result.state === 'error') {
    return (
      <PhasePlaceholder
        phase="Error"
        title="Could not load"
        accent="listing."
        description={result.message}
      />
    );
  }

  return (
    <ItemForm
      mode="edit"
      categories={lookups.categories}
      departments={lookups.departments}
      supabaseConfigured={lookups.configured}
      aiAvailable={isAnthropicConfigured()}
      lookupError={lookups.error}
      currentUserId={result.userId}
      initialItem={result.item}
    />
  );
}
