import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type CardSurface = 'paper' | 'pine' | 'ink' | 'butter' | 'persimmon';
export type CardRadius = 'card' | 'panel' | 'panel-lg';

const SURFACE_CLASSES: Record<CardSurface, string> = {
  paper: 'bg-paper text-ink border border-sand/60',
  pine: 'bg-pine text-paper radial-highlight-pine',
  ink: 'bg-ink text-paper radial-highlight-ink',
  // Rule from DESIGN.md: text on persimmon/butter is ink, never white
  butter: 'bg-butter text-ink',
  persimmon: 'bg-persimmon text-ink',
};

const RADIUS_CLASSES: Record<CardRadius, string> = {
  card: 'rounded-card',
  panel: 'rounded-panel',
  'panel-lg': 'rounded-panel-lg',
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  surface?: CardSurface;
  radius?: CardRadius;
  interactive?: boolean;
}

export function Card({
  surface = 'paper',
  radius = 'card',
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden shadow-soft',
        SURFACE_CLASSES[surface],
        RADIUS_CLASSES[radius],
        interactive &&
          'transition-all duration-300 ease-editorial hover:-translate-y-[6px] hover:shadow-hover motion-reduce:hover:translate-y-0',
        className,
      )}
      {...props}
    />
  );
}
