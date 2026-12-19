// Optional Supabase Edge Function: daily unread notification digest.
// Disabled by default — set ENABLE_DAILY_DIGEST_EMAIL=true in Edge Function secrets to enable.
// Deploy with: supabase functions deploy daily-digest
//
// deno-lint-ignore-file no-explicit-any

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req: Request) => {
  const enabled = (Deno.env.get('ENABLE_DAILY_DIGEST_EMAIL') ?? 'false').toLowerCase() === 'true';

  if (!enabled) {
    return new Response(
      JSON.stringify({
        skipped: true,
        reason: 'Daily digest is disabled by feature flag (ENABLE_DAILY_DIGEST_EMAIL=false).',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  // Require matching cron secret header when enabled (fail closed if unset)
  const cronSecret = Deno.env.get('DAILY_DIGEST_SECRET');
  const authHeader = req.headers.get('Authorization');
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Missing Supabase Edge Function env vars.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data: unreadRows, error } = await supabase
    .from('notifications')
    .select('user_id, type, payload, created_at')
    .is('read_at', null)
    .gte('created_at', since);

  if (error) {
    return new Response(JSON.stringify({ error: 'Failed to query notifications.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const countsByUser = new Map<string, number>();
  for (const row of unreadRows ?? []) {
    const uid = String(row.user_id);
    countsByUser.set(uid, (countsByUser.get(uid) ?? 0) + 1);
  }

  // Hook your email provider (Resend / Postmark / SMTP) here when ENABLE_DAILY_DIGEST=true.
  return new Response(
    JSON.stringify({
      ok: true,
      usersWithUnread: countsByUser.size,
      totalUnreadLast24h: (unreadRows ?? []).length,
      providerNote: 'Wire RESEND_API_KEY in Edge Function secrets to deliver emails.',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
});
