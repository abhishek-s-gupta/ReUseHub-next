# ReUseHub — Security & RLS Audit

Date: 2026-12-19 · Migrations reviewed: `0001_initial_schema.sql`, `0002_rls_and_storage.sql` · Fixes applied in: `202612190003_security_hardening.sql`.

## 1. Access Matrix (Post-Hardening)

| Table / Bucket | Role | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- | --- |
| `departments` | anon | All rows | Denied | Denied | Denied |
| `departments` | member | All rows | Denied | Denied | Denied |
| `departments` | admin | All rows | Yes | Yes | Yes |
| `categories` | anon | All rows | Denied | Denied | Denied |
| `categories` | member | All rows | Denied | Denied | Denied |
| `categories` | admin | All rows | Yes | Yes | Yes |
| `profiles` | anon | Denied | Denied | Denied | Denied |
| `profiles` | member | All rows (no email/secret columns) | Trigger only | Own row (`id`, `role`, `created_at` immutable) | Denied |
| `profiles` | admin | All rows | Trigger only | All rows | Yes |
| `items` | anon | Denied | Denied | Denied | Denied |
| `items` | member | Non-archived + own archived | Own only (`status` forced `available`) | Own only (`owner_id`, `created_at` immutable; cannot forge/undo `handed_over`) | Own only |
| `items` | admin | All rows | Yes | Yes | Yes |
| `item_images` | anon | Denied | Denied | Denied | Denied |
| `item_images` | member | Visible items | Own items only; `path` locked to `{uid}/`, no `..` or `://` | Own items only; `path` locked to `{uid}/`, no `..` or `://` | Own items only |
| `item_images` | admin | All rows | Yes | Yes | Yes |
| `requests` | anon | Denied | Denied | Denied | Denied |
| `requests` | member (requester) | Own requests | Non-own `available` item, `status='pending'` | Cancel own `pending`/`approved` only; `item_id`, `requester_id`, `message` immutable | Denied |
| `requests` | member (owner) | Requests on own items | Denied (own item blocked) | `pending → approved/declined`, `approved → declined/cancelled` (no `completed` forge, no `message`/`requester_id` edits) | Denied |
| `requests` | admin | All rows | Restricted by unique `(item_id, requester_id)` | Yes | Denied |
| `handovers` | anon | Denied | Denied | Denied | Denied |
| `handovers` | member (owner) | Own item handovers | Approved matching request only; `requester_confirmed_at` & `completed_at` must be null | Only `owner_confirmed_at` while incomplete; auto-completes on both | Denied |
| `handovers` | member (requester) | Own request handovers | Denied | Only `requester_confirmed_at` while incomplete; auto-completes on both | Denied |
| `handovers` | admin | All rows | Yes | Yes | Denied |
| `saved_items` | anon | Denied | Denied | Denied | Denied |
| `saved_items` | member | Own rows | Own rows on visible (non-archived or own) items only | Denied | Own rows |
| `saved_items` | admin | All rows | Own rows | Denied | All rows |
| `notifications` | anon | Denied | Denied | Denied | Denied |
| `notifications` | member | Own rows | Denied (server/triggers only) | Own rows — **`read_at` only** | Own rows |
| `notifications` | admin | All rows | Service role / triggers | All rows | All rows |
| `storage.objects` (`item-images`) | public | Public read (`bucket_id='item-images'`) | Denied | Denied | Denied |
| `storage.objects` (`item-images`) | member | Public read | `{uid}/...`, no `..`, no `\`, ext in `jpg/jpeg/png/webp`, ≤ 5 MB | Own `{uid}/...`, same checks | Own `{uid}/...`, no `..` |

## 2. Holes Found & Fixed

| Severity | Hole | Fix in `0003_security_hardening.sql` |
| --- | --- | --- |
| CRITICAL | Requester could reassign `item_id`, `requester_id`, or `message` while cancelling a request (`requests_cancel_requester`). | `trg_guard_request_mutation` locks identity columns and `message`; strictly validates role-specific state transitions. |
| CRITICAL | Owner could edit a requester's `message`, swap `requester_id`, or mark a request `completed` without a handover. | `trg_guard_request_mutation` blocks message/identity changes and reserves `completed` for handover sync. |
| CRITICAL | Owner could insert a `handovers` row linking someone else's `request_id` to their own `item_id`, or pre-fill `requester_confirmed_at` / `completed_at`. | Hardened `handovers_insert_owner_or_admin` + `trg_guard_handover_mutation` verifying `request.item_id = handover.item_id`, `status = 'approved'`, and null counterpart/completed timestamps. |
| CRITICAL | Either handover party could overwrite the OTHER party's confirmation timestamp or `completed_at`. | `trg_guard_handover_mutation` restricts each party strictly to their own timestamp; auto-completes + syncs `items` & `requests` when both are non-null; freezes completed records. |
| HIGH | Members could insert items directly as `handed_over`, flip `status` to `handed_over` without handover, or erase history by un-marking `handed_over`. | `items_insert_own` enforces `status = 'available'`; `trg_guard_item_mutation` enforces `owner_id` immutability and blocks manual `handed_over` transitions. |
| HIGH | Members could attach another user's storage path (`{victim_uid}/...`) or arbitrary external tracking URLs (`https://...`) in `item_images`. | Hardened `item_images` INSERT/UPDATE policies require `path LIKE auth.uid() || '/%'`, no `..`, no `://`. |
| HIGH | Members could probe/bookmark another user's archived items via `saved_items`. | `saved_items_insert_own` requires the target item to be visible (non-archived, owned, or admin). |
| HIGH | Members could rewrite `type`, `payload`, or `created_at` of their own `notifications`. | `trg_guard_notification_update` allows non-admins to mutate `read_at` only. |
| HIGH | `profiles` allowed non-admin updates to `id` or `created_at` (though `role` was already blocked); `SECURITY DEFINER` helpers were executable via RPC by `public`/`anon`. | `trg_guard_profile_update` locks `id`, `role`, `created_at`; revoked `EXECUTE` on `is_admin()` and all trigger functions. |
| MEDIUM | `storage.objects` policies did not block `..` path traversal, backslashes, or disallowed extensions. | Tightened `item_images_bucket_*` policies with traversal checks and extension whitelist (`jpg`, `jpeg`, `png`, `webp`). |
| MEDIUM | `items.description` had no max length (payload abuse risk); `anon` relied solely on RLS with default table grants. | Added `items_description_max_len` (`<= 2000`) and revoked all table grants from `anon` except `SELECT` on `departments`/`categories`. |

## 3. Accepted Architectural Trade-offs (Documented)
- **`item-images` bucket is public-read** per `ARCHITECTURE.md`: anyone who possesses an exact UUID object URL can view it, even if the parent listing is later archived. Always use random UUID filenames (`{user_id}/{uuid}.webp`) so URLs are unguessable.
- **`profiles` is readable by all authenticated campus members** per `ARCHITECTURE.md`: table intentionally stores NO email, phone, password, or PII beyond `full_name` and `department_id`.
- **Notifications are not insertable by clients:** server actions (using `service_role` or dedicated `SECURITY DEFINER` RPCs in Phases 5–6) create notifications atomically inside transactions.

## 4. Verification
- **Static audit tests:** `tests/unit/rls-policy-audit.test.ts` (runs in `pnpm test` via Vitest).
- **Live Postgres / RLS exploit suite:** `supabase/tests/rls_security.test.sql` (16 transactional attack simulations covering `anon`, `alice`, `bob`, `carol`, and `admin`, automatically rolled back).
