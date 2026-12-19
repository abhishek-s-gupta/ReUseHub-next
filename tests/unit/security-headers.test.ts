import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

describe('next.config.ts security headers & image configuration', () => {
  it('configures CSP, X-Frame-Options, Referrer-Policy, X-Content-Type-Options, HSTS, Permissions-Policy, and COOP', async () => {
    expect(typeof nextConfig.headers).toBe('function');
    const entries = (await nextConfig.headers?.()) ?? [];
    expect(entries.length).toBeGreaterThanOrEqual(1);

    const headerMap = new Map(
      (entries[0]?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]),
    );

    const csp = headerMap.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain('https://*.supabase.co');

    expect(headerMap.get('x-frame-options')).toBe('DENY');
    expect(headerMap.get('x-content-type-options')).toBe('nosniff');
    expect(headerMap.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(headerMap.get('permissions-policy')).toBe('camera=(), microphone=(), geolocation=()');
    expect(headerMap.get('strict-transport-security')).toContain('max-age=63072000');
    expect(headerMap.get('cross-origin-opener-policy')).toBe('same-origin');
  });

  it('restricts next/image remotePatterns strictly to Supabase public storage URLs', () => {
    const patterns = nextConfig.images?.remotePatterns ?? [];
    expect(patterns).toEqual([
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ]);
  });
});
