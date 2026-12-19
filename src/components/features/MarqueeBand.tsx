import { MARQUEE_CATEGORIES } from '@/lib/data/sample-landing';

function Starburst() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 1l1.9 6.6L19.8 4l-3.6 5.9L23 12l-6.8 2.1L19.8 20l-5.9-3.6L12 23l-2.1-6.6L4.2 20l3.6-5.9L1 12l6.8-2.1L4.2 4l5.7 3.6L12 1z" />
    </svg>
  );
}

export function MarqueeBand() {
  const repeatedTrack = [...MARQUEE_CATEGORIES, ...MARQUEE_CATEGORIES];

  return (
    <section
      aria-label="Reusable campus categories"
      className="relative my-10 w-full overflow-hidden py-5 sm:my-14 sm:py-7"
    >
      <div className="-mx-6 origin-center -rotate-[1.2deg] bg-persimmon py-3.5 text-ink shadow-soft sm:py-4">
        <div className="animate-marquee flex w-max items-center">
          {/* Primary track */}
          <div className="flex items-center gap-6 pr-6 sm:gap-8 sm:pr-8">
            {repeatedTrack.map((category, idx) => (
              <span
                key={`primary-${category}-${idx}`}
                className="inline-flex items-center gap-6 whitespace-nowrap font-display text-xl font-extrabold tracking-[-0.03em] text-ink sm:gap-8 sm:text-2xl lg:text-[26px]"
              >
                <span>{category}</span>
                <Starburst />
              </span>
            ))}
          </div>

          {/* Duplicate track for seamless looping */}
          <div aria-hidden="true" className="flex items-center gap-6 pr-6 sm:gap-8 sm:pr-8">
            {repeatedTrack.map((category, idx) => (
              <span
                key={`dup-${category}-${idx}`}
                className="inline-flex items-center gap-6 whitespace-nowrap font-display text-xl font-extrabold tracking-[-0.03em] text-ink sm:gap-8 sm:text-2xl lg:text-[26px]"
              >
                <span>{category}</span>
                <Starburst />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
