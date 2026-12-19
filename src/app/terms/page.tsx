import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui';
import { siteConfig } from '@/config/site';

const PAGE_TITLE = 'Terms of use';
const PAGE_DESCRIPTION = `Plain-language terms of use and community rules for ${siteConfig.name}.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/terms' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/terms',
  },
};

export default function TermsPage() {
  return (
    <section className="mx-auto w-full max-w-[820px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Legal</p>
      <h1 className="mt-2 font-display text-[clamp(36px,5vw,58px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Terms of <span className="text-persimmon">use.</span>
      </h1>

      <Card
        surface="paper"
        radius="panel"
        className="mt-8 space-y-5 p-7 font-sans text-sm leading-relaxed text-ink sm:p-10"
      >
        <p>
          {siteConfig.name} is a campus-only sharing and reuse platform built for verified college
          students and staff. No payments or off-campus shipping take place on the platform.
        </p>
        <h2 className="font-display text-xl font-extrabold">Community expectations</h2>
        <ul className="list-disc space-y-2 pl-5 text-mute">
          <li>List only usable, safe, legal items you actually own or manage.</li>
          <li>Meet in public campus locations during daytime hours whenever possible.</li>
          <li>
            Do not share home addresses, hostel-room numbers, or private contact data in public
            listings.
          </li>
          <li>Be honest about item condition and honour approved pickup appointments.</li>
        </ul>
        <h2 className="font-display text-xl font-extrabold">Moderation</h2>
        <p className="text-mute">
          Campus admins may archive/remove unsafe listings, resolve reports, and suspend accounts
          that violate these guidelines. Every moderation action is logged in an immutable audit
          log.
        </p>
        <p className="text-mute">
          See our{' '}
          <Link href="/guidelines" className="font-semibold text-ink underline">
            Community guidelines
          </Link>{' '}
          for prohibited items, or read our{' '}
          <Link href="/privacy" className="font-semibold text-ink underline">
            Privacy notice
          </Link>
          . Questions? Email{' '}
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="font-semibold text-ink underline"
          >
            {siteConfig.supportEmail}
          </a>
          .
        </p>
      </Card>
    </section>
  );
}
