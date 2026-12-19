/**
 * Safe public Supabase environment helpers.
 * Never import or expose SUPABASE_SERVICE_ROLE_KEY in client code.
 */

export interface PublicSupabaseEnv {
  url: string;
  anonKey: string;
}

export function getPublicSupabaseEnv(): PublicSupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  // Reject untouched .env.example placeholder values so the app falls back gracefully
  if (url.includes('your-project-ref') || anonKey.includes('your-anon-key')) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getPublicSupabaseEnv() !== null;
}

/**
 * Returns the configured college email domain without leading "@" and lowercased.
 * Server reads ALLOWED_EMAIL_DOMAIN first; client falls back to NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN.
 */
export function getAllowedEmailDomain(): string {
  const raw =
    process.env.ALLOWED_EMAIL_DOMAIN ??
    process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN ??
    'college.edu';

  const normalized = raw.trim().toLowerCase().replace(/^@+/, '');
  return normalized.length > 0 ? normalized : 'college.edu';
}
