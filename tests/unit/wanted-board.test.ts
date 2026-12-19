import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildWantedPostHrefFromQuery,
  createWantedOfferSchema,
  createWantedPostSchema,
  formatOfferStatusBadge,
  formatWantedStatusBadge,
  sanitizeWantedSearch,
} from '@/lib/validators/wanted';
import { formatNotification } from '@/lib/utils/notifications';

const WANTED_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const ITEM_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

describe('Wanted board Zod validators & helpers', () => {
  it('validates wanted post creation schema', () => {
    expect(
      createWantedPostSchema.safeParse({
        title: 'Casio Scientific Calculator',
        description: 'Needed for mid-semester exam.',
        categoryId: '6',
        neededBy: '2026-12-30',
      }).success,
    ).toBe(true);

    expect(createWantedPostSchema.safeParse({ title: 'ab' }).success).toBe(false);
    expect(createWantedPostSchema.safeParse({ title: 'x'.repeat(81) }).success).toBe(false);
    expect(
      createWantedPostSchema.safeParse({ title: 'Valid title', neededBy: 'not-a-date' }).success,
    ).toBe(false);
  });

  it('requires either an item or a message when submitting an offer', () => {
    expect(
      createWantedOfferSchema.safeParse({
        wantedId: WANTED_ID,
        itemId: '',
        message: '   ',
      }).success,
    ).toBe(false);

    expect(
      createWantedOfferSchema.safeParse({
        wantedId: WANTED_ID,
        itemId: ITEM_ID,
      }).success,
    ).toBe(true);

    expect(
      createWantedOfferSchema.safeParse({
        wantedId: WANTED_ID,
        message: 'I have a spare unit in the hostel.',
      }).success,
    ).toBe(true);
  });

  it('builds pre-filled /wanted/new URLs from Browse search queries', () => {
    expect(buildWantedPostHrefFromQuery('')).toBe('/wanted/new');
    expect(buildWantedPostHrefFromQuery('  Arduino Uno  ')).toBe('/wanted/new?q=Arduino%20Uno');
  });

  it('formats status badges and sanitizes search input', () => {
    expect(formatWantedStatusBadge('open').label).toBe('Open');
    expect(formatWantedStatusBadge('fulfilled').label).toBe('Fulfilled');
    expect(formatWantedStatusBadge('closed').label).toBe('Closed');
    expect(formatOfferStatusBadge('pending').label).toBe('Pending');
    expect(formatOfferStatusBadge('accepted').label).toBe('Accepted');
    expect(sanitizeWantedSearch('oscilloscope,%(lab)')).toBe('oscilloscope lab');
  });

  it('formats match, wanted_offer_accepted, and wanted_offer_declined notifications', () => {
    const matchNotif = formatNotification('match', {
      item_id: ITEM_ID,
      item_title: 'Arduino Uno Kit',
      wanted_title: 'Need Arduino for Sem 3',
    });
    expect(matchNotif.type).toBe('match');
    expect(matchNotif.accent).toBe('butter');
    expect(matchNotif.href).toBe(`/items/${ITEM_ID}`);

    const accepted = formatNotification('wanted_offer_accepted', {
      item_id: ITEM_ID,
      wanted_id: WANTED_ID,
      title: 'Need Arduino',
    });
    expect(accepted.href).toBe(`/items/${ITEM_ID}`);
    expect(accepted.accent).toBe('available');

    const declined = formatNotification('wanted_offer_declined', {
      wanted_id: WANTED_ID,
      title: 'Need Arduino',
    });
    expect(declined.href).toBe(`/wanted/${WANTED_ID}`);
  });
});

describe('Phase 14 accept-bridge & match trigger SQL audit', () => {
  const sql = fs.readFileSync(
    path.join(
      process.cwd(),
      'supabase',
      'migrations',
      '202612190012_wanted_accept_bridge_and_match.sql',
    ),
    'utf8',
  );

  it('locks wanted_posts, wanted_offers, and items and bridges into requests + handovers', () => {
    expect(sql).toMatch(/for update/i);
    expect(sql).toMatch(/insert into public\.requests/i);
    expect(sql).toMatch(/insert into public\.handovers/i);
    expect(sql).toMatch(/set status = 'reserved'/i);
    expect(sql).toMatch(/set status = 'fulfilled'/i);
    expect(sql).toMatch(/revoke execute on function public\.accept_wanted_offer/i);
  });

  it('creates an AFTER INSERT trigger on items emitting type=match notifications', () => {
    expect(sql).toMatch(/create trigger trg_notify_wanted_matches/i);
    expect(sql).toMatch(/'match'/);
    expect(sql).toMatch(/to_tsvector\('english'/i);
    expect(sql).toMatch(/plainto_tsquery\('english'/i);
  });

  it('hardens against item_id swap, reserved/archived offers, expired decisions, and suspended authors (0013)', () => {
    const hardening = fs.readFileSync(
      path.join(process.cwd(), 'supabase', 'migrations', '202612190013_wanted_hardening.sql'),
      'utf8',
    );
    expect(hardening).toMatch(/i\.status = 'available'/i);
    expect(hardening).toMatch(/new\.item_id is distinct from old\.item_id/i);
    expect(hardening).toMatch(/interval '31 days'/i);
    expect(hardening).toMatch(/v_item\.owner_id = v_post\.author_id/i);
    expect(hardening).toMatch(/is_suspended = true/i);
  });
});
