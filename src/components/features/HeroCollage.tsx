'use client';

import Link from 'next/link';
import { FloatingCard } from '@/components/ui/Motion';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { RotatingBadge } from '@/components/features/RotatingBadge';
import { HERO_COLLAGE_ITEMS } from '@/lib/data/sample-landing';

export function HeroCollage() {
  const drawing = HERO_COLLAGE_ITEMS[0];
  const arduino = HERO_COLLAGE_ITEMS[1];
  const calculator = HERO_COLLAGE_ITEMS[2];

  if (!drawing || !arduino || !calculator) return null;

  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-16 pt-6 sm:pb-20 sm:pt-2 lg:mx-0 lg:ml-auto">
      <div className="relative h-[260px] w-full sm:h-[310px] lg:h-[330px]">
        {/* Left card: Drawing kit */}
        <div className="absolute left-0 top-[26%] z-10 w-[42%] sm:left-[2%] sm:top-[22%] sm:w-[40%]">
          <FloatingCard
            baseRotation={drawing.rotationDeg}
            offset={drawing.floatOffset}
            duration={drawing.floatDuration}
            delay={0.2}
          >
            <Link
              href="/items/engineering-drawing-kit"
              className="block rounded-[20px] border border-sand/60 bg-paper p-2 pb-3 shadow-card transition-shadow duration-300 hover:shadow-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:rounded-[24px] sm:p-2.5 sm:pb-3.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[14px] sm:rounded-[16px]">
                <ItemIllustration kind={drawing.illustration} />
              </div>
              <p className="mt-2 px-1 font-display text-xs font-bold tracking-[-0.02em] text-ink sm:text-sm">
                {drawing.caption}
              </p>
            </Link>
          </FloatingCard>
        </div>

        {/* Center-top card: Arduino set */}
        <div className="absolute left-[26%] top-0 z-20 w-[46%] sm:left-[28%] sm:w-[44%]">
          <FloatingCard
            baseRotation={arduino.rotationDeg}
            offset={arduino.floatOffset}
            duration={arduino.floatDuration}
            delay={0}
          >
            <Link
              href="/items/arduino-starter-set"
              className="block rounded-[20px] border border-sand/60 bg-paper p-2 pb-3 shadow-card transition-shadow duration-300 hover:shadow-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:rounded-[24px] sm:p-2.5 sm:pb-3.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[14px] sm:rounded-[16px]">
                <ItemIllustration kind={arduino.illustration} />
              </div>
              <p className="mt-2 px-1 font-display text-xs font-bold tracking-[-0.02em] text-ink sm:text-sm">
                {arduino.caption}
              </p>
            </Link>
          </FloatingCard>
        </div>

        {/* Right-lower card: Calculator */}
        <div className="absolute right-0 top-[28%] z-30 w-[41%] sm:right-[1%] sm:top-[26%] sm:w-[39%]">
          <FloatingCard
            baseRotation={calculator.rotationDeg}
            offset={calculator.floatOffset}
            duration={calculator.floatDuration}
            delay={0.45}
          >
            <Link
              href="/items/scientific-calculator"
              className="block rounded-[20px] border border-sand/60 bg-paper p-2 pb-3 shadow-card transition-shadow duration-300 hover:shadow-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:rounded-[24px] sm:p-2.5 sm:pb-3.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[14px] sm:rounded-[16px]">
                <ItemIllustration kind={calculator.illustration} />
              </div>
              <p className="mt-2 px-1 font-display text-xs font-bold tracking-[-0.02em] text-ink sm:text-sm">
                {calculator.caption}
              </p>
            </Link>
          </FloatingCard>
        </div>

        {/* Spinning circular badge overlapping lower center-right */}
        <div className="absolute -bottom-16 left-[42%] z-40 -translate-x-1/2 sm:-bottom-16 sm:left-[50%]">
          <RotatingBadge href="/browse" />
        </div>
      </div>
    </div>
  );
}
