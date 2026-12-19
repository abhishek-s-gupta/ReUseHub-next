import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimits } from '@/lib/utils/rate-limit';

describe('checkRateLimit', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('allows requests up to the configured limit and blocks subsequent ones inside the window', () => {
    const start = 1_000_000;
    expect(checkRateLimit('user-1:create-item', 3, 60_000, start)).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterMs: 0,
    });
    expect(checkRateLimit('user-1:create-item', 3, 60_000, start + 1_000).allowed).toBe(true);
    expect(checkRateLimit('user-1:create-item', 3, 60_000, start + 2_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterMs: 0,
    });

    const blocked = checkRateLimit('user-1:create-item', 3, 60_000, start + 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBe(57_000);
  });

  it('isolates limits per key and recovers once the sliding window expires', () => {
    const start = 2_000_000;
    expect(checkRateLimit('user-a:report', 1, 10_000, start).allowed).toBe(true);
    expect(checkRateLimit('user-a:report', 1, 10_000, start + 1_000).allowed).toBe(false);
    // Different user is unaffected
    expect(checkRateLimit('user-b:report', 1, 10_000, start + 1_000).allowed).toBe(true);
    // Original user allowed again after window expires
    expect(checkRateLimit('user-a:report', 1, 10_000, start + 10_001).allowed).toBe(true);
  });
});
