import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deleteAccountConfirmSchema,
  feedbackSchema,
  siteNoticeSchema,
} from '@/lib/validators/launch';

describe('Phase 18 launch readiness validators', () => {
  it('validates feedbackSchema (5-500 chars, optional valid email)', () => {
    expect(
      feedbackSchema.safeParse({
        message: 'Great campus reuse app!',
        contactEmail: 'student@college.edu',
        pagePath: '/browse',
      }).success,
    ).toBe(true);
    expect(feedbackSchema.safeParse({ message: 'Great app!', contactEmail: '' }).success).toBe(
      true,
    );
    expect(feedbackSchema.safeParse({ message: 'hi' }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: 'x'.repeat(501) }).success).toBe(false);
    expect(
      feedbackSchema.safeParse({ message: 'Valid feedback', contactEmail: 'not-an-email' }).success,
    ).toBe(false);
  });

  it('validates siteNoticeSchema and deleteAccountConfirmSchema', () => {
    expect(
      siteNoticeSchema.safeParse({
        message: 'Scheduled maintenance tonight at 11 PM.',
        tone: 'butter',
        isActive: true,
      }).success,
    ).toBe(true);
    expect(
      siteNoticeSchema.safeParse({ message: 'x'.repeat(241), tone: 'butter', isActive: true })
        .success,
    ).toBe(false);
    expect(deleteAccountConfirmSchema.safeParse({ confirmation: 'DELETE' }).success).toBe(true);
    expect(deleteAccountConfirmSchema.safeParse({ confirmation: 'delete' }).success).toBe(false);
  });
});

describe('Phase 18 migration RLS & PII-free analytics audit', () => {
  const sql = fs.readFileSync(
    path.join(process.cwd(), 'supabase', 'migrations', '202612190016_launch_readiness.sql'),
    'utf8',
  );

  it('keeps public.events free of personal data columns and admin-only for SELECT', () => {
    const eventsBlock =
      sql.match(/create table if not exists public\.events\s*\([\s\S]*?\);/i)?.[0] ?? '';
    expect(eventsBlock).not.toMatch(/user_id|email|ip_address/i);
    expect(sql).toMatch(/alter table public\.events enable row level security/i);
    expect(sql).toMatch(/events_select_admin_only/i);
  });

  it('enables RLS on feedback and site_notices and locks admin writes', () => {
    expect(sql).toMatch(/alter table public\.feedback enable row level security/i);
    expect(sql).toMatch(/feedback_select_admin_only/i);
    expect(sql).toMatch(/alter table public\.site_notices enable row level security/i);
    expect(sql).toMatch(/site_notices_update_admin_only/i);
  });

  it('anonymises profiles cleanly in delete_my_account()', () => {
    expect(sql).toMatch(/full_name = 'Deleted member'/i);
    expect(sql).toMatch(/department_id = null/i);
    expect(sql).toMatch(/avatar_path = null/i);
    expect(sql).toMatch(/revoke execute on function public\.delete_my_account/i);
  });
});
