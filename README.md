# ReUseHub

Campus-only platform where students and departments pass on usable lab kits, books, tools, and project materials — with every handover recorded in a reuse log.

**Theme:** Digital Empowerment for All · **Context:** IDEA Lab-1

## Current Status — All 12 Phases Built, Tested & Audited

- **Phase 1:** Next.js App Router (TypeScript strict), Tailwind tokens (`src/styles/tokens.css`), `Bricolage Grotesque` + `DM Sans`, reusable UI kit (`Button`, `Card`, `Tag`, `Input`, `Select`, `Textarea`, `Skeleton`, `Toast`, `CountUp`, reduced-motion helpers), sticky navbar + wordmark footer, and editorial landing page.
- **Phase 2 & Security Audit:** Supabase migrations (`0001`–`0003`), `handle_new_user` profile trigger, strict RLS + guard triggers on every table, `item-images` storage bucket policies, idempotent `supabase/seed.sql` (departments, categories, 3 demo users, 12 campus items), typed browser/server Supabase clients, session-refreshing middleware protecting `/list`, `/dashboard`, `/notifications`, `/saved`, and `/profile`, split-screen `/sign-in` & `/sign-up`, and SQL/unit security tests (`docs/SECURITY_AUDIT.md`).
- **Phase 3:** `/list` creation flow with drag/drop photo compression, live preview card, unsaved-changes warning, atomic rollback cleanup, and `/items/[id]/edit` with 403 non-owner guard.
- **Phase 4:** `/browse` with server-side URL params, Postgres FTS (`0004`) + `ilike` fallback, chips, sort, pagination, and mobile bottom-sheet filter drawer.
- **Phase 5:** `/items/[id]` gallery, request form, optimistic save toggle, dynamic OG metadata, similar items, and owner-notification DB trigger (`0005`).
- **Phase 6 & RPC Hardening:** Transactional `approve_request`, `decline_request`, `cancel_request`, and `confirm_handover` RPCs (`0006`–`0007`) with `FOR UPDATE` locks, `HandoverTimeline`, and concurrency tests.
- **Phase 7:** `/dashboard` (KPIs, reuse bar chart, incoming/my/saved tabs, reuse log, settings) and `/impact` (by-department bars, by-category donut, campus vs your totals) backed by SQL views/RPCs (`0008`).
- **Phase 8:** Live `NotificationBell` dropdown (Supabase Realtime + unread badge + mark one/all read), paginated `/notifications`, `/saved` with optimistic unsave, `/profile` with name/department edit, `avatars` bucket upload (`0009`, <= 2 MB), own listings & reuse count, and optional `supabase/functions/daily-digest` Edge Function behind `ENABLE_DAILY_DIGEST_EMAIL=false` (off by default).
- **Phase 9:** Server-guarded `/admin` console (`role=admin` enforced in layout, RPCs, and RLS): platform stats (`/admin`), searchable listings archive/remove (`/admin/listings`), user suspend/unsuspend (`/admin/users`), reports queue (`/admin/reports`), immutable append-only `audit_logs` (`/admin/audit`), `Report listing` inline form on `/items/[id]`, migration `0010`, and `supabase/tests/admin_rls.test.sql`.
- **Phase 10:** Visual polish — brand `not-found.tsx`, `error.tsx`, `global-error.tsx`, dynamic 1200×630 `opengraph-image.tsx` + Twitter card metadata, unique `<title>` per route (incl. all `/admin/*` tabs), 250ms route transitions respecting `prefers-reduced-motion`, content-shaped skeletons across all admin sub-routes, `text-wrap: balance`/`pretty` typography rules, and WCAG AA contrast hardening (`text-mute` replacing translucent `mute/70–80`).
- **Phase 11:** Automated testing — `pnpm run check` (`lint && typecheck && test && test:e2e`), 10 Vitest unit suites (80/80 tests), and Playwright Chromium E2E suites across `desktop-1280` and `mobile-390` (`tests/e2e/landing.spec.ts`, `tests/e2e/ui-audit.spec.ts`, `tests/e2e/core-flows.spec.ts` covering flows a–h, with live Supabase lifecycle a–f automatically gated when `.env.local` is absent).
- **Phase 12:** Final security & performance audit ([AUDIT.md](AUDIT.md)) — HTTP security headers (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, `COOP`), `next/image` `remotePatterns`, sliding-window server-action rate limiting, unvalidated cleanup path fix in `createItemAction`, explicit `getUser()` guards in `handover.ts`, and unit tests for headers & rate limits.

### Optional Daily Email Digest Edge Function

`supabase/functions/daily-digest/index.ts` is **disabled by default**. To enable it on a linked Supabase project:

```bash
supabase functions deploy daily-digest
supabase secrets set ENABLE_DAILY_DIGEST_EMAIL=true DAILY_DIGEST_SECRET=your-secret RESEND_API_KEY=your-key
```

Trigger with `Authorization: Bearer <DAILY_DIGEST_SECRET>`. While `ENABLE_DAILY_DIGEST_EMAIL` is `false` or unset, requests return `{ skipped: true }`.

### Supabase Setup (Phase 2+)

1. Copy `.env.example` to `.env.local` and fill in your Supabase URL, anon key, and `ALLOWED_EMAIL_DOMAIN`.
2. Run migrations and seed against your local or linked Supabase project:
   ```bash
   supabase db reset
   ```
3. Regenerate TypeScript database types after schema changes:
   ```bash
   pnpm run db:types
   ```

Demo accounts seeded in `supabase/seed.sql` (**local dev only**):

- `aarav@college.edu` / `ReUseHubDemo!2026` (ECS member)
- `meera@college.edu` / `ReUseHubDemo!2026` (Mechanical member)
- `rohan@college.edu` / `ReUseHubDemo!2026` (Library admin)

## Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (strict)
- **Styling:** Tailwind CSS 3 + CSS custom properties (`src/styles/tokens.css`)
- **Motion:** Framer Motion + CSS keyframes (respects `prefers-reduced-motion`)
- **Forms & Validation:** React Hook Form + Zod (ready for Phases 2–3)
- **Testing:** Vitest + Testing Library (unit), Playwright (E2E)
- **Database & Auth (Phase 2+):** Supabase

## Getting Started

1. **Install dependencies:**

   ```bash
   pnpm install
   ```

2. **Configure environment variables (optional in Phase 1, required in Phase 2+):**

   ```bash
   cp .env.example .env.local
   ```

3. **Run the development server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command             | Description                                    |
| ------------------- | ---------------------------------------------- |
| `pnpm dev`          | Start Next.js dev server (Turbopack)           |
| `pnpm build`        | Build production bundle                        |
| `pnpm start`        | Start production server                        |
| `pnpm lint`         | Run ESLint with `--max-warnings=0`             |
| `pnpm typecheck`    | Run TypeScript compiler check (`tsc --noEmit`) |
| `pnpm format`       | Format files with Prettier                     |
| `pnpm format:check` | Verify Prettier formatting                     |
| `pnpm test`         | Run Vitest unit tests                          |
| `pnpm test:e2e`     | Run Playwright E2E tests (1280px & 390px)      |
| `pnpm run check`    | Run lint, typecheck, unit tests & E2E tests    |

## Project Structure

```text
src/
  app/
    (marketing)/page.tsx      # Landing page
    (auth)/sign-in, sign-up   # Phase 2 stubs
    browse/page.tsx           # Phase 4 stub
    items/[id]/page.tsx       # Phase 5 stub
    list/page.tsx             # Phase 3 stub
    dashboard/page.tsx        # Phase 7 stub
    impact/page.tsx           # Phase 7 stub
    layout.tsx                # Fonts, MotionConfig, Navbar, Footer
    globals.css               # Tailwind layers + token import + animations
  components/
    ui/                       # Button, Card, Tag, Input, Select, Textarea, Motion
    layout/                   # Navbar, Footer
    features/                 # HeroCollage, RotatingBadge, MarqueeBand, ItemCard, Illustrations
  lib/
    data/sample-landing.ts    # Phase 1 local constants ONLY
    utils.ts                  # cn() class helper
  styles/
    tokens.css                # Exact tokens from docs/DESIGN.md
tests/
  unit/                       # Vitest unit tests
  e2e/                        # Playwright E2E tests
docs/
  PRD.md
  DESIGN.md
  ARCHITECTURE.md
  AGENTS.md
BUTTON_AUDIT.md
```

## Roadmap

1. **Phase 1 (Built):** Project foundation & design system
2. **Phase 2 (Built + Hardened):** Supabase schema + Auth + RLS security audit
3. **Phase 3 (Built):** List an item
4. **Phase 4 (Built):** Browse & filters
5. **Phase 5 (Built):** Item detail + requests
6. **Phase 6 (Built + Hardened):** Approval + handover RPCs
7. **Phase 7 (Built):** Dashboard + impact
8. **Phase 8 (Built):** Notifications, saved items, profile & optional digest Edge Function
