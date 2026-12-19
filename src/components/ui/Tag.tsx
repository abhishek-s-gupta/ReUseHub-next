import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type TagVariant = 'butter' | 'available' | 'persimmon' | 'ink' | 'sand' | 'outline';

const VARIANT_CLASSES: Record<TagVariant, string> = {
  // Rule from DESIGN.md: text on butter/persimmon is ink, never white
  butter: 'bg-butter text-ink',
  available: 'bg-sage-tint text-pine',
  persimmon: 'bg-persimmon text-ink',
  ink: 'bg-ink text-paper',
  sand: 'bg-sand text-ink',
  outline: 'bg-paper text-ink border border-sand',
};

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant;
}

export function Tag({ variant = 'butter', className, ...props }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 font-sans text-xs font-semibold leading-none tracking-[-0.01em] transition-colors duration-200',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
