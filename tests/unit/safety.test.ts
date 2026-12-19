import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  blockUserSchema,
  handoverFeedbackSchema,
  hasPrivateAddressRisk,
  reportUserSchema,
} from '@/lib/validators/safety';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const HANDOVER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('Phase 16 trust, safety & feedback validators', () => {
  it('detects home and hostel-room addresses in pickup free-text', () => {
    expect(hasPrivateAddressRisk('Hostel room 204')).toBe(true);
    expect(hasPrivateAddressRisk('Room no. 12, Wing B')).toBe(true);
    expect(hasPrivateAddressRisk('Flat 4B near campus')).toBe(true);
    expect(hasPrivateAddressRisk('My home address is 5th cross')).toBe(true);
    expect(hasPrivateAddressRisk('Central Library Desk')).toBe(false);
    expect(hasPrivateAddressRisk('Main Canteen Plaza')).toBe(false);
    expect(hasPrivateAddressRisk('IDEA Lab Bench 2')).toBe(false);
  });

  it('validates handoverFeedbackSchema, blockUserSchema, and reportUserSchema', () => {
    expect(
      handoverFeedbackSchema.safeParse({
        handoverId: HANDOVER_ID,
        targetUserId: USER_ID,
        rating: 'yes',
        comment: 'Smooth pickup and item worked great!',
      }).success,
    ).toBe(true);

    expect(
      handoverFeedbackSchema.safeParse({
        handoverId: HANDOVER_ID,
        targetUserId: USER_ID,
        rating: 'great',
      }).success,
    ).toBe(false);

    expect(
      handoverFeedbackSchema.safeParse({
        handoverId: HANDOVER_ID,
        targetUserId: USER_ID,
        rating: 'no',
        comment: 'x'.repeat(201),
      }).success,
    ).toBe(false);

    expect(blockUserSchema.safeParse({ blockedUserId: USER_ID }).success).toBe(true);
    expect(blockUserSchema.safeParse({ blockedUserId: 'bad-id' }).success).toBe(false);
    expect(
      reportUserSchema.safeParse({ targetUserId: USER_ID, reason: 'Repeated no-shows on campus.' })
        .success,
    ).toBe(true);
    expect(reportUserSchema.safeParse({ targetUserId: USER_ID, reason: 'short' }).success).toBe(
      false,
    );
  });
});

describe('Phase 16 RLS privacy & safety SQL audit', () => {
  const sql = fs.readFileSync(
    path.join(
      process.cwd(),
      'supabase',
      'migrations',
      '202612190014_trust_safety_and_feedback.sql',
    ),
    'utf8',
  );

  it('enables RLS on pickup_spots, user_blocks, handover_feedback, and rate_limit_events', () => {
    for (const table of ['pickup_spots', 'user_blocks', 'handover_feedback', 'rate_limit_events']) {
      expect(sql).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, 'i'),
      );
    }
  });

  it('keeps handover_feedback comments private (only author or admin can SELECT)', () => {
    expect(sql).toMatch(
      /create policy "handover_feedback_select_author_or_admin"[\s\S]*author_id = auth\.uid\(\) or public\.is_admin\(\)/i,
    );
    expect(sql).toMatch(/case when v_total >= 3/i);
  });

  it('enforces blocks on requests, flags repeat no ratings/reports, and provides DB rate limits', () => {
    expect(sql).toMatch(/create trigger trg_block_blocked_user_request/i);
    expect(sql).toMatch(/create trigger trg_flag_user_on_feedback/i);
    expect(sql).toMatch(/create trigger trg_flag_user_on_report/i);
    expect(sql).toMatch(/revoke all on table public\.rate_limit_events from anon, authenticated/i);
    expect(sql).toMatch(/create or replace function public\.check_db_rate_limit/i);
  });
});
