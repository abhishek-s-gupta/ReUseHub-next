import { z } from 'zod';

/**
 * Normalizes a domain string (e.g. "@College.EDU " -> "college.edu").
 */
export function normalizeEmailDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/^@+/, '');
}

/**
 * Extracts the domain part from an email address, or null if malformed.
 */
export function extractEmailDomain(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return null;
  }
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (local.includes('@') || domain.includes(' ') || !domain.includes('.')) {
    return null;
  }
  return domain;
}

/**
 * Strictly checks whether an email belongs to the exact allowed college domain.
 * Prevents spoofing like user@college.edu.evil.com or user@notcollege.edu.
 */
export function isAllowedCollegeEmail(email: string, allowedDomain: string): boolean {
  const actual = extractEmailDomain(email);
  const expected = normalizeEmailDomain(allowedDomain);
  if (!actual || !expected) {
    return false;
  }
  return actual === expected;
}

/**
 * Validates and sanitizes internal redirect targets from ?next= query params.
 * Prevents open redirects and auth-page redirect loops.
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  if (trimmed.includes('://')) {
    return fallback;
  }
  const pathOnly = trimmed.split('?')[0] ?? trimmed;
  if (pathOnly === '/sign-in' || pathOnly === '/sign-up') {
    return fallback;
  }
  return trimmed;
}

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your college email.')
    .email('Enter a valid email address.')
    .transform((val) => val.toLowerCase()),
  password: z.string().min(1, 'Enter your password.'),
  next: z.string().optional(),
});

export type SignInInput = z.infer<typeof signInSchema>;

export function createSignUpSchema(allowedDomain: string) {
  const normalizedDomain = normalizeEmailDomain(allowedDomain);

  return z.object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Enter your full name (at least 2 characters).')
      .max(100, 'Name must be 100 characters or fewer.'),
    departmentId: z
      .string()
      .optional()
      .refine((val) => {
        if (!val || val.trim().length === 0) return true;
        const n = Number(val);
        return Number.isInteger(n) && n > 0;
      }, 'Select a valid department.'),
    email: z
      .string()
      .trim()
      .min(1, 'Enter your college email.')
      .email('Enter a valid email address.')
      .transform((val) => val.toLowerCase())
      .refine(
        (email) => isAllowedCollegeEmail(email, normalizedDomain),
        `Use your @${normalizedDomain} college email to sign up.`,
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(72, 'Password must be 72 characters or fewer.'),
    next: z.string().optional(),
  });
}

export interface SignUpFormValues {
  fullName: string;
  departmentId?: string;
  email: string;
  password: string;
  next?: string;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Partial<Record<'fullName' | 'departmentId' | 'email' | 'password', string>>;
  redirectTo?: string;
  message?: string;
}

/**
 * Translates raw Supabase Auth or network error strings into calm, human messages.
 */
export function mapAuthErrorMessage(rawMessage: string | undefined | null): string {
  const msg = (rawMessage ?? '').toLowerCase();

  if (!msg) {
    return 'Something went wrong while signing you in. Please try again.';
  }
  if (
    msg.includes('invalid login credentials') ||
    msg.includes('invalid email or password') ||
    msg.includes('wrong password')
  ) {
    return 'That email or password does not match our records. Please check and try again.';
  }
  if (
    msg.includes('user already registered') ||
    msg.includes('already exists') ||
    msg.includes('email address is already')
  ) {
    return 'An account with this college email already exists. Try signing in instead.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your college email first using the link we sent you.';
  }
  if (
    msg.includes('rate limit') ||
    msg.includes('rate_limit') ||
    msg.includes('too many requests') ||
    msg.includes('security purposes')
  ) {
    return 'Too many attempts right now. Please wait a minute and try again.';
  }
  if (
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('enotfound') ||
    msg.includes('failed to fetch') ||
    msg.includes('timeout')
  ) {
    return 'We could not reach the campus server. Check your internet connection and try again.';
  }
  if (msg.includes('password')) {
    return 'Your password does not meet requirements. Use at least 8 characters.';
  }

  return 'Unable to complete your request right now. Please try again.';
}
