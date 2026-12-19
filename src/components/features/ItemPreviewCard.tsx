'use client';

import { Card, Tag } from '@/components/ui';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { CONDITION_LABELS, getCategoryIllustration } from '@/lib/validators/items';
import type { ItemCondition, ItemStatus } from '@/lib/supabase/database.types';

export interface ItemPreviewCardProps {
  title: string;
  departmentName?: string;
  categoryName?: string;
  condition: ItemCondition;
  pickupSpot: string;
  coverUrl?: string | null;
  status?: ItemStatus;
}

const STATUS_BADGE: Record<
  ItemStatus,
  { label: string; variant: 'available' | 'butter' | 'sand' }
> = {
  available: { label: 'Available', variant: 'available' },
  reserved: { label: 'Reserved', variant: 'butter' },
  handed_over: { label: 'Reused', variant: 'available' },
  archived: { label: 'Archived', variant: 'sand' },
};

export function ItemPreviewCard({
  title,
  departmentName,
  categoryName,
  condition,
  pickupSpot,
  coverUrl,
  status = 'available',
}: ItemPreviewCardProps) {
  const displayTitle = title.trim() || 'Arduino starter set';
  const displayDept = (departmentName || 'Campus').toUpperCase();
  const displayCondition = CONDITION_LABELS[condition] ?? 'Good';
  const displaySpot = pickupSpot.trim() || 'Pickup on campus';
  const illustrationKind = getCategoryIllustration(categoryName);
  const badge = STATUS_BADGE[status];

  return (
    <div>
      <p className="mb-3 font-sans text-label font-semibold uppercase text-mute">Live preview</p>

      <div className="origin-center rotate-[1.8deg] transition-transform duration-300 ease-editorial hover:rotate-0 motion-reduce:rotate-0">
        <Card surface="paper" radius="card" className="p-3 pb-5 shadow-card">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-bone">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={`Live preview cover for ${displayTitle}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <ItemIllustration kind={illustrationKind} />
            )}
          </div>

          <div className="mt-4 px-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">
                {displayDept}
              </span>
              <Tag variant={badge.variant}>{badge.label}</Tag>
            </div>

            <h3 className="mt-2 truncate font-display text-[22px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink">
              {displayTitle}
            </h3>

            <p className="mt-1.5 truncate font-sans text-sm text-mute">
              {displayCondition} · {displaySpot}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
