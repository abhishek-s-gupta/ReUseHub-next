import type { Metadata } from 'next';
import { ItemForm } from '@/components/features/ItemForm';
import { getCurrentUserSummary } from '@/lib/actions/auth';
import { getCatalogLookups } from '@/lib/actions/items';
import { isAnthropicConfigured } from '@/lib/ai/anthropic';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'List an item',
};

export default async function ListItemPage() {
  const [lookups, user] = await Promise.all([getCatalogLookups(), getCurrentUserSummary()]);

  return (
    <ItemForm
      mode="create"
      categories={lookups.categories}
      departments={lookups.departments}
      supabaseConfigured={lookups.configured}
      lookupError={lookups.error}
      currentUserId={user?.id ?? null}
      aiAvailable={isAnthropicConfigured()}
    />
  );
}
