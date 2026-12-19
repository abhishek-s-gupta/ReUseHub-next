import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type SkeletonVariant = 'rect' | 'card' | 'text' | 'circle';

const VARIANT_CLASSES: Record<SkeletonVariant, string> = {
  rect: 'rounded-input',
  card: 'rounded-card',
  text: 'h-4 rounded-pill',
  circle: 'rounded-full',
};

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
}

/**
 * Token-aligned loading skeleton.
 * Respects prefers-reduced-motion by disabling the pulse animation.
 */
export function Skeleton({ variant = 'rect', className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-sand/75 motion-reduce:animate-none',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}

/**
 * Ready-made item-card skeleton matching ItemCard layout proportions.
 */
export function ItemCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading item"
      className={cn(
        'flex flex-col rounded-card border border-sand/60 bg-paper p-3 pb-5 shadow-soft',
        className,
      )}
    >
      <Skeleton variant="rect" className="aspect-[16/10] w-full rounded-[18px]" />
      <div className="mt-4 flex flex-col gap-2.5 px-1.5">
        <div className="flex items-center justify-between">
          <Skeleton variant="text" className="h-3 w-20" />
          <Skeleton variant="text" className="h-5 w-16" />
        </div>
        <Skeleton variant="text" className="h-6 w-3/4" />
        <Skeleton variant="text" className="h-4 w-1/2" />
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  );
}
