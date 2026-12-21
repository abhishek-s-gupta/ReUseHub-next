import type { Metadata } from 'next';
import Link from 'next/link';
import { EyeOff, Flag, MapPin, ShieldCheck, Sun, UserX } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { siteConfig } from '@/config/site';

const PAGE_TITLE = 'Safety tips';
const PAGE_DESCRIPTION = `Public campus pickup tips, what not to share, and how to report unsafe listings or behaviour on ${siteConfig.name}.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/safety' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/safety',
  },
};

const PICKUP_TIPS = [
  {
    icon: MapPin,
    title: 'Meet in public campus spots',
    body: 'Pick busy, well-known places like the library desk, main canteen plaza, department offices, or lab block lobbies.',
  },
  {
    icon: Sun,
    title: 'Meet during daytime hours',
    body: 'Schedule handovers between classes or during library hours when staff and students are around.',
  },
  {
    icon: ShieldCheck,
    title: 'Inspect before confirming',
    body: 'Check the item matches the listing description and works as expected before tapping Confirm handover.',
  },
] as const;

const NEVER_SHARE = [
  'Your home street address, flat number, or family contact details.',
  'Hostel block and room numbers inside public titles, descriptions, or pickup notes.',
  'Passwords, OTPs, bank/UPI details, or ID card numbers — every handover is free.',
  'Photos showing faces, student ID cards, or private personal papers in the background.',
] as const;

export default function SafetyPage() {
  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <div className="max-w-[760px]">
        <Tag variant="butter">Safety first</Tag>
        <h1 className="mt-4 font-display text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.94] tracking-[-0.045em] text-ink">
          Safe campus <span className="text-persimmon">handovers.</span>
        </h1>
        <p className="mt-4 max-w-[600px] font-sans text-base leading-relaxed text-mute sm:text-lg">
          {siteConfig.name} is limited to verified @{siteConfig.domain} accounts, and a few simple
          habits keep every exchange comfortable and trustworthy.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PICKUP_TIPS.map((tip) => {
          const Icon = tip.icon;
          return (
            <Card key={tip.title} surface="paper" radius="panel" className="border border-sand p-7">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-butter text-ink">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-extrabold tracking-[-0.02em] text-ink">
                {tip.title}
              </h2>
              <p className="mt-2 font-sans text-sm leading-relaxed text-mute">{tip.body}</p>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card
          surface="paper"
          radius="panel"
          className="border border-sand p-7 sm:p-9 lg:col-span-7"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper">
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
              What not to share
            </h2>
          </div>
          <ul className="mt-5 space-y-3 font-sans text-sm leading-relaxed text-ink">
            {NEVER_SHARE.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 h-2 w-2 shrink-0 rounded-full bg-persimmon"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card surface="pine" radius="panel" className="p-7 text-paper sm:p-9 lg:col-span-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-persimmon text-ink">
              <Flag className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-paper">
              How to report or block
            </h2>
          </div>
          <ul className="mt-5 space-y-3 font-sans text-sm leading-relaxed text-paper/85">
            <li>
              Click <strong>Report listing</strong> on any item page and choose a category (for
              example prohibited items or private address shared).
            </li>
            <li className="flex items-start gap-2">
              <UserX className="mt-0.5 h-4 w-4 shrink-0 text-butter" aria-hidden="true" />
              <span>
                Use <strong>Block user</strong> on a profile or request card to stop someone from
                requesting your items.
              </span>
            </li>
            <li>
              Campus admins review reports and keep an immutable audit log of every moderation
              decision.
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/guidelines"
              className={getButtonClasses({
                variant: 'primary',
                size: 'sm',
                className: 'focus-visible:outline-butter',
              })}
            >
              Read guidelines
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center rounded-pill border border-paper/45 px-4 font-sans text-sm font-semibold text-paper transition-colors hover:bg-paper/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
            >
              Contact admins
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
