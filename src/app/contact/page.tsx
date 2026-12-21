import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, Mail, MapPin } from 'lucide-react';
import { Card, Tag } from '@/components/ui';
import { ContactForm } from '@/components/features/ContactForm';
import { siteConfig } from '@/config/site';

const PAGE_TITLE = 'Contact';
const PAGE_DESCRIPTION = `Get in touch with the ${siteConfig.name} campus team, report a problem, or find our pickup hub details.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: '/contact' },
  openGraph: {
    title: `${PAGE_TITLE} · ${siteConfig.name}`,
    description: PAGE_DESCRIPTION,
    url: '/contact',
  },
};

export default function ContactPage() {
  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <div className="max-w-[720px]">
        <Tag variant="butter">Get in touch</Tag>
        <h1 className="mt-4 font-display text-[clamp(40px,6vw,72px)] font-extrabold leading-[0.94] tracking-[-0.045em] text-ink">
          Contact <span className="text-persimmon">us.</span>
        </h1>
        <p className="mt-4 max-w-[560px] font-sans text-base leading-relaxed text-mute sm:text-lg">
          Questions about a handover, safety concern, department onboarding, or bug report? Reach
          out to the {siteConfig.name} team below.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <Card surface="pine" radius="panel" className="p-7 text-paper sm:p-8">
            <h2 className="font-display text-xl font-extrabold tracking-[-0.02em] text-paper">
              Campus details
            </h2>
            <dl className="mt-5 space-y-4 font-sans text-sm">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-persimmon" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-paper/70">
                    Support email
                  </dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${siteConfig.supportEmail}`}
                      className="font-semibold text-paper underline decoration-persimmon underline-offset-4 hover:text-butter focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
                    >
                      {siteConfig.supportEmail}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-persimmon" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-paper/70">
                    Managed by
                  </dt>
                  <dd className="mt-0.5 font-medium text-paper">{siteConfig.college}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-persimmon" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-paper/70">
                    Campus location
                  </dt>
                  <dd className="mt-0.5 text-paper/85">
                    {siteConfig.campusLocation.startsWith('http://') ||
                    siteConfig.campusLocation.startsWith('https://') ? (
                      <a
                        href={siteConfig.campusLocation}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-paper underline decoration-persimmon underline-offset-4 hover:text-butter focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
                      >
                        View on map
                      </a>
                    ) : (
                      siteConfig.campusLocation
                    )}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card surface="paper" radius="panel" className="border border-sand p-6 font-sans text-sm">
            <p className="font-semibold text-ink">Looking for quick answers?</p>
            <p className="mt-1.5 text-mute">
              Check the{' '}
              <Link href="/faq" className="font-semibold text-ink underline">
                FAQ
              </Link>
              ,{' '}
              <Link href="/safety" className="font-semibold text-ink underline">
                Safety tips
              </Link>
              , or{' '}
              <Link href="/guidelines" className="font-semibold text-ink underline">
                Community guidelines
              </Link>
              .
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
