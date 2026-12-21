import Link from 'next/link';
import { Github, Instagram, Linkedin, Mail, MapPin, MessageCircle } from 'lucide-react';
import { getActiveSocialLinks, siteConfig, type SocialLinks } from '@/config/site';
import { ReportProblemButton } from './ReportProblemButton';

const EXPLORE_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/browse', label: 'Browse' },
  { href: '/list', label: 'List an item' },
  { href: '/wanted', label: 'Wanted board' },
  { href: '/impact', label: 'Impact' },
] as const;

const HELP_LINKS = [
  { href: '/how-it-works', label: 'How it works' },
  { href: '/safety', label: 'Safety tips' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
] as const;

const LEGAL_LINKS = [
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/guidelines', label: 'Community guidelines' },
] as const;

function SocialIcon({ name }: { name: keyof SocialLinks }) {
  switch (name) {
    case 'instagram':
      return <Instagram className="h-4 w-4" aria-hidden="true" />;
    case 'whatsappCommunity':
      return <MessageCircle className="h-4 w-4" aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className="h-4 w-4" aria-hidden="true" />;
    case 'github':
      return <Github className="h-4 w-4" aria-hidden="true" />;
  }
}

export function Footer() {
  const socialLinks = getActiveSocialLinks();

  return (
    <footer className="w-full overflow-hidden border-t border-paper/10 bg-ink pb-20 pt-14 text-bone sm:pb-10 sm:pt-16">
      <div className="mx-auto w-full max-w-container px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand column */}
          <div className="lg:col-span-3">
            <Link
              href="/"
              aria-label={`${siteConfig.name} home`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-pill pr-2 font-display text-[22px] font-extrabold tracking-[-0.04em] text-paper transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
            >
              <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-persimmon" />
              <span>{siteConfig.shortName}</span>
            </Link>
            <p className="mt-3 max-w-[320px] font-sans text-sm leading-relaxed text-bone/80">
              {siteConfig.shortDescription}
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-pill border border-paper/15 bg-paper/5 px-3 py-1 font-sans text-xs font-semibold text-butter">
              {siteConfig.campusNote}
            </p>

            {socialLinks.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {socialLinks.map((social) => (
                  <a
                    key={social.key}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${siteConfig.name} on ${social.label}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-paper/20 bg-paper/5 text-bone transition-colors hover:border-persimmon hover:bg-persimmon hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
                  >
                    <SocialIcon name={social.key} />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {/* Explore column */}
          <nav aria-label="Explore" className="lg:col-span-2">
            <h2 className="font-sans text-label font-semibold uppercase tracking-[0.08em] text-persimmon">
              Explore
            </h2>
            <ul className="mt-3 flex flex-col">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="footer-link inline-flex min-h-[44px] items-center font-sans text-sm text-bone/90 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Help column */}
          <nav aria-label="Help" className="lg:col-span-2">
            <h2 className="font-sans text-label font-semibold uppercase tracking-[0.08em] text-persimmon">
              Help
            </h2>
            <ul className="mt-3 flex flex-col">
              {HELP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="footer-link inline-flex min-h-[44px] items-center font-sans text-sm text-bone/90 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Legal column */}
          <nav aria-label="Legal" className="lg:col-span-2">
            <h2 className="font-sans text-label font-semibold uppercase tracking-[0.08em] text-persimmon">
              Legal
            </h2>
            <ul className="mt-3 flex flex-col">
              {LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="footer-link inline-flex min-h-[44px] items-center font-sans text-sm text-bone/90 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact column */}
          <div className="lg:col-span-3">
            <h2 className="font-sans text-label font-semibold uppercase tracking-[0.08em] text-persimmon">
              Contact
            </h2>
            <div className="mt-3 flex flex-col gap-1 font-sans text-sm text-bone/90">
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="footer-link inline-flex min-h-[44px] w-fit max-w-full items-center gap-2 text-bone/90 transition-colors [overflow-wrap:anywhere] hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
              >
                <Mail className="h-4 w-4 shrink-0 text-persimmon" aria-hidden="true" />
                <span>{siteConfig.supportEmail}</span>
              </a>
              <p className="mt-1 font-semibold text-paper">{siteConfig.college}</p>
              {siteConfig.campusLocation.startsWith('http://') ||
              siteConfig.campusLocation.startsWith('https://') ? (
                <a
                  href={siteConfig.campusLocation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link inline-flex min-h-[44px] w-fit items-center gap-2 text-xs text-bone/85 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-persimmon" aria-hidden="true" />
                  <span>View on map</span>
                </a>
              ) : (
                <p className="flex items-start gap-2 text-xs leading-relaxed text-bone/75">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-persimmon"
                    aria-hidden="true"
                  />
                  <span>{siteConfig.campusLocation}</span>
                </p>
              )}
              <div className="mt-1">
                <ReportProblemButton />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-paper/10 pt-5 font-sans text-xs text-bone/75 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {siteConfig.name} · {siteConfig.theme}
          </p>
          <p>Built for campus, by students.</p>
        </div>
      </div>

      {/* Large faint editorial wordmark */}
      <div className="mx-auto mt-6 w-full max-w-[1440px] px-4 sm:px-8">
        <div
          aria-hidden="true"
          className="select-none text-center font-display text-[clamp(58px,19.5vw,270px)] font-extrabold leading-[0.82] tracking-[-0.055em] text-paper/[0.06]"
        >
          {siteConfig.shortName}
        </div>
      </div>
    </footer>
  );
}
