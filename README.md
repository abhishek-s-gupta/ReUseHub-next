# ReUseHub

Campus-only platform where students and departments pass on usable lab kits, books, tools, and project materials — with every handover recorded in a reuse log.

**Theme:** Digital Empowerment for All · **Context:** IDEA Lab-1

## Current Status — Phase 2 Complete

- **Phase 1:** Next.js App Router (TypeScript strict), Tailwind tokens (`src/styles/tokens.css`), `Bricolage Grotesque` + `DM Sans`, reusable UI kit (`Button`, `Card`, `Tag`, `Input`, `Select`, `Textarea`, `Skeleton`, `Toast`, reduced-motion helpers), sticky navbar + wordmark footer, and editorial landing page.
- **Phase 2:** Supabase migrations (`supabase/migrations/202612190001_initial_schema.sql`, `202612190002_rls_and_storage.sql`), `handle_new_user` profile trigger, strict RLS on every table, `item-images` storage bucket policies, idempotent `supabase/seed.sql` (departments, categories, 3 demo users, 12 campus items), typed browser/server Supabase clients, session-refreshing middleware protecting `/list`, `/dashboard`, and `/notifications`, editorial split-screen `/sign-in` & `/sign-up` screens with Zod + React Hook Form and `ALLOWED_EMAIL_DOMAIN` enforcement, user menu with sign-out, generated types (`src/lib/supabase/database.types.ts`), and unit tests.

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
| `pnpm test:e2e`     | Run Playwright E2E tests                       |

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

1. **Phase 1 (Done):** Project foundation & design system
2. **Phase 2:** Supabase schema + Auth
3. **Phase 3:** List an item
4. **Phase 4:** Browse & filters
5. **Phase 5:** Item detail + requests
6. **Phase 6:** Approval + handover
7. **Phase 7:** Dashboard + impact
8. **Phase 8:** Notifications + polish
