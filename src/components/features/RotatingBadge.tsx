import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface RotatingBadgeProps {
  href?: string;
  className?: string;
}

export function RotatingBadge({ href = '/browse', className }: RotatingBadgeProps) {
  return (
    <Link
      href={href}
      aria-label="Explore items: list, find, reuse, repeat"
      className={cn(
        'group relative inline-flex h-[126px] w-[126px] items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-[138px] sm:w-[138px]',
        className,
      )}
    >
      {/* Spinning circular SVG text */}
      <svg viewBox="0 0 140 140" className="animate-badge-spin h-full w-full" aria-hidden="true">
        <defs>
          <path
            id="reusehub-badge-ring"
            d="M 70, 70 m -48, 0 a 48,48 0 1,1 96,0 a 48,48 0 1,1 -96,0"
          />
        </defs>
        <text
          fill="#16130F"
          fontSize="11.5"
          fontWeight="700"
          letterSpacing="0.16em"
          className="font-sans uppercase"
        >
          <textPath href="#reusehub-badge-ring" startOffset="0%">
            LIST • FIND • REUSE • REPEAT •{' '}
          </textPath>
        </text>
      </svg>

      {/* Persimmon center button with ink arrow */}
      <span
        aria-hidden="true"
        className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-persimmon text-ink shadow-soft transition-transform duration-200 ease-editorial group-hover:scale-110 motion-reduce:group-hover:scale-100"
      >
        <ArrowRight
          className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
          strokeWidth={2.5}
        />
      </span>
    </Link>
  );
}
