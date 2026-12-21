export const GUEST_COOKIE_NAME = 'reusehub_guest';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/list',
  '/saved',
  '/notifications',
  '/profile',
  '/admin',
  '/wanted/new',
] as const;

/**
 * Picks a safe public destination when a visitor chooses "Continue as guest",
 * preventing redirect loops back into auth-gated routes.
 */
export function resolveGuestDestination(nextPath?: string | null): string {
  if (!nextPath) return '/browse';
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return '/browse';
  }
  const pathOnly = trimmed.split('?')[0] ?? trimmed;
  if (pathOnly === '/sign-in' || pathOnly === '/sign-up') {
    return '/browse';
  }
  if (pathOnly.startsWith('/items/') && pathOnly.endsWith('/edit')) {
    return '/browse';
  }
  if (PROTECTED_PREFIXES.some((prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`))) {
    return '/browse';
  }
  return trimmed;
}

export function enableGuestModeCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${GUEST_COOKIE_NAME}=1; Path=/; Max-Age=86400; SameSite=Lax`;
}

export function clearGuestModeCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${GUEST_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function hasGuestModeCookie(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((part) => part.trim() === `${GUEST_COOKIE_NAME}=1`);
}
