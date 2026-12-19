import { describe, expect, it } from 'vitest';
import {
  createSignUpSchema,
  extractEmailDomain,
  isAllowedCollegeEmail,
  mapAuthErrorMessage,
  normalizeEmailDomain,
  sanitizeRedirectPath,
  signInSchema,
} from '@/lib/validators/auth';
import { isProtectedPath } from '@/lib/supabase/middleware';

describe('email domain validator', () => {
  it('normalizes domain strings safely', () => {
    expect(normalizeEmailDomain(' @College.EDU ')).toBe('college.edu');
    expect(normalizeEmailDomain('campus.ac.in')).toBe('campus.ac.in');
  });

  it('extracts domains from valid emails and rejects malformed values', () => {
    expect(extractEmailDomain('Aarav@College.edu')).toBe('college.edu');
    expect(extractEmailDomain('not-an-email')).toBeNull();
    expect(extractEmailDomain('@college.edu')).toBeNull();
    expect(extractEmailDomain('a@b@college.edu')).toBeNull();
    expect(extractEmailDomain('a@localhost')).toBeNull();
  });

  it('strictly enforces exact college domain matching (blocks spoofing)', () => {
    expect(isAllowedCollegeEmail('student@college.edu', 'college.edu')).toBe(true);
    expect(isAllowedCollegeEmail('STUDENT@COLLEGE.EDU', '@college.edu')).toBe(true);

    // Must reject look-alikes, subdomains, and external domains
    expect(isAllowedCollegeEmail('student@gmail.com', 'college.edu')).toBe(false);
    expect(isAllowedCollegeEmail('student@notcollege.edu', 'college.edu')).toBe(false);
    expect(isAllowedCollegeEmail('student@college.edu.evil.com', 'college.edu')).toBe(false);
    expect(isAllowedCollegeEmail('student@sub.college.edu', 'college.edu')).toBe(false);
  });
});

describe('signInSchema', () => {
  it('accepts valid credentials and lowercases email', () => {
    const parsed = signInSchema.safeParse({
      email: '  Aarav@College.EDU ',
      password: 'secret-password',
      next: '/list',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe('aarav@college.edu');
      expect(parsed.data.next).toBe('/list');
    }
  });

  it('rejects invalid email and empty password', () => {
    const parsed = signInSchema.safeParse({ email: 'bad', password: '' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      expect(flat.email?.[0]).toBeTruthy();
      expect(flat.password?.[0]).toBeTruthy();
    }
  });
});

describe('createSignUpSchema', () => {
  const schema = createSignUpSchema('college.edu');

  it('accepts valid college sign-up payload', () => {
    const parsed = schema.safeParse({
      fullName: 'Meera Kulkarni',
      departmentId: '2',
      email: 'meera@college.edu',
      password: 'StrongPassword123',
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects non-college email domains with clear message', () => {
    const parsed = schema.safeParse({
      fullName: 'External User',
      email: 'user@gmail.com',
      password: 'StrongPassword123',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.email?.[0]).toContain('@college.edu');
    }
  });

  it('rejects short names, weak passwords, and invalid department ids', () => {
    const parsed = schema.safeParse({
      fullName: 'A',
      departmentId: '-5',
      email: 'aarav@college.edu',
      password: 'short',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      expect(flat.fullName?.[0]).toBeTruthy();
      expect(flat.departmentId?.[0]).toBeTruthy();
      expect(flat.password?.[0]).toBeTruthy();
    }
  });
});

describe('redirect sanitizer & protected path checks', () => {
  it('preserves safe internal redirects and blocks open redirects', () => {
    expect(sanitizeRedirectPath('/list')).toBe('/list');
    expect(sanitizeRedirectPath('/items/abc?ref=nav')).toBe('/items/abc?ref=nav');
    expect(sanitizeRedirectPath('https://evil.example/phish')).toBe('/dashboard');
    expect(sanitizeRedirectPath('//evil.example')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/sign-in')).toBe('/dashboard');
    expect(sanitizeRedirectPath('/sign-up?next=/list')).toBe('/dashboard');
    expect(sanitizeRedirectPath(undefined)).toBe('/dashboard');
  });

  it('identifies protected routes accurately', () => {
    expect(isProtectedPath('/list')).toBe(true);
    expect(isProtectedPath('/dashboard')).toBe(true);
    expect(isProtectedPath('/dashboard/settings')).toBe(true);
    expect(isProtectedPath('/notifications')).toBe(true);
    expect(isProtectedPath('/')).toBe(false);
    expect(isProtectedPath('/browse')).toBe(false);
    expect(isProtectedPath('/impact')).toBe(false);
    expect(isProtectedPath('/sign-in')).toBe(false);
  });
});

describe('mapAuthErrorMessage', () => {
  it('maps raw Supabase and network errors to friendly copy', () => {
    expect(mapAuthErrorMessage('Invalid login credentials')).toMatch(/does not match/i);
    expect(mapAuthErrorMessage('User already registered')).toMatch(/already exists/i);
    expect(mapAuthErrorMessage('Email not confirmed')).toMatch(/confirm your college email/i);
    expect(mapAuthErrorMessage('Failed to fetch')).toMatch(/internet connection/i);
    expect(mapAuthErrorMessage('over_email_send_rate_limit')).toMatch(/Too many attempts/i);
  });
});
