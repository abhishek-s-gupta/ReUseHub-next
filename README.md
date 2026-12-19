# ReUseHub

Campus-only platform where students and departments pass on usable lab kits, books, tools, and project materials — with every handover recorded in a reuse log.

**Theme:** Digital Empowerment for All · **Context:** IDEA Lab-1

## Current Status — Phase 1 Complete

Phase 1 delivers the project foundation and design system only:

- Next.js (App Router) with TypeScript strict mode
- Tailwind CSS wired to exact design tokens in `src/styles/tokens.css`
- `Bricolage Grotesque` and `DM Sans` loaded via `next/font/google`
- Reusable UI primitives in `src/components/ui` (`Button`, `Card`, `Tag`, `Input`, `Select`, `Textarea`, `Skeleton`, `Toast`, and `prefers-reduced-motion`-safe motion helpers)
- Global layout with sticky navigation (active-link underline, responsive mobile drawer) and large wordmark footer
- Editorial landing page matching the design spec (local sample constants in `src/lib/data/sample-landing.ts`, clearly marked until Supabase arrives in Phase 2)
- Placeholder routes for `/browse`, `/list`, `/impact`, `/dashboard`, `/sign-in`, `/sign-up`, and `/items/[id]` so no link is dead
- ESLint, Prettier, Vitest, and Playwright configured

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
