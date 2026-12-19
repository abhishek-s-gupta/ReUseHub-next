import { describe, expect, it } from 'vitest';
import sitemap from '@/app/sitemap';
import {
  getActiveSocialLinks,
  PROHIBITED_ITEMS,
  REPORT_REASON_CATEGORIES,
  shouldShowWhatsAppFloatingButton,
  siteConfig,
} from '@/config/site';

describe('siteConfig & brand helpers', () => {
  it('exports required brand fields from a single config source', () => {
    expect(siteConfig.name).toBeTruthy();
    expect(siteConfig.shortName).toBeTruthy();
    expect(siteConfig.tagline).toBeTruthy();
    expect(siteConfig.description).toBeTruthy();
    expect(siteConfig.domain).toBeTruthy();
    expect(siteConfig.supportEmail).toContain('@');
    expect(siteConfig.college).toBeTruthy();
    expect(siteConfig.campusLocation).toBeTruthy();
  });

  it('renders only social links that are actually configured', () => {
    expect(getActiveSocialLinks({})).toEqual([]);
    const active = getActiveSocialLinks({
      instagram: 'https://instagram.com/campusreuse',
      github: 'https://github.com/campusreuse',
    });
    expect(active.map((l) => l.key)).toEqual(['instagram', 'github']);
  });

  it('hides the optional WhatsApp floating button unless flag and invite URL are both set', () => {
    expect(
      shouldShowWhatsAppFloatingButton(
        { whatsappCommunityButton: false, feedbackWidget: true },
        {},
      ),
    ).toBe(false);
    expect(
      shouldShowWhatsAppFloatingButton({ whatsappCommunityButton: true, feedbackWidget: true }, {}),
    ).toBe(false);
    expect(
      shouldShowWhatsAppFloatingButton(
        { whatsappCommunityButton: false, feedbackWidget: true },
        { whatsappCommunity: 'https://chat.whatsapp.com/example' },
      ),
    ).toBe(false);
    expect(
      shouldShowWhatsAppFloatingButton(
        { whatsappCommunityButton: true, feedbackWidget: true },
        { whatsappCommunity: 'https://chat.whatsapp.com/example' },
      ),
    ).toBe(true);
  });

  it('shares prohibited item categories between guidelines and report flow', () => {
    const ids = PROHIBITED_ITEMS.map((item) => item.id);
    expect(ids).toEqual(['vehicles', 'medicines', 'weapons', 'illegal', 'cash_services']);

    for (const item of PROHIBITED_ITEMS) {
      expect(REPORT_REASON_CATEGORIES.some((cat) => cat.value === item.label)).toBe(true);
    }
  });

  it('includes all Phase 19 public site pages in the sitemap', () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const path of [
      '/browse',
      '/wanted',
      '/impact',
      '/impact/method',
      '/how-it-works',
      '/safety',
      '/faq',
      '/contact',
      '/guidelines',
      '/privacy',
      '/terms',
    ]) {
      expect(urls.some((u) => u.endsWith(path))).toBe(true);
    }
  });
});
