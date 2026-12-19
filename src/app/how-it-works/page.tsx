import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { siteConfig } from '@/config/site';
import type { ItemIllustrationKind } from '@/lib/data/sample-landing';

const PAGE_TITLE = 'How it works';
const PAGE_DESCRIPTION = `Four simple steps to list, discover, request, and hand over usable campus items on ${siteConfig.name}.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/how-it-works' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/how-it-works',
  },
};

const STEPS: readonly {
  number: string;
  title: string;
  summary: string;
  detail: string;
  illustration: ItemIllustrationKind;
}[] = [
  {
    number: '01',
    title: 'List what you are done with',
    summary: 'Add up to 4 clear photos, choose a category, condition, and public pickup spot.',
    detail:
      'Optional AI assist can draft details from your cover photo, and a live preview shows exactly how classmates will see your listing.',
    illustration: 'drawing-kit',
  },
  {
    number: '02',
    title: 'Campus members discover it',
    summary: 'Verified students and staff search by keyword, department, category, or condition.',
    detail:
      'Need something specific that is not listed yet? Post it on the Wanted board and we will notify you if a matching item arrives.',
    illustration: 'arduino',
  },
  {
    number: '03',
    title: 'Request and approve fairly',
    summary: 'Send one short message per item. Owners review requests and pick who gets it.',
    detail:
      'Approving one request automatically reserves the item, declines pending duplicates, and notifies everyone involved.',
    illustration: 'calculator',
  },
  {
    number: '04',
    title: 'Meet on campus and confirm',
    summary: 'Hand over the item at a public campus spot and tap Confirm handover on both sides.',
    detail:
      'Once both people confirm, the item moves to the reuse log, campus impact numbers update, and you can share quick private feedback.',
    illustration: 'textbooks',
  },
];

export default function HowItWorksPage() {
  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <div className="max-w-[760px]">
        <Tag variant="butter">4-step flow</Tag>
        <h1 className="mt-4 font-display text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.94] tracking-[-0.045em] text-ink">
          How {siteConfig.name} <span className="text-persimmon">works.</span>
        </h1>
        <p className="mt-4 max-w-[580px] font-sans text-base leading-relaxed text-mute sm:text-lg">
          {siteConfig.shortDescription} No payments, no shipping labels, and no mystery DMs.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {STEPS.map((step) => (
          <Card
            key={step.number}
            surface="paper"
            radius="panel"
            className="flex flex-col overflow-hidden border border-sand"
          >
            <div className="h-[180px] w-full p-4 pb-0">
              <div className="h-full w-full overflow-hidden rounded-[20px]">
                <ItemIllustration kind={step.illustration} />
              </div>
            </div>
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-persimmon font-display text-sm font-extrabold text-ink">
                  {step.number}
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
                  {step.title}
                </h2>
              </div>
              <p className="mt-3 font-sans text-base font-medium leading-relaxed text-ink">
                {step.summary}
              </p>
              <p className="mt-2 font-sans text-sm leading-relaxed text-mute">{step.detail}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card
        surface="pine"
        radius="panel"
        className="mt-12 flex flex-col items-start justify-between gap-6 p-7 text-paper sm:flex-row sm:items-center sm:p-10"
      >
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-paper sm:text-3xl">
            Ready to pass something on?
          </h2>
          <p className="mt-2 font-sans text-sm text-paper/80 sm:text-base">
            {siteConfig.campusNote} Your first listing takes under two minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/list"
            className={getButtonClasses({
              variant: 'primary',
              size: 'lg',
              className: 'focus-visible:outline-butter',
            })}
          >
            <span>List an item</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/browse"
            className="inline-flex min-h-[48px] items-center justify-center rounded-pill border border-paper/45 px-7 py-3 font-sans text-base font-semibold text-paper transition-colors hover:bg-paper/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
          >
            Browse items
          </Link>
        </div>
      </Card>
    </section>
  );
}
