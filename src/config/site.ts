export interface SocialLinks {
  instagram?: string;
  whatsappCommunity?: string;
  linkedin?: string;
  github?: string;
}

export interface SiteFeatures {
  /** Show the floating "Join campus WhatsApp community" button when a real invite link is set. */
  whatsappCommunityButton: boolean;
  /** Show the floating in-app feedback button. */
  feedbackWidget: boolean;
}

export interface ProhibitedItemCategory {
  id: 'vehicles' | 'medicines' | 'weapons' | 'illegal' | 'cash_services';
  label: string;
  summary: string;
}

export const OPEN_FEEDBACK_EVENT = 'reusehub:open-feedback';

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
const rawDomain = process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN?.trim() || 'college.edu';
const rawSupportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || `support@${rawDomain}`;

function optionalUrl(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return undefined;
}

export const siteConfig = {
  name: 'ReUseHub',
  shortName: 'reusehub',
  tagline: 'Reuse everything on campus',
  description:
    'A campus-only platform where lab kits, books, tools and project materials move from the people who are done with them to the people who need them.',
  shortDescription:
    'Campus-only reuse for lab kits, books, tools and project materials with every handover recorded.',
  theme: 'Digital Empowerment for All',
  domain: rawDomain,
  url: rawSiteUrl,
  supportEmail: rawSupportEmail,
  college: process.env.NEXT_PUBLIC_COLLEGE_NAME?.trim() || 'Campus Reuse Collective · IDEA Lab-1',
  campusLocation:
    process.env.NEXT_PUBLIC_CAMPUS_LOCATION?.trim() || 'Central Library Desk & Main Canteen Plaza',
  campusNote: 'Campus only. Free.',
  social: {
    instagram: optionalUrl(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
    whatsappCommunity: optionalUrl(process.env.NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL),
    linkedin: optionalUrl(process.env.NEXT_PUBLIC_LINKEDIN_URL),
    github: optionalUrl(process.env.NEXT_PUBLIC_GITHUB_URL),
  } satisfies SocialLinks,
  features: {
    whatsappCommunityButton: process.env.NEXT_PUBLIC_SHOW_WHATSAPP_BUTTON === 'true',
    feedbackWidget: true,
  } satisfies SiteFeatures,
} as const;

export interface ActiveSocialLink {
  key: keyof SocialLinks;
  label: string;
  href: string;
}

const SOCIAL_LABELS: Record<keyof SocialLinks, string> = {
  instagram: 'Instagram',
  whatsappCommunity: 'WhatsApp Community',
  linkedin: 'LinkedIn',
  github: 'GitHub',
};

/** Returns only configured social links so no empty or placeholder icons ever render. */
export function getActiveSocialLinks(social: SocialLinks = siteConfig.social): ActiveSocialLink[] {
  const keys: Array<keyof SocialLinks> = ['instagram', 'whatsappCommunity', 'linkedin', 'github'];
  return keys.flatMap((key) => {
    const href = social[key];
    return href ? [{ key, label: SOCIAL_LABELS[key], href }] : [];
  });
}

export const PROHIBITED_ITEMS: readonly ProhibitedItemCategory[] = [
  {
    id: 'vehicles',
    label: 'Vehicles & motorised gear',
    summary: 'No bicycles with engines, scooters, motorbikes, cars, or automotive fuel/parts.',
  },
  {
    id: 'medicines',
    label: 'Medicines & prescriptions',
    summary: 'No prescription drugs, over-the-counter medicines, supplements, or medical syringes.',
  },
  {
    id: 'weapons',
    label: 'Weapons & sharp hazards',
    summary:
      'No knives, blades outside sealed lab kits, explosives, fireworks, or replica weapons.',
  },
  {
    id: 'illegal',
    label: 'Illegal or unsafe items',
    summary:
      'No alcohol, tobacco, vapes, stolen property, hazardous chemicals, or broken mains-voltage gear.',
  },
  {
    id: 'cash_services',
    label: 'Cash, paid sales, or services',
    summary:
      'No cash offers, paid rentals, tutoring gigs, assignment writing, or off-campus shipping.',
  },
] as const;

export const ALLOWED_ITEMS_EXAMPLES: readonly string[] = [
  'Arduino boards, breadboards, sensors, and verified low-voltage lab kits',
  'Semester textbooks, reference manuals, lab notebooks (unused), and notes',
  'Drawing kits, set squares, drafting tubes, rulers, and scientific calculators',
  'Clean project enclosures, 3D-printing filaments, cables, and chargers',
  'Workshop goggles, lab coats, bags, desk lamps, and stationery bundles',
] as const;

export const REPORT_REASON_CATEGORIES: readonly { value: string; label: string }[] = [
  ...PROHIBITED_ITEMS.map((item) => ({
    value: item.label,
    label: `Prohibited: ${item.label}`,
  })),
  { value: 'Misleading details', label: 'Misleading details or wrong condition' },
  { value: 'Private address shared', label: 'Home or hostel-room address shared' },
  { value: 'Spam or duplicate', label: 'Spam or duplicate listing' },
  { value: 'Unsafe behaviour', label: 'Unsafe meetup or harassment' },
  { value: 'Other', label: 'Other guideline issue' },
] as const;

export function shouldShowWhatsAppFloatingButton(
  features: SiteFeatures = siteConfig.features,
  social: SocialLinks = siteConfig.social,
): boolean {
  return Boolean(features.whatsappCommunityButton && social.whatsappCommunity);
}
