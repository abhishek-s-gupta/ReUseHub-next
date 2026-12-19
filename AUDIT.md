# ReUseHub — Security & Performance Audit (`AUDIT.md`)

**Date:** 2026-12-19 · **Phase:** 12 (Final Audit) · **Scope:** Next.js App Router codebase, Server Actions, Supabase migrations `0001–0010`, storage policies, security headers, bundle & image performance.

---

## 1. Security Findings & Fixes

| #   | Severity              | Finding                                                                                                                                                                               | Status    | Fix / Verification                                                                                                                                                                                                                                                                                    |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | **High**              | No HTTP security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, `COOP`) configured in `next.config.ts`.                | **FIXED** | Added `SECURITY_HEADERS` in [next.config.ts](next.config.ts), verified by [tests/unit/security-headers.test.ts](tests/unit/security-headers.test.ts) and live HTTP header probe.                                                                                                                      |
| S2  | **Medium**            | `createItemAction` passed unvalidated `imagePaths` straight into `cleanupStoragePaths()` when rejecting an invalid path (relying solely on Storage RLS to block cross-user deletion). | **FIXED** | Filtered strictly to `ownedPaths = imagePaths.filter((p) => isValidOwnedItemImagePath(p, user.id, itemId))` before calling `.remove()` in [src/lib/actions/items.ts](src/lib/actions/items.ts).                                                                                                       |
| S3  | **Medium**            | No app-level rate limiting on mutating Server Actions (listed in `docs/ARCHITECTURE.md`).                                                                                             | **FIXED** | Added sliding-window limiter [src/lib/utils/rate-limit.ts](src/lib/utils/rate-limit.ts) (+ [tests/unit/rate-limit.test.ts](tests/unit/rate-limit.test.ts)) wired into `createItemAction` (10/min), `createRequestAction` (20/min), `reportListingAction` (5/min), and `updateProfileAction` (15/min). |
| S4  | **Low**               | `handover.ts` server actions delegated auth checks purely to Postgres `auth.uid()` without an explicit server-action `getUser()` guard.                                               | **FIXED** | Added explicit `supabase.auth.getUser()` returning `UNAUTHORIZED` in `approveRequestAction`, `declineRequestAction`, and `confirmHandoverAction` ([src/lib/actions/handover.ts](src/lib/actions/handover.ts)).                                                                                        |
| S5  | **Info**              | `next/image` `remotePatterns` was unset for Supabase public storage URLs.                                                                                                             | **FIXED** | Configured `https://*.supabase.co/storage/v1/object/public/**` in [next.config.ts](next.config.ts).                                                                                                                                                                                                   |
| S6  | **Open (Production)** | In-memory rate limiting is per-instance only.                                                                                                                                         | **OPEN**  | Pair with Upstash Redis or Vercel Firewall WAF rate-limiting rules when deploying serverless/multi-region.                                                                                                                                                                                            |
| S7  | **Open (Live DB)**    | CSP includes `'unsafe-inline' 'unsafe-eval'` for Next.js compatibility in dev/hydration.                                                                                              | **OPEN**  | Tighten to nonce-based CSP in `middleware.ts` for hardened production if required by campus IT.                                                                                                                                                                                                       |

### Static Code Scan Results

- **`dangerouslySetInnerHTML` / `innerHTML` / `eval` / `new Function`:** 0 occurrences (no XSS sinks).
- **`SUPABASE_SERVICE_ROLE_KEY` in client bundles:** 0 occurrences (only referenced inside `supabase/functions/daily-digest/index.ts` and `.env.example`).
- **Open redirects (`?next=`):** Every redirect path passes through `sanitizeRedirectPath()` in [src/lib/validators/auth.ts](src/lib/validators/auth.ts), which rejects external hosts, `//`, `/\`, `://`, and auth-page loops.
- **SQL injection:** All queries use typed Supabase query builders or parameterized Postgres RPCs; `ilike` fallbacks strip PostgREST operators via `sanitizePostgrestIlike()` and `sanitizeAdminSearch()`.

---

## 2. Server Action Audit Matrix

| Action file                        | Auth check                                           | Zod validation                                                                    | Authorization / IDOR guard                                                          | Rate limit                       |
| ---------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------- |
| `src/lib/actions/auth.ts`          | Public (`signIn`/`signUp`); `signOut` clears session | `signInSchema`, `createSignUpSchema(allowedDomain)`                               | Exact email-domain match + `sanitizeRedirectPath`                                   | Upstream Supabase Auth           |
| `src/lib/actions/items.ts`         | `supabase.auth.getUser()`                            | `createItemServerSchema`, `updateItemServerSchema`, UUID check                    | `owner_id === user.id` (or admin), strict `{user_id}/{item_id}/` path check         | 10 / 60s (`createItemAction`)    |
| `src/lib/actions/requests.ts`      | `supabase.auth.getUser()`                            | `createRequestSchema`, `cancelRequestSchema`, `toggleSavedItemSchema`             | Blocks self-request, non-available items, duplicate requests; cancel via atomic RPC | 20 / 60s (`createRequestAction`) |
| `src/lib/actions/handover.ts`      | `supabase.auth.getUser()` + DB `auth.uid()`          | `requestRpcSchema` (UUID)                                                         | `FOR UPDATE` locking + owner/requester role checks in `0006`/`0007` RPCs            | DB-locked state machine          |
| `src/lib/actions/notifications.ts` | `supabase.auth.getUser()`                            | UUID regex                                                                        | `.eq('user_id', user.id)` + RLS                                                     | Lightweight idempotent update    |
| `src/lib/actions/profile.ts`       | `supabase.auth.getUser()`                            | `updateProfileSchema`                                                             | `.eq('id', user.id)` + `isValidAvatarPath` + `guard_profile_update` trigger         | 15 / 60s                         |
| `src/lib/actions/reports.ts`       | `supabase.auth.getUser()`                            | `reportListingSchema` (10–500 chars)                                              | Blocks self-reports, archived items, duplicate open reports, suspended users        | 5 / 60s                          |
| `src/lib/actions/admin.ts`         | `requireAdminAccess()` + DB `is_admin()`             | `adminItemModerationSchema`, `adminUserSuspendSchema`, `adminResolveReportSchema` | Server-side `role === 'admin'` + immutable `audit_logs` on every action             | Admin-only                       |

---

## 3. Database RLS & Storage Summary (`0001–0010`)

- **RLS enabled on all 11 tables:** `departments`, `categories`, `profiles`, `items`, `item_images`, `requests`, `handovers`, `saved_items`, `notifications`, `reports`, `audit_logs`.
- **Least privilege:** `anon` revoked from private/user/admin tables; `notifications` has no user INSERT policy; `saved_items` has no UPDATE policy; `audit_logs` is append-only (even admins cannot UPDATE/DELETE); all `SECURITY DEFINER` functions pin `set search_path = public`.
- **Storage buckets:**
  - `item-images`: public read; authenticated write/delete strictly inside `{auth.uid()}/`, ≤ 5 MB, `jpg/jpeg/png/webp`, blocks `..` and `\`.
  - `avatars`: public read; authenticated write/delete strictly inside `{auth.uid()}/`, ≤ 2 MB, `jpg/jpeg/png/webp`, blocks `..` and `\`.
- **Verification:** Static assertions pass in [tests/unit/rls-policy-audit.test.ts](tests/unit/rls-policy-audit.test.ts) (15/15). Live rolled-back SQL test scripts ready to execute against Supabase:
  - `supabase/tests/rls_security.test.sql`
  - `supabase/tests/handover_concurrency.test.sql`
  - `supabase/tests/admin_rls.test.sql`

---

## 4. Performance Audit

### Verified Build Footprint (`next build`)

- Shared First Load JS: **103 kB**
- Landing (`/`): **4.27 kB** route / **168 kB** First Load JS (static)
- Browse (`/browse`): **4.88 kB** route / **188 kB** First Load JS
- Item detail (`/items/[id]`): **5.98 kB** route / **193 kB** First Load JS
- Impact (`/impact`): **2.14 kB** route / **169 kB** First Load JS
- Dashboard (`/dashboard`): **5.30 kB** route / **192 kB** First Load JS
- Admin overview (`/admin`): **2.37 kB** route / **166 kB** First Load JS

### Fonts, Images & Query Indexes

- **Fonts:** `Bricolage Grotesque` and `DM Sans` loaded via `next/font/google` with `display: 'swap'` (zero render-blocking font stylesheets, zero CLS).
- **Images:** Client-side compression before upload (`src/lib/utils/image-compress.ts`), AVIF/WebP formats enabled and `remotePatterns` scoped to `*.supabase.co` in `next.config.ts`.
  - **Open optimization:** 4 secondary views (`DashboardClient.tsx`, `ItemGallery.tsx`, `ProfileClient.tsx`, `SavedItemsClient.tsx`) still render `<img>` tags (plus `Navbar.tsx` avatar). Migrate to `<Image fill sizes="...">` once live Supabase storage hostnames are active and tested.
- **Database indexes:** Verified in `0004` & `0010`: GIN `search_vector` index (`tsvector`), `pg_trgm` title index, partial indexes on `items(status, created_at)` / category / department / condition, `reports(status, created_at desc)`, partial unique open-report index, and `audit_logs(created_at desc)`.
- **Lighthouse CLI:** Not pre-installed in this offline environment (`Get-Command lighthouse` returned empty). Run against a live local/preview server:
  ```powershell
  npx lighthouse http://127.0.0.1:3000/ --only-categories=performance,accessibility --chrome-flags="--headless"
  npx lighthouse http://127.0.0.1:3000/browse --only-categories=performance,accessibility --chrome-flags="--headless"
  npx lighthouse http://127.0.0.1:3000/items/engineering-drawing-kit --only-categories=performance,accessibility --chrome-flags="--headless"
  ```
