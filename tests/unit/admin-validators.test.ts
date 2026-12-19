import { describe, expect, it } from 'vitest';
import {
  adminItemModerationSchema,
  adminResolveReportSchema,
  adminUserSuspendSchema,
  formatAuditAction,
  reportListingSchema,
  sanitizeAdminSearch,
} from '@/lib/validators/admin';
import { isProtectedPath } from '@/lib/supabase/middleware';

const ITEM_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const USER_ID = '11111111-1111-1111-1111-111111111111';
const REPORT_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

describe('admin & report Zod validators', () => {
  it('validates reportListingSchema length and UUID rules', () => {
    expect(
      reportListingSchema.safeParse({
        itemId: ITEM_ID,
        reason: 'Misleading condition photos shown on listing.',
      }).success,
    ).toBe(true);

    expect(
      reportListingSchema.safeParse({
        itemId: ITEM_ID,
        reason: 'Too short',
      }).success,
    ).toBe(false);

    expect(
      reportListingSchema.safeParse({
        itemId: 'not-a-uuid',
        reason: 'Valid long reason explaining the issue.',
      }).success,
    ).toBe(false);

    expect(
      reportListingSchema.safeParse({
        itemId: ITEM_ID,
        reason: 'x'.repeat(501),
      }).success,
    ).toBe(false);
  });

  it('validates adminItemModerationSchema and adminUserSuspendSchema', () => {
    expect(
      adminItemModerationSchema.safeParse({ itemId: ITEM_ID, reason: 'Duplicate post' }).success,
    ).toBe(true);
    expect(
      adminItemModerationSchema.safeParse({ itemId: ITEM_ID, reason: 'x'.repeat(301) }).success,
    ).toBe(false);

    expect(
      adminUserSuspendSchema.safeParse({
        userId: USER_ID,
        suspend: true,
        reason: 'Repeated no-shows',
      }).success,
    ).toBe(true);
    expect(adminUserSuspendSchema.safeParse({ userId: 'bad', suspend: true }).success).toBe(false);
  });

  it('validates adminResolveReportSchema', () => {
    expect(
      adminResolveReportSchema.safeParse({
        reportId: REPORT_ID,
        resolution: 'resolved',
        note: 'Verified and archived.',
        archiveItem: true,
      }).success,
    ).toBe(true);

    expect(
      adminResolveReportSchema.safeParse({
        reportId: REPORT_ID,
        resolution: 'open',
      }).success,
    ).toBe(false);
  });
});

describe('formatAuditAction & sanitizeAdminSearch', () => {
  it('maps every admin action code to readable label and valid tone', () => {
    expect(formatAuditAction('archive_item')).toEqual({
      label: 'Listing archived',
      tone: 'butter',
    });
    expect(formatAuditAction('remove_item')).toEqual({
      label: 'Listing removed',
      tone: 'persimmon',
    });
    expect(formatAuditAction('suspend_user')).toEqual({
      label: 'User suspended',
      tone: 'persimmon',
    });
    expect(formatAuditAction('unsuspend_user')).toEqual({
      label: 'User restored',
      tone: 'available',
    });
    expect(formatAuditAction('resolve_report')).toEqual({
      label: 'Report resolved',
      tone: 'available',
    });
    expect(formatAuditAction('dismiss_report')).toEqual({
      label: 'Report dismissed',
      tone: 'sand',
    });
  });

  it('strips PostgREST operator characters from admin search input', () => {
    expect(sanitizeAdminSearch('arduino,%(test)')).toBe('arduino test');
    expect(sanitizeAdminSearch('   ')).toBe('');
  });
});

describe('isProtectedPath (/admin)', () => {
  it('protects /admin and nested admin routes in middleware', () => {
    expect(isProtectedPath('/admin')).toBe(true);
    expect(isProtectedPath('/admin/listings')).toBe(true);
    expect(isProtectedPath('/admin/users')).toBe(true);
    expect(isProtectedPath('/admin/reports')).toBe(true);
    expect(isProtectedPath('/admin/audit')).toBe(true);
  });
});
