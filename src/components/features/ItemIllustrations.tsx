import type { ItemIllustrationKind } from '@/lib/data/sample-landing';
import { cn } from '@/lib/utils';

export interface ItemIllustrationProps {
  kind: ItemIllustrationKind;
  className?: string;
  compact?: boolean;
}

/**
 * Geometric editorial fallback illustrations matching docs/DESIGN.md
 * and the reference screenshots. Real uploaded photos replace these
 * with object-cover in Phase 3+.
 */
export function ItemIllustration({ kind, className, compact = false }: ItemIllustrationProps) {
  switch (kind) {
    case 'drawing-kit':
      return (
        <div
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden bg-butter',
            compact ? 'rounded-input' : 'rounded-[18px]',
            className,
          )}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 240 160"
            className="h-full w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Set square triangle */}
            <path
              d="M54 22L152 134H54V22Z"
              fill="#FAF7F0"
              stroke="#16130F"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path
              d="M72 68L114 116H72V68Z"
              fill="#F4D35E"
              stroke="#16130F"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Persimmon ruler bar */}
            <rect
              x="104"
              y="18"
              width="98"
              height="28"
              rx="4"
              transform="rotate(20 104 18)"
              fill="#FF5A2C"
            />
            {/* Black tape / ring accent */}
            <circle cx="176" cy="116" r="14" stroke="#16130F" strokeWidth="10" />
          </svg>
        </div>
      );

    case 'arduino':
      return (
        <div
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden bg-pine',
            compact ? 'rounded-input' : 'rounded-[18px]',
            className,
          )}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 240 160"
            className="h-full w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Main PCB board */}
            <rect x="34" y="28" width="174" height="104" rx="14" fill="#18A999" />
            {/* Top and bottom butter pin rails */}
            <rect x="64" y="38" width="112" height="10" rx="5" fill="#F4D35E" />
            <rect x="64" y="112" width="112" height="10" rx="5" fill="#F4D35E" />
            {/* USB silver port */}
            <rect x="24" y="64" width="38" height="34" rx="5" fill="#D5D2CA" />
            {/* Microcontroller chip */}
            <rect x="92" y="60" width="52" height="40" rx="6" fill="#16130F" />
            {/* Status LEDs */}
            <circle cx="172" cy="70" r="8" fill="#FF5A2C" />
            <circle cx="172" cy="96" r="7" fill="#FAF7F0" />
          </svg>
        </div>
      );

    case 'calculator':
      return (
        <div
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden bg-sand',
            compact ? 'rounded-input' : 'rounded-[18px]',
            className,
          )}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 240 160"
            className="h-full w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Body */}
            <rect x="78" y="14" width="84" height="132" rx="14" fill="#16130F" />
            {/* Display */}
            <rect x="90" y="28" width="60" height="24" rx="4" fill="#FAF7F0" />
            {/* Buttons row 1 */}
            <rect x="92" y="64" width="16" height="14" rx="3" fill="#FAF7F0" />
            <rect x="114" y="64" width="16" height="14" rx="3" fill="#FAF7F0" />
            <rect x="136" y="64" width="14" height="14" rx="3" fill="#FF5A2C" />
            {/* Buttons row 2 */}
            <rect x="92" y="84" width="16" height="14" rx="3" fill="#FAF7F0" />
            <rect x="114" y="84" width="16" height="14" rx="3" fill="#FAF7F0" />
            <rect x="136" y="84" width="14" height="14" rx="3" fill="#F4D35E" />
            {/* Buttons row 3 */}
            <rect x="92" y="104" width="16" height="14" rx="3" fill="#FAF7F0" />
            <rect x="114" y="104" width="16" height="14" rx="3" fill="#FAF7F0" />
            <rect x="136" y="104" width="14" height="30" rx="3" fill="#F4D35E" />
            {/* Buttons row 4 */}
            <rect x="92" y="122" width="16" height="12" rx="3" fill="#FAF7F0" />
            <rect x="114" y="122" width="16" height="12" rx="3" fill="#FAF7F0" />
          </svg>
        </div>
      );

    case 'textbooks':
      return (
        <div
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden bg-persimmon',
            compact ? 'rounded-input' : 'rounded-[18px]',
            className,
          )}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 240 160"
            className="h-full w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Top ink book */}
            <rect x="46" y="34" width="136" height="28" rx="6" fill="#16130F" />
            <rect x="64" y="46" width="52" height="5" rx="2.5" fill="#FAF7F0" opacity="0.85" />
            {/* Middle butter book */}
            <rect x="56" y="66" width="138" height="30" rx="6" fill="#F4D35E" />
            <rect x="78" y="79" width="60" height="5" rx="2.5" fill="#16130F" />
            {/* Bottom pine book */}
            <rect x="48" y="100" width="136" height="30" rx="6" fill="#0F3D36" />
            <rect x="70" y="113" width="44" height="5" rx="2.5" fill="#FAF7F0" opacity="0.7" />
          </svg>
        </div>
      );
  }
}

/**
 * Compact rounded-pill Arduino graphic used inline next to "Reuse" in the hero headline.
 */
export function HeroInlineBadge() {
  return (
    <span
      aria-hidden="true"
      className="ml-2 inline-flex h-[0.68em] w-[1.68em] -translate-y-[0.04em] items-center justify-center overflow-hidden rounded-full bg-pine align-middle shadow-soft"
    >
      <svg
        viewBox="0 0 180 80"
        className="h-[88%] w-[88%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="18" y="8" width="144" height="64" rx="14" fill="#18A999" />
        <rect x="44" y="15" width="92" height="7" rx="3.5" fill="#F4D35E" />
        <rect x="44" y="58" width="92" height="7" rx="3.5" fill="#F4D35E" />
        <rect x="8" y="29" width="28" height="22" rx="4" fill="#D5D2CA" />
        <rect x="68" y="27" width="40" height="26" rx="5" fill="#16130F" />
        <circle cx="132" cy="34" r="5" fill="#FF5A2C" />
        <circle cx="132" cy="49" r="4.5" fill="#FAF7F0" />
      </svg>
    </span>
  );
}
