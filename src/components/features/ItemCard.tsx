import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import type { SampleLandingItem } from '@/lib/data/sample-landing';

export interface ItemCardProps {
  item: SampleLandingItem;
}

export function ItemCard({ item }: ItemCardProps) {
  const statusVariant = item.status === 'Available' ? 'available' : 'butter';

  return (
    <Link
      href={`/items/${item.id}`}
      className="group block h-full rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
    >
      <Card surface="paper" radius="card" interactive className="flex h-full flex-col p-3 pb-5">
        <div className="aspect-[16/10] w-full overflow-hidden rounded-[18px]">
          <ItemIllustration
            kind={item.illustration}
            className="transition-transform duration-300 ease-editorial group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
          />
        </div>

        <div className="mt-4 flex flex-1 flex-col px-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">
              {item.department}
            </span>
            <Tag variant={statusVariant}>{item.status}</Tag>
          </div>

          <h3 className="mt-2 font-display text-[21px] font-extrabold leading-[1.12] tracking-[-0.03em] text-ink">
            {item.title}
          </h3>

          <p className="mt-1.5 font-sans text-sm text-mute">{item.summary}</p>
        </div>
      </Card>
    </Link>
  );
}
