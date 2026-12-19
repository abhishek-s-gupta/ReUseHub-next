/**
 * Phase 1 local constants for the landing page ONLY.
 * Real database records via Supabase replace these starting in Phase 2.
 */

export type ItemIllustrationKind = 'drawing-kit' | 'arduino' | 'calculator' | 'textbooks';

export type SampleItemStatus = 'Available' | 'Pending';

export interface SampleLandingItem {
  id: string;
  department: string;
  title: string;
  summary: string;
  status: SampleItemStatus;
  illustration: ItemIllustrationKind;
  pickupSpot: string;
}

export interface SampleHandoverEntry {
  id: string;
  title: string;
  route: string;
  timeAgo: string;
  illustration: ItemIllustrationKind;
}

export interface TimelineStep {
  number: string;
  title: string;
  description: string;
}

export interface HeroCollageItem {
  id: string;
  caption: string;
  illustration: ItemIllustrationKind;
  rotationDeg: number;
  floatDuration: number;
  floatOffset: number;
}

export const PHASE_1_SAMPLE_NOTICE =
  'Phase 1 local sample data — Supabase replaces this in Phase 2.';

export const MARQUEE_CATEGORIES: readonly string[] = [
  'Lab kits',
  'Textbooks',
  'Drawing tools',
  'Electronics',
  'Project materials',
  'Calculators',
  'Workshop tools',
];

export const HERO_COLLAGE_ITEMS: readonly HeroCollageItem[] = [
  {
    id: 'drawing-kit',
    caption: 'Drawing kit',
    illustration: 'drawing-kit',
    rotationDeg: -5,
    floatDuration: 7.4,
    floatOffset: 12,
  },
  {
    id: 'arduino-set',
    caption: 'Arduino set',
    illustration: 'arduino',
    rotationDeg: 3.5,
    floatDuration: 8.1,
    floatOffset: 16,
  },
  {
    id: 'calculator',
    caption: 'Calculator',
    illustration: 'calculator',
    rotationDeg: -2,
    floatDuration: 7.0,
    floatOffset: 14,
  },
];

export const HOW_IT_WORKS_STEPS: readonly TimelineStep[] = [
  {
    number: '01',
    title: 'List',
    description: 'Photo, condition, pickup spot. Under a minute.',
  },
  {
    number: '02',
    title: 'Discover',
    description: 'Filter by category, department and distance.',
  },
  {
    number: '03',
    title: 'Approve',
    description: 'Owners pick who gets it. No chasing.',
  },
  {
    number: '04',
    title: 'Hand over',
    description: 'Meet, confirm, and the reuse is recorded.',
  },
];

export const SAMPLE_HANDOVER_FEED: readonly SampleHandoverEntry[] = [
  {
    id: 'handover-drawing-kit',
    title: 'Drawing kit',
    route: 'Mechanical → SE Mech',
    timeAgo: '2 min ago',
    illustration: 'drawing-kit',
  },
  {
    id: 'handover-textbook-bundle',
    title: 'Textbook bundle',
    route: 'Library → TE IT',
    timeAgo: '1 hr ago',
    illustration: 'textbooks',
  },
  {
    id: 'handover-calculator',
    title: 'Calculator',
    route: 'FY Comp → FY EXTC',
    timeAgo: 'Yesterday',
    illustration: 'calculator',
  },
];

export const SAMPLE_FRESH_ITEMS: readonly SampleLandingItem[] = [
  {
    id: 'engineering-drawing-kit',
    department: 'Mechanical',
    title: 'Engineering drawing kit',
    summary: 'Good · Pickup on campus',
    status: 'Available',
    illustration: 'drawing-kit',
    pickupSpot: 'Block A, Drafting Hall',
  },
  {
    id: 'arduino-starter-set',
    department: 'ECS',
    title: 'Arduino starter set',
    summary: 'Complete · Pickup on campus',
    status: 'Pending',
    illustration: 'arduino',
    pickupSpot: 'Block C, Lab 2',
  },
  {
    id: 'sem-3-textbook-bundle',
    department: 'Library',
    title: 'Sem 3 textbook bundle',
    summary: '4 books · Pickup on campus',
    status: 'Available',
    illustration: 'textbooks',
    pickupSpot: 'Central Library Desk',
  },
];
