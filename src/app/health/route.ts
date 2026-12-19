import { NextResponse } from 'next/server';
import { siteConfig } from '@/config/site';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

/**
 * Lightweight health-check endpoint for uptime monitors and Vercel deployment verification.
 * Never exposes secrets, env values, or raw database error details.
 */
export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  let dbStatus: 'ok' | 'unconfigured' | 'degraded' = supabaseConfigured ? 'ok' : 'unconfigured';

  if (supabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        dbStatus = 'unconfigured';
      } else {
        const { error } = await supabase
          .from('departments')
          .select('id', { count: 'exact', head: true })
          .limit(1);
        if (error) {
          dbStatus = 'degraded';
        }
      }
    } catch {
      dbStatus = 'degraded';
    }
  }

  const healthy = dbStatus !== 'degraded';

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: siteConfig.shortName,
      timestamp: new Date().toISOString(),
      checks: {
        supabaseConfigured,
        database: dbStatus,
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
