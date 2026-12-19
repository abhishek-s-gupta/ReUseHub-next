'use client';

import { useState, type KeyboardEvent } from 'react';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import type { ItemDetailImage } from '@/lib/queries/item-detail';
import { getCategoryIllustration } from '@/lib/validators/items';
import { cn } from '@/lib/utils';

export interface ItemGalleryProps {
  title: string;
  categoryName: string;
  images: readonly ItemDetailImage[];
}

export function ItemGallery({ title, categoryName, images }: ItemGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const illustrationKind = getCategoryIllustration(categoryName);

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeIndex];

  const handleThumbKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (images.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % images.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Main Photo Frame matching PDF page 6 */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-[28px] border border-sand/60 bg-bone shadow-soft sm:aspect-[1/0.92]">
        {activeImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeImage.url}
            alt={`${title} — photo ${safeIndex + 1} of ${images.length}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <ItemIllustration kind={illustrationKind} className="rounded-[28px]" />
        )}
      </div>

      {/* Working Clickable Thumbnail Strip */}
      {images.length > 1 ? (
        <div
          role="tablist"
          aria-label="Item photos"
          onKeyDown={handleThumbKeyDown}
          className="grid grid-cols-4 gap-3"
        >
          {images.map((image, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={image.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View photo ${idx + 1} of ${images.length}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'aspect-[4/3] overflow-hidden rounded-[14px] border-2 bg-bone transition-all duration-150',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                  isActive
                    ? 'border-persimmon shadow-soft'
                    : 'border-transparent opacity-75 hover:opacity-100',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt="" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
