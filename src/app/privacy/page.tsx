import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui';
import { siteConfig } from '@/config/site';

const PAGE_TITLE = 'Privacy notice';
const PAGE_DESCRIPTION = `What data ${siteConfig.name} stores, who can see it, and how to delete your account.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/privacy' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <section className="mx-auto w-full max-w-[820px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Privacy</p>
      <h1 className="mt-2 font-display text-[clamp(36px,5vw,58px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Privacy <span className="text-persimmon">notice.</span>
      </h1>

      <Card
        surface="paper"
        radius="panel"
        className="mt-8 space-y-5 p-7 font-sans text-sm leading-relaxed text-ink sm:p-10"
      >
        <h2 className="font-display text-xl font-extrabold">What we store</h2>
        <ul className="list-disc space-y-2 pl-5 text-mute">
          <li>Your college email, display name, department, and optional profile avatar.</li>
          <li>
            Items you list, uploaded item photos, wanted posts, requests, offers, and handover
            confirmations.
          </li>
          <li>
            Anonymous event counters (<code>signup</code>, <code>item_listed</code>,{' '}
            <code>request_made</code>, <code>handover_completed</code>) with{' '}
            <strong>no personal data</strong>.
          </li>
        </ul>

        <h2 className="font-display text-xl font-extrabold">Who can see it</h2>
        <ul className="list-disc space-y-2 pl-5 text-mute">
          <li>
            Signed-in campus members can view non-archived listings, open wanted posts, and display
            names.
          </li>
          <li>Request messages are visible only to the requester, item owner, and admins.</li>
          <li>
            Post-handover feedback comments are private — only the author and campus admins can read
            them.
          </li>
          <li>
            AI listing suggestions (when enabled) do not persist beyond the fields you choose to
            save.
          </li>
        </ul>

        <h2 className="font-display text-xl font-extrabold">Deleting your account</h2>
        <p className="text-mute">
          Visit your{' '}
          <Link href="/profile" className="font-semibold text-ink underline">
            Profile page
          </Link>{' '}
          and click <strong>Delete my account</strong>. This removes your saved items,
          notifications, blocks, and profile details, and anonymises completed handovers as{' '}
          <strong>Deleted member</strong>.
        </p>
        <p className="text-mute">
          Questions about privacy on {siteConfig.name}? Email{' '}
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="font-semibold text-ink underline"
          >
            {siteConfig.supportEmail}
          </a>{' '}
          or reach out via{' '}
          <Link href="/contact" className="font-semibold text-ink underline">
            Contact
          </Link>
          .
        </p>
      </Card>
    </section>
  );
}
