import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');

function readAllMigrations(): string {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();
  return files.map((file) => fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')).join('\n');
}

function readHardeningMigration(): string {
  return fs.readFileSync(path.join(MIGRATIONS_DIR, '202612190003_security_hardening.sql'), 'utf8');
}

describe('static RLS & storage security policy audit', () => {
  const allSql = readAllMigrations();
  const hardeningSql = readHardeningMigration();

  it('enables RLS on every public table', () => {
    const tables = [
      'departments',
      'categories',
      'profiles',
      'items',
      'item_images',
      'requests',
      'handovers',
      'saved_items',
      'notifications',
    ];

    for (const table of tables) {
      expect(allSql).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, 'i'),
      );
    }
  });

  it('revokes table access from anon on private/user tables', () => {
    expect(hardeningSql).toMatch(/revoke all on table[\s\S]*public\.profiles[\s\S]*from anon/i);
    expect(hardeningSql).toMatch(
      /revoke all on table[\s\S]*public\.notifications[\s\S]*from anon/i,
    );
  });

  it('allows anon SELECT on non-archived items/images while keeping writes restricted to authenticated', () => {
    const publicMigration = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '202612210017_public_browse_rls_and_search.sql'),
      'utf8',
    );
    const grantsMigration = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '202612210018_grant_table_privileges.sql'),
      'utf8',
    );

    expect(publicMigration).toMatch(
      /create policy "items_select_public"\s+on public\.items for select\s+to anon, authenticated/i,
    );
    expect(publicMigration).toMatch(
      /create policy "item_images_select_visible"\s+on public\.item_images for select\s+to anon, authenticated/i,
    );
    expect(grantsMigration).toMatch(
      /grant select on[\s\S]*public\.items[\s\S]*public\.item_images[\s\S]*to anon/i,
    );
    expect(grantsMigration).not.toMatch(/grant\s+(all|insert|update|delete)[\s\S]*to anon/i);
    expect(allSql).not.toMatch(/on public\.items\s+for (insert|update|delete)\s+to anon/i);
    expect(allSql).not.toMatch(/on public\.item_images\s+for (insert|update|delete)\s+to anon/i);
  });

  it('never allows authenticated or anon users to insert into notifications', () => {
    expect(allSql).not.toMatch(/on public\.notifications\s+for insert/i);
  });

  it('never allows authenticated users to update saved_items', () => {
    expect(allSql).not.toMatch(/on public\.saved_items\s+for update/i);
  });

  it('pins search_path on every SECURITY DEFINER function', () => {
    const sqlWithoutComments = allSql.replace(/--.*$/gm, '');
    const matches = sqlWithoutComments.match(/security definer[\s\S]{0,120}/gi) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(7);
    for (const snippet of matches) {
      expect(snippet.toLowerCase()).toContain('set search_path = public');
    }
  });

  it('attaches column-immutability & state-machine guard triggers', () => {
    expect(hardeningSql).toMatch(/create trigger trg_guard_profile_update/i);
    expect(hardeningSql).toMatch(/create trigger trg_guard_item_mutation/i);
    expect(hardeningSql).toMatch(/create trigger trg_guard_request_mutation/i);
    expect(hardeningSql).toMatch(/create trigger trg_guard_handover_mutation/i);
    expect(hardeningSql).toMatch(/create trigger trg_sync_completed_handover/i);
    expect(hardeningSql).toMatch(/create trigger trg_guard_notification_update/i);
  });

  it('validates item_images paths against spoofing and external URLs', () => {
    expect(hardeningSql).toMatch(/path like \(auth\.uid\(\)::text \|\| '\/%'\)/i);
    expect(hardeningSql).toMatch(/path not like '%\.\.%'/i);
    expect(hardeningSql).toMatch(/position\(chr\(92\) in path\) = 0/i);
    expect(hardeningSql).toMatch(/path not like '%:\/\/%'/i);
    expect(hardeningSql).toMatch(/pg_trigger_depth\(\) > 1/i);
  });

  it('blocks handover item_id mismatch and forged requester confirmations', () => {
    expect(hardeningSql).toMatch(/r\.item_id = handovers\.item_id/i);
    expect(hardeningSql).toMatch(/r\.status = 'approved'/i);
    expect(hardeningSql).toMatch(/requester_confirmed_at is null/i);
  });

  it('blocks saving another user archived items', () => {
    expect(hardeningSql).toMatch(/i\.status <> 'archived'[\s\S]*i\.owner_id = auth\.uid\(\)/i);
  });

  it('restricts storage bucket writes to own folder and blocks path traversal + bad extensions', () => {
    expect(hardeningSql).toMatch(/bucket_id = 'item-images'/i);
    expect(hardeningSql).toMatch(/\(storage\.foldername\(name\)\)\[1\] = auth\.uid\(\)::text/i);
    expect(hardeningSql).toMatch(/name not like '%\.\.%'/i);
    expect(hardeningSql).toMatch(
      /storage\.extension\(name\)\) in \('jpg', 'jpeg', 'png', 'webp'\)/i,
    );
  });

  it('revokes direct RPC execution on trigger functions and restricts is_admin', () => {
    expect(hardeningSql).toMatch(
      /revoke execute on function public\.is_admin\(\) from public, anon/i,
    );
    expect(hardeningSql).toMatch(
      /revoke execute on function public\.handle_new_user\(\) from public, anon, authenticated/i,
    );
    expect(hardeningSql).toMatch(
      /revoke execute on function public\.guard_handover_mutation\(\) from public, anon, authenticated/i,
    );
  });

  it('never leaks SUPABASE_SERVICE_ROLE_KEY into client-side code', () => {
    const clientPaths = [
      path.join(ROOT, 'src', 'lib', 'supabase', 'client.ts'),
      path.join(ROOT, 'src', 'lib', 'supabase', 'env.ts'),
    ];
    for (const filePath of clientPaths) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).not.toMatch(/process\.env\.SUPABASE_SERVICE_ROLE_KEY/);
    }
  });

  it('hardens approval/handover RPCs against spam, NULL bypass, archived handover, and stale rows', () => {
    const rpcHardening = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '202612190007_rpc_hardening.sql'),
      'utf8',
    );
    expect(rpcHardening).toMatch(/elsif v_did_confirm then/i);
    expect(rpcHardening).toMatch(/v_item\.status is distinct from 'reserved'/i);
    expect(rpcHardening).toMatch(/delete from public\.handovers/i);
    expect(rpcHardening).toMatch(/if not found then/i);
    expect(rpcHardening).toMatch(/create trigger trg_handle_item_archived/i);
  });

  it('locks down avatars bucket policies, profiles.avatar_path, and enables realtime on notifications', () => {
    const phase8 = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '202612190009_profile_avatars_and_realtime.sql'),
      'utf8',
    );
    expect(phase8).toMatch(/profiles_avatar_path_safe/i);
    expect(phase8).toMatch(/bucket_id = 'avatars'/i);
    expect(phase8).toMatch(/2097152/);
    expect(phase8).toMatch(/alter publication supabase_realtime add table public\.notifications/i);
  });

  it('locks down admin reports, immutable audit_logs, suspension guards, and admin RPCs', () => {
    const phase9 = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '202612190010_admin_reports_audit_and_suspend.sql'),
      'utf8',
    );
    expect(phase9).toMatch(/alter table public\.reports enable row level security/i);
    expect(phase9).toMatch(/alter table public\.audit_logs enable row level security/i);
    expect(phase9).toMatch(/revoke all on table public\.reports from anon/i);
    expect(phase9).toMatch(/revoke all on table public\.audit_logs from anon/i);
    expect(phase9).toMatch(/revoke all on table public\.audit_logs from authenticated/i);
    expect(phase9).toMatch(
      /create policy "reports_select_admin_only"[\s\S]*using \(public\.is_admin\(\)\)/i,
    );
    expect(phase9).toMatch(
      /create policy "audit_logs_select_admin_only"[\s\S]*using \(public\.is_admin\(\)\)/i,
    );
    expect(phase9).not.toMatch(/on public\.audit_logs\s+for insert/i);
    expect(phase9).not.toMatch(/on public\.audit_logs\s+for update/i);
    expect(phase9).not.toMatch(/on public\.audit_logs\s+for delete/i);
    expect(phase9).toMatch(/create trigger trg_immutable_audit_logs/i);
    expect(phase9).toMatch(/create trigger trg_block_suspended_item_insert/i);
    expect(phase9).toMatch(/create trigger trg_block_suspended_request_insert/i);
    expect(phase9).toMatch(/Only admins can change suspension status/i);

    for (const fn of [
      'admin_archive_item',
      'admin_remove_item',
      'admin_set_user_suspended',
      'admin_resolve_report',
      'get_admin_platform_stats',
    ]) {
      expect(phase9).toMatch(new RegExp(`revoke execute on function public\\.${fn}`, 'i'));
    }
  });

  it('enables RLS, FTS index, guard triggers, and atomic accept RPC on wanted_posts & wanted_offers', () => {
    const wanted = fs.readFileSync(
      path.join(MIGRATIONS_DIR, '202612190011_wanted_board.sql'),
      'utf8',
    );
    expect(wanted).toMatch(/alter table public\.wanted_posts enable row level security/i);
    expect(wanted).toMatch(/alter table public\.wanted_offers enable row level security/i);
    expect(wanted).toMatch(/revoke all on table public\.wanted_posts from anon/i);
    expect(wanted).toMatch(/revoke all on table public\.wanted_offers from anon/i);
    expect(wanted).toMatch(/using gin/i);
    expect(wanted).toMatch(/to_tsvector\('english'/i);
    expect(wanted).toMatch(/create trigger trg_guard_wanted_post_update/i);
    expect(wanted).toMatch(/create trigger trg_guard_wanted_offer_update/i);
    expect(wanted).toMatch(/revoke execute on function public\.accept_wanted_offer/i);
  });
});
