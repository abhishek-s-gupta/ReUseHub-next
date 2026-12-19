import type { ReactNode } from 'react';
import Link from 'next/link';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { siteConfig } from '@/config/site';

export interface AuthShellProps {
  children: ReactNode;
}

/**
 * Editorial split-screen authentication layout matching the PDF reference (page 4):
 * Left dark pine panel with headline + 3 tilted item tiles; right bone form surface.
 */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
      {/* Left Pine Brand Panel */}
      <aside className="radial-highlight-pine relative flex flex-col justify-between overflow-hidden bg-pine px-6 py-8 text-paper sm:px-10 sm:py-10 lg:sticky lg:top-0 lg:h-screen lg:px-14 lg:py-12">
        <Link
          href="/"
          aria-label={`${siteConfig.name} home`}
          className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-pill pr-2 font-display text-[22px] font-extrabold tracking-[-0.04em] text-paper transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-persimmon" />
          <span>{siteConfig.shortName}</span>
        </Link>

        <div className="my-10 lg:my-0">
          <h1 className="max-w-[520px] font-display text-[clamp(44px,5.8vw,78px)] font-extrabold leading-[0.94] tracking-[-0.045em] text-paper">
            Give it away.
            <br />
            Get it back
            <br />
            as <span className="text-persimmon">impact.</span>
          </h1>
        </div>

        {/* Bottom row of 3 tilted illustration tiles matching screenshot */}
        <div className="flex items-end gap-4 sm:gap-5" aria-hidden="true">
          <div className="h-[88px] w-[108px] -rotate-[4deg] overflow-hidden rounded-[20px] shadow-card sm:h-[104px] sm:w-[126px]">
            <ItemIllustration kind="drawing-kit" compact />
          </div>
          <div className="h-[88px] w-[108px] translate-y-2 rotate-[3deg] overflow-hidden rounded-[20px] shadow-card sm:h-[104px] sm:w-[126px]">
            <ItemIllustration kind="textbooks" compact />
          </div>
          <div className="h-[88px] w-[108px] -rotate-[2deg] overflow-hidden rounded-[20px] shadow-card sm:h-[104px] sm:w-[126px]">
            <ItemIllustration kind="calculator" compact />
          </div>
        </div>
      </aside>

      {/* Right Bone Form Panel */}
      <section className="flex items-center justify-center bg-bone px-5 py-12 sm:px-10 lg:px-16">
        <div className="w-full max-w-[420px]">{children}</div>
      </section>
    </div>
  );
}
