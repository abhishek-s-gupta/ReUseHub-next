import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import {
  Card,
  FadeUp,
  getButtonClasses,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
  Tag,
} from '@/components/ui';
import { HeroCollage } from '@/components/features/HeroCollage';
import { HeroInlineBadge, ItemIllustration } from '@/components/features/ItemIllustrations';
import { ItemCard } from '@/components/features/ItemCard';
import { MarqueeBand } from '@/components/features/MarqueeBand';
import { siteConfig } from '@/config/site';
import {
  HOW_IT_WORKS_STEPS,
  SAMPLE_FRESH_ITEMS,
  SAMPLE_HANDOVER_FEED,
} from '@/lib/data/sample-landing';

export default function LandingPage() {
  return (
    <div className="w-full overflow-x-clip bg-bone">
      {/* 1. Hero Section */}
      <section className="mx-auto w-full max-w-container px-5 pb-10 pt-5 sm:px-8 sm:pb-14 sm:pt-7">
        <FadeUp delay={0} duration={0.75}>
          <Tag variant="butter" className="px-4 py-1.5 text-xs font-semibold sm:text-[13px]">
            {siteConfig.theme} · Campus edition
          </Tag>
        </FadeUp>

        <FadeUp delay={0.1} duration={0.9}>
          <h1 className="mt-4 font-display text-[clamp(56px,10.2vw,148px)] font-extrabold leading-[0.9] tracking-[-0.045em] text-ink sm:mt-5">
            <span className="flex flex-wrap items-center leading-[0.9]">
              <span>Reuse</span>
              <HeroInlineBadge />
            </span>
            <span className="block leading-[0.9]">
              <span>every</span>
              <span className="text-persimmon">thing.</span>
            </span>
          </h1>
        </FadeUp>

        <div className="mt-8 grid grid-cols-1 items-center gap-10 lg:mt-2 lg:grid-cols-12 lg:gap-8">
          {/* Left hero copy + CTAs */}
          <FadeUp delay={0.22} duration={0.9} className="lg:col-span-5">
            <p className="max-w-[440px] font-sans text-lg leading-[1.48] text-mute sm:text-[19px]">
              Lab kits, books, tools and project materials move from the people who are done with
              them to the people who need them. Every handover is recorded.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link href="/browse" className={getButtonClasses({ variant: 'primary', size: 'lg' })}>
                <span>Browse items</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/list" className={getButtonClasses({ variant: 'outline', size: 'lg' })}>
                List an item
              </Link>
            </div>
          </FadeUp>

          {/* Right hero floating collage + rotating badge */}
          <FadeUp delay={0.34} duration={0.95} className="lg:col-span-7">
            <HeroCollage />
          </FadeUp>
        </div>
      </section>

      {/* 2. Rotated Marquee Band */}
      <MarqueeBand />

      {/* 3. Bento Grid */}
      <section className="mx-auto w-full max-w-container px-5 py-16 sm:px-8 sm:py-24">
        <ScrollReveal>
          <p className="font-sans text-label font-semibold uppercase text-mute">
            Why {siteConfig.name}
          </p>
          <h2 className="mt-4 max-w-[780px] font-display text-h2 font-extrabold tracking-[-0.04em] text-ink">
            Built like a marketplace. Works like a campus.
          </h2>
        </ScrollReveal>

        <StaggerContainer
          staggerDelay={0.1}
          className="mt-12 grid grid-cols-1 gap-5 sm:mt-14 sm:gap-6 md:grid-cols-12"
        >
          {/* Row 1 Left: Approval flow (Pine, 2/3 width) */}
          <StaggerItem className="md:col-span-8">
            <Card
              surface="pine"
              radius="panel"
              className="flex min-h-[260px] flex-col justify-between p-7 sm:min-h-[290px] sm:p-9"
            >
              <div className="max-w-[360px]">
                <h3 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-paper sm:text-[32px]">
                  Approval flow
                </h3>
                <p className="mt-3 font-sans text-base leading-relaxed text-paper/80">
                  Owners see every request and choose who gets the item.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <div className="h-[72px] w-[112px] rotate-[6deg] overflow-hidden rounded-[16px] shadow-card sm:h-[82px] sm:w-[126px]">
                  <ItemIllustration kind="arduino" compact />
                </div>
              </div>
            </Card>
          </StaggerItem>

          {/* Row 1 Right: Pickup spots (Butter, 1/3 width) */}
          <StaggerItem className="md:col-span-4">
            <Card
              surface="butter"
              radius="panel"
              className="flex min-h-[260px] flex-col justify-between p-7 sm:min-h-[290px] sm:p-9"
            >
              <div>
                <h3 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[32px]">
                  Pickup spots
                </h3>
                <p className="mt-3 font-sans text-base leading-relaxed text-ink/80">
                  Block, lab or library corner. Meet where it&apos;s easy.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <div className="h-[72px] w-[96px] -rotate-[6deg] overflow-hidden rounded-[16px] shadow-card sm:h-[82px] sm:w-[108px]">
                  <ItemIllustration kind="calculator" compact />
                </div>
              </div>
            </Card>
          </StaggerItem>

          {/* Row 2 Left: Reuse log (Persimmon, 1/3 width) */}
          <StaggerItem className="md:col-span-4">
            <Card
              surface="persimmon"
              radius="panel"
              className="flex min-h-[260px] flex-col justify-between p-7 sm:min-h-[290px] sm:p-9"
            >
              <div>
                <h3 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[32px]">
                  Reuse log
                </h3>
                <p className="mt-3 font-sans text-base leading-relaxed text-ink/85">
                  Every handover is recorded and counted.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <div className="h-[72px] w-[108px] rotate-[8deg] overflow-hidden rounded-[16px] shadow-card sm:h-[80px] sm:w-[120px]">
                  <ItemIllustration kind="textbooks" compact />
                </div>
              </div>
            </Card>
          </StaggerItem>

          {/* Row 2 Right: Department pages (Ink, 2/3 width) */}
          <StaggerItem className="md:col-span-8">
            <Card
              surface="ink"
              radius="panel"
              className="flex min-h-[260px] flex-col justify-between p-7 sm:min-h-[290px] sm:p-9"
            >
              <div className="max-w-[380px]">
                <h3 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-paper sm:text-[32px]">
                  Department pages
                </h3>
                <p className="mt-3 font-sans text-base leading-relaxed text-paper/75">
                  See what each department is sharing and reusing.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <div className="h-[76px] w-[112px] rotate-[10deg] overflow-hidden rounded-[16px] shadow-card sm:h-[88px] sm:w-[132px]">
                  <ItemIllustration kind="drawing-kit" compact />
                </div>
              </div>
            </Card>
          </StaggerItem>
        </StaggerContainer>
      </section>

      {/* 4. Dark Pine Numbered Timeline */}
      <section className="radial-highlight-pine w-full bg-pine py-20 text-paper sm:py-28">
        <div className="mx-auto w-full max-w-container px-5 sm:px-8">
          <ScrollReveal>
            <h2 className="max-w-[760px] font-display text-h2 font-extrabold tracking-[-0.04em] text-paper">
              From &ldquo;I don&apos;t need this&rdquo; to &ldquo;someone&apos;s using it&rdquo;.
            </h2>
          </ScrollReveal>

          <StaggerContainer
            staggerDelay={0.12}
            className="mt-14 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4 lg:gap-8"
          >
            {HOW_IT_WORKS_STEPS.map((step) => (
              <StaggerItem key={step.number} className="flex flex-col">
                <div className="relative mb-6 flex items-center">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-persimmon"
                  />
                  <span aria-hidden="true" className="ml-2 h-px w-full bg-paper/20" />
                </div>
                <span className="font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-persimmon sm:text-[54px]">
                  {step.number}
                </span>
                <h3 className="mt-4 font-display text-2xl font-bold tracking-[-0.02em] text-paper">
                  {step.title}
                </h3>
                <p className="mt-2 font-sans text-sm leading-relaxed text-paper/75 sm:text-[15px]">
                  {step.description}
                </p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 5. Live Handover Feed (Sample data clearly marked) */}
      <section className="mx-auto w-full max-w-container px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
          <ScrollReveal className="lg:col-span-5">
            <p className="font-sans text-label font-semibold uppercase text-mute">
              Live handovers · sample
            </p>
            <h2 className="mt-3 font-display text-[clamp(36px,4.8vw,60px)] font-extrabold leading-[0.98] tracking-[-0.04em] text-ink">
              Things are moving.
            </h2>
            <p className="mt-4 max-w-[360px] font-sans text-base leading-relaxed text-mute">
              Every confirmed handover lands in the reuse log, for students and departments alike.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.12} className="lg:col-span-7">
            <ul className="divide-y divide-sand border-y border-sand/70">
              {SAMPLE_HANDOVER_FEED.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 sm:flex-nowrap"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-input shadow-sm">
                      <ItemIllustration kind={entry.illustration} compact />
                    </div>
                    <div>
                      <p className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
                        {entry.title}
                      </p>
                      <p className="font-sans text-sm text-mute">{entry.route}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pl-16 sm:pl-0">
                    <Tag variant="available">
                      <span>Reused</span>
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    </Tag>
                    <span className="min-w-[72px] text-right font-sans text-xs font-medium text-mute">
                      {entry.timeAgo}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </ScrollReveal>
        </div>
      </section>

      {/* 6. Fresh on Campus */}
      <section className="mx-auto w-full max-w-container px-5 pb-20 pt-4 sm:px-8 sm:pb-24">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-[clamp(32px,4.2vw,48px)] font-extrabold leading-none tracking-[-0.04em] text-ink">
              Fresh on campus
            </h2>
            <Link
              href="/browse"
              className="group inline-flex min-h-[44px] items-center gap-1.5 border-b border-persimmon pb-1 font-sans text-sm font-semibold text-ink transition-colors hover:text-ink/70"
            >
              <span>View all</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                aria-hidden="true"
              />
            </Link>
          </div>
        </ScrollReveal>

        <StaggerContainer staggerDelay={0.1} className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {SAMPLE_FRESH_ITEMS.map((item) => (
            <StaggerItem key={item.id} className="h-full">
              <ItemCard item={item} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* 7. Bottom CTA Banner */}
      <section className="mx-auto w-full max-w-container px-5 pb-14 sm:px-8 sm:pb-20">
        <ScrollReveal>
          <Card
            surface="ink"
            radius="panel-lg"
            className="flex flex-col items-center px-6 py-16 text-center sm:px-12 sm:py-24"
          >
            <h2 className="max-w-[700px] font-display text-[clamp(36px,5.6vw,68px)] font-extrabold leading-[0.98] tracking-[-0.04em] text-paper">
              Got something in a <span className="block text-persimmon">cupboard?</span>
            </h2>
            <p className="mt-5 max-w-[420px] font-sans text-base text-paper/75 sm:text-lg">
              List it today. Someone on campus needs it.
            </p>
            <Link
              href="/list"
              className={getButtonClasses({
                variant: 'primary',
                size: 'lg',
                className: 'mt-8',
              })}
            >
              <span>List your first item</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>
        </ScrollReveal>
      </section>
    </div>
  );
}
