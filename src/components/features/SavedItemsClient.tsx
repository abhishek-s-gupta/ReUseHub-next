'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookmarkX } from 'lucide-react';
import { Button, Card, getButtonClasses, Tag, useToast } from '@/components/ui';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { toggleSavedItemAction } from '@/lib/actions/requests';
import type { BrowseItemRecord } from '@/lib/queries/browse';
import { mapBrowseStatusBadge } from '@/lib/validators/browse';
import { CONDITION_LABELS, getCategoryIllustration } from '@/lib/validators/items';

export interface SavedItemsClientProps {
  initialItems: readonly BrowseItemRecord[];
}

export function SavedItemsClient({ initialItems }: SavedItemsClientProps) {
  const { toast } = useToast();
  const [items, setItems] = useState<BrowseItemRecord[]>([...initialItems]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleUnsave = async (item: BrowseItemRecord) => {
    const previous = items;
    // Optimistic removal
    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    setBusyId(item.id);

    const res = await toggleSavedItemAction({ itemId: item.id });
    setBusyId(null);

    if (!res.ok) {
      setItems(previous);
      toast({
        title: 'Could not unsave item',
        description: res.error ?? 'Please try again.',
        variant: 'error',
      });
      return;
    }

    toast({ title: 'Removed from saved', description: item.title, duration: 2500 });
  };

  if (items.length === 0) {
    return (
      <Card surface="paper" radius="panel" className="mt-8 p-10 text-center sm:p-14">
        <div className="mx-auto h-20 w-28 overflow-hidden rounded-[14px] shadow-soft">
          <ItemIllustration kind="textbooks" compact />
        </div>
        <h2 className="mt-6 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          No saved items yet
        </h2>
        <p className="mx-auto mt-2 max-w-[400px] font-sans text-sm text-mute">
          Tap Save on any campus listing to bookmark it here for quick access later.
        </p>
        <Link
          href="/browse"
          className={getButtonClasses({ variant: 'primary', size: 'md', className: 'mt-6' })}
        >
          Browse items
        </Link>
      </Card>
    );
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const badge = mapBrowseStatusBadge(item.status);
        const illustrationKind = getCategoryIllustration(item.categoryName);
        return (
          <Card
            key={item.id}
            surface="paper"
            radius="card"
            className="flex h-full flex-col p-3 pb-4"
          >
            <Link
              href={`/items/${item.id}`}
              className="block aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-bone"
            >
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" />
              ) : (
                <ItemIllustration kind={illustrationKind} />
              )}
            </Link>

            <div className="mt-4 flex flex-1 flex-col px-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">
                  {item.departmentName}
                </span>
                <Tag variant={badge.variant}>{badge.label}</Tag>
              </div>

              <Link
                href={`/items/${item.id}`}
                className="mt-2 font-display text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink hover:underline"
              >
                {item.title}
              </Link>
              <p className="mt-1 truncate font-sans text-sm text-mute">
                {CONDITION_LABELS[item.condition]} · {item.pickupSpot}
              </p>

              <div className="mt-4 border-t border-sand/70 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === item.id}
                  onClick={() => handleUnsave(item)}
                  className="w-full"
                >
                  <BookmarkX className="h-4 w-4" aria-hidden="true" />
                  <span>Unsave</span>
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
