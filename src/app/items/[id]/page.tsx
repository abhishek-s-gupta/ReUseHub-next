import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Pencil } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';
import { SAMPLE_FRESH_ITEMS } from '@/lib/data/sample-landing';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { CONDITION_LABELS, isValidUuid } from '@/lib/validators/items';

export const metadata: Metadata = {
  title: 'Item detail',
};

interface ItemDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { id } = await params;

  if (isValidUuid(id)) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const [{ data: userData }, { data: item }] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('items')
          .select('id, owner_id, title, description, condition, pickup_spot, status')
          .eq('id', id)
          .maybeSingle(),
      ]);

      if (item) {
        const isOwner = userData.user?.id === item.owner_id;
        return (
          <section className="mx-auto w-full max-w-container px-5 py-16 sm:px-8 sm:py-24">
            <Link
              href="/browse"
              className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to browse</span>
            </Link>

            <Card surface="paper" radius="panel" className="mt-6 max-w-[760px] p-8 sm:p-12">
              <div className="flex flex-wrap items-center gap-2.5">
                <Tag variant={item.status === 'available' ? 'available' : 'butter'}>
                  {item.status.replace('_', ' ')}
                </Tag>
                <Tag variant="sand">{CONDITION_LABELS[item.condition]}</Tag>
              </div>
              <h1 className="mt-5 font-display text-[clamp(36px,5vw,56px)] font-extrabold leading-[0.98] tracking-[-0.04em] text-ink">
                {item.title}
              </h1>
              <p className="mt-3 font-sans text-base text-mute">Pickup spot: {item.pickup_spot}</p>
              {item.description ? (
                <p className="mt-4 font-sans text-base leading-relaxed text-ink">
                  {item.description}
                </p>
              ) : null}
              <p className="mt-6 font-sans text-xs font-medium text-mute">
                Full photo gallery, request form, save toggle, and similar items arrive in Phase 5.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {isOwner ? (
                  <Link
                    href={`/items/${item.id}/edit`}
                    className={getButtonClasses({ variant: 'primary', size: 'md' })}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>Edit listing</span>
                  </Link>
                ) : null}
                <Link
                  href="/browse"
                  className={getButtonClasses({ variant: 'outline', size: 'md' })}
                >
                  Browse more items
                </Link>
              </div>
            </Card>
          </section>
        );
      }
    }
  }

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
