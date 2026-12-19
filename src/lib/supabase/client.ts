import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/lib/supabase/database.types';
import { getPublicSupabaseEnv } from '@/lib/supabase/env';

/**
 * Creates a typed Supabase browser client.
 * Returns null when NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are not yet configured.
 */
export function createSupabaseBrowserClient() {
  const env = getPublicSupabaseEnv();
  if (!env) {
    return null;
  }

  return createBrowserClient<Database>(env.url, env.anonKey);
}
