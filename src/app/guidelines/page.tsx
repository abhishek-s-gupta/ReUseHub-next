import type { Metadata } from 'next';
import Link from 'next/link';
import { Ban, CheckCircle2, Flag } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { ALLOWED_ITEMS_EXAMPLES, PROHIBITED_ITEMS, siteConfig } from '@/config/site';

const PAGE_TITLE = 'Community guidelines';
const PAGE_DESCRIPTION = `What can and cannot be listed on ${siteConfig.name} — including prohibited categories and reporting rules.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/guidelines' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/guidelines',
  },
};

export default function GuidelinesPage() {
  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <div className="max-w-[760px]">
        <Tag variant="butter">Rules of the commons</Tag>
        <h1 className="mt-4 font-display text-[clamp(40px,6vw,72px)] font-extrabold leading-[0.94] tracking-[-0.045em] text-ink">
          Community <span className="text-persimmon">guidelines.</span>
        </h1>
        <p className="mt-4 max-w-[600px] font-sans text-base leading-relaxed text-mute sm:text-lg">
          {siteConfig.name} works when every listing is useful, safe, and free. The prohibited
          categories below also appear directly on the listing form and inside the report flow.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Allowed */}
        <Card
          surface="paper"
          radius="panel"
          className="border border-sand p-7 sm:p-9 lg:col-span-5"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-pine text-paper">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
              What can be listed
            </h2>
          </div>
          <ul className="mt-6 space-y-3.5 font-sans text-sm leading-relaxed text-ink">
            {ALLOWED_ITEMS_EXAMPLES.map((example) => (
              <li key={example} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
                <span>{example}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-input bg-bone p-4 font-sans text-xs leading-relaxed text-mute">
            Items must be owned by you (or managed by your department/lab), clean, accurately
            described, and safe to inspect in person.
          </p>
        </Card>

        {/* Prohibited */}
        <Card
          surface="paper"
          radius="panel"
          className="border border-sand p-7 sm:p-9 lg:col-span-7"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-persimmon text-ink">
              <Ban className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
              Prohibited items
            </h2>
          </div>

          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PROHIBITED_ITEMS.map((item) => (
              <li
                key={item.id}
                className="rounded-card border border-sand bg-bone/60 p-5 font-sans"
              >
                <p className="font-display text-base font-extrabold text-ink">{item.label}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-mute">{item.summary}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card
        surface="ink"
        radius="panel"
        className="mt-8 flex flex-col items-start justify-between gap-6 p-7 text-paper sm:flex-row sm:items-center sm:p-10"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-persimmon text-ink">
            <Flag className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold text-paper sm:text-2xl">
              Spot something that does not belong?
            </h2>
            <p className="mt-1 font-sans text-sm text-bone/80">
              Use Report listing on any item page and pick the matching prohibited category.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/safety"
            className={getButtonClasses({
              variant: 'primary',
              size: 'md',
              className: 'focus-visible:outline-butter',
            })}
          >
            Safety tips
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-[44px] items-center rounded-pill border border-paper/45 px-5 font-sans text-sm font-semibold text-paper transition-colors hover:bg-paper/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
          >
            Terms of use
          </Link>
        </div>
      </Card>
    </section>
  );
}
