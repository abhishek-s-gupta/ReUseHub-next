import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { FaqAccordion, type FaqItem } from '@/components/features/FaqAccordion';
import { siteConfig } from '@/config/site';

const PAGE_TITLE = 'FAQ';
const PAGE_DESCRIPTION = `Answers to common questions about listing, requesting, safety, and impact on ${siteConfig.name}.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/faq' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/faq',
  },
};

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'who-can-join',
    question: `Who can create an account on ${siteConfig.name}?`,
    answer: `Only students, faculty, and staff with a verified @${siteConfig.domain} email address can join. This keeps every exchange inside our campus community.`,
  },
  {
    id: 'is-it-free',
    question: 'Does anything cost money or involve commission?',
    answer:
      'No. Everything listed here is completely free to pass on. Paid sales, rentals, cash offers, and services are not allowed under our community guidelines.',
  },
  {
    id: 'how-handover-works',
    question: 'How does the approval and handover process work?',
    answer:
      'When you request an item, the owner sees all pending requests and approves one person. That reserves the item and declines duplicate requests. After meeting at a public campus spot, both people tap Confirm handover to record the reuse.',
  },
  {
    id: 'cancel-approved',
    question: 'What happens if I need to cancel an approved request?',
    answer:
      'Open the item page or your dashboard and choose Cancel request. If it was already approved, the item automatically returns to Available and the owner is notified so someone else can request it.',
  },
  {
    id: 'prohibited-items',
    question: 'What items cannot be listed?',
    answer:
      'Vehicles or motorised gear, medicines and prescriptions, weapons or sharp hazards, illegal or unsafe items, and cash or paid services are prohibited. Check the Community guidelines page for the full list.',
  },
  {
    id: 'wanted-board',
    question: 'What is the Wanted board used for?',
    answer:
      'If you cannot find a textbook, lab kit, or tool on Browse, post a wanted request. Other members can offer one of their available items, and you are notified automatically whenever a matching listing is posted.',
  },
  {
    id: 'ai-assist',
    question: 'How does the optional AI listing assist handle my photos?',
    answer:
      'When enabled, clicking Suggest details sends a resized copy of your cover photo solely to draft a title, category, condition, and description. Every field remains editable, AI output is not stored unless you save the listing, and you can discard suggestions with one click.',
  },
  {
    id: 'impact-numbers',
    question: 'Are the impact numbers real or estimated?',
    answer:
      'Item counts, completed handovers, and active members are exact database counts. Estimated money saved is clearly labelled "Estimate" and uses admin-editable average replacement values per category — explained in plain language on the Impact methodology page.',
  },
  {
    id: 'report-or-block',
    question: 'What should I do if a listing looks unsafe or someone makes me uncomfortable?',
    answer:
      'Use Report listing on any item page to alert campus admins, and use Block user on profiles or request cards to prevent further requests. For urgent safety issues, always contact campus security first.',
  },
  {
    id: 'delete-account',
    question: 'How can I delete my account and personal data?',
    answer:
      'Visit your Profile page and use Delete my account. Confirming removes your profile details, saved items, blocks, and notifications, and anonymises completed handovers as "Deleted member".',
  },
];

export default function FaqPage() {
  return (
    <section className="mx-auto w-full max-w-[920px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <Tag variant="butter">Questions &amp; answers</Tag>
      <h1 className="mt-4 font-display text-[clamp(40px,6vw,72px)] font-extrabold leading-[0.94] tracking-[-0.045em] text-ink">
        Frequently asked <span className="text-persimmon">questions.</span>
      </h1>
      <p className="mt-4 max-w-[600px] font-sans text-base leading-relaxed text-mute sm:text-lg">
        Quick answers on campus verification, handovers, privacy, and how {siteConfig.name} stays
        safe.
      </p>

      <div className="mt-10">
        <FaqAccordion items={FAQ_ITEMS} />
      </div>

      <Card
        surface="butter"
        radius="panel"
        className="mt-10 flex flex-col items-start justify-between gap-4 p-7 sm:flex-row sm:items-center sm:p-8"
      >
        <div>
          <h2 className="font-display text-xl font-extrabold text-ink">Still have a question?</h2>
          <p className="mt-1 font-sans text-sm text-ink/85">
            Drop us a note via the contact form or email{' '}
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="font-semibold text-ink underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {siteConfig.supportEmail}
            </a>
            .
          </p>
        </div>
        <Link href="/contact" className={getButtonClasses({ variant: 'dark', size: 'md' })}>
          Contact us
        </Link>
      </Card>
    </section>
  );
}
