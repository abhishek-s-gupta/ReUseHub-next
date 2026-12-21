import { describe, expect, it } from 'vitest';
import { resolveGuestDestination } from '@/lib/utils/guest';

describe('resolveGuestDestination', () => {
  it('redirects protected routes to /browse so guests do not hit auth loops', () => {
    expect(resolveGuestDestination('/dashboard')).toBe('/browse');
    expect(resolveGuestDestination('/list')).toBe('/browse');
    expect(resolveGuestDestination('/saved')).toBe('/browse');
    expect(resolveGuestDestination('/notifications')).toBe('/browse');
    expect(resolveGuestDestination('/profile')).toBe('/browse');
    expect(resolveGuestDestination('/admin/reports')).toBe('/browse');
    expect(resolveGuestDestination('/wanted/new?q=arduino')).toBe('/browse');
    expect(resolveGuestDestination('/items/123/edit')).toBe('/browse');
  });

  it('preserves public destinations and rejects external redirects', () => {
    expect(resolveGuestDestination('/browse?q=arduino')).toBe('/browse?q=arduino');
    expect(resolveGuestDestination('/items/abc-123')).toBe('/items/abc-123');
    expect(resolveGuestDestination('/wanted')).toBe('/wanted');
    expect(resolveGuestDestination('/impact')).toBe('/impact');
    expect(resolveGuestDestination('https://evil.example')).toBe('/browse');
    expect(resolveGuestDestination('//evil.example')).toBe('/browse');
  });
});
