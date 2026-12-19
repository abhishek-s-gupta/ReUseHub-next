import Link from 'next/link';
import { Card, Tag } from '@/components/ui';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import type { BrowseItemRecord } from '@/lib/queries/browse';
import { mapBrowseStatusBadge } from '@/lib/validators/browse';
import { CONDITION_LABELS, getCategoryIllustration } from '@/lib/validators/items';

export interface BrowseItemCardProps {
  item: BrowseItemRecord;
}

export function BrowseItemCard({ item }: BrowseItemCardProps) {
  const badge = mapBrowseStatusBadge(item.status);
  const conditionLabel = CONDITION_LABELS[item.condition] ?? 'Good';
  const illustrationKind = getCategoryIllustration(item.categoryName);

  return (
    <Link
      href={`/items/${item.id}`}
      className="group block h-full rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
    >
      <Card surface="paper" radius="card" interactive className="flex h-full flex-col p-3 pb-5">
        <div className="aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-bone">
          {item.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.coverUrl}
              alt={item.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 ease-editorial group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
            />
          ) : (
            <ItemIllustration
              kind={illustrationKind}
              className="transition-transform duration-300 ease-editorial group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
            />
          )}
        </div>

        <div className="mt-4 flex flex-1 flex-col px-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">
              {item.departmentName}
            </span>
            <Tag variant={badge.variant}>{badge.label}</Tag>
          </div>

          <h3 className="mt-2 font-display text-[20px] font-extrabold leading-[1.12] tracking-[-0.03em] text-ink">
            {item.title}
          </h3>

          <p className="mt-1.5 truncate font-sans text-sm text-mute">
            {conditionLabel} · {item.pickupSpot}
          </p>
        </div>
      </Card>
    </Link>
  );
}
