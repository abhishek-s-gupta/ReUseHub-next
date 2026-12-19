import { MessageCircle } from 'lucide-react';
import { shouldShowWhatsAppFloatingButton, siteConfig } from '@/config/site';

export function WhatsAppCommunityButton() {
  if (!shouldShowWhatsAppFloatingButton() || !siteConfig.social.whatsappCommunity) {
    return null;
  }

  return (
    <a
      href={siteConfig.social.whatsappCommunity}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Join campus WhatsApp community"
      className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-pill border border-paper/25 bg-pine px-4 font-sans text-xs font-semibold text-paper shadow-soft transition-colors hover:bg-pine/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:ring-2 focus-visible:ring-paper"
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">Join campus WhatsApp community</span>
      <span className="sm:hidden">WhatsApp</span>
    </a>
  );
}
