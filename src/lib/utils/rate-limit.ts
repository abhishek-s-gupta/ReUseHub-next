/**
 * Lightweight in-memory sliding-window rate limiter for server actions.
 *
 * NOTE: Best-effort per-instance protection for single-node/dev/small deployments.
 * For multi-region serverless scale in production, pair with Upstash Redis
 * or Vercel Firewall WAF rate-limiting rules.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();
let lastPruneAt = 0;

function pruneStaleBuckets(now: number, maxWindowMs: number) {
  if (now - lastPruneAt < maxWindowMs) return;
  lastPruneAt = now;
  const cutoff = now - maxWindowMs;
  for (const [key, bucket] of buckets.entries()) {
    const kept = bucket.timestamps.filter((t) => t > cutoff);
    if (kept.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = kept;
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  pruneStaleBuckets(now, Math.max(windowMs, 60_000));

  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  const recent = bucket.timestamps.filter((t) => t > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterMs = Math.max(0, oldest + windowMs - now);
    bucket.timestamps = recent;
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  recent.push(now);
  bucket.timestamps = recent;
  buckets.set(key, bucket);
  return { allowed: true, remaining: Math.max(0, limit - recent.length), retryAfterMs: 0 };
}

export function resetRateLimits(): void {
  buckets.clear();
  lastPruneAt = 0;
}
