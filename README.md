<div align="center">

<img src="assets/hero.svg" alt="ReUseHub: campus stuff deserves a second life" width="100%">

<br>

![Status](https://img.shields.io/badge/status-in%20development-FF5A2C?style=for-the-badge&labelColor=16130F)
![Next.js](https://img.shields.io/badge/Next.js-16130F?style=for-the-badge&logo=nextdotjs&logoColor=F1ECE2)
![TypeScript](https://img.shields.io/badge/TypeScript-0F3D36?style=for-the-badge&logo=typescript&logoColor=F1ECE2)
![Supabase](https://img.shields.io/badge/Supabase-16130F?style=for-the-badge&logo=supabase&logoColor=F4D35E)
![License](https://img.shields.io/badge/license-MIT-F4D35E?style=for-the-badge&labelColor=16130F)

**[Live demo](https://YOUR-LIVE-LINK)** &nbsp;·&nbsp; **[Demo video](https://YOUR-VIDEO-LINK)** &nbsp;·&nbsp; **[Docs](docs/)** &nbsp;·&nbsp; **[Report a bug](../../issues)**

</div>

<img src="assets/divider.svg" width="100%" alt="">

## The problem

Every semester, usable lab kits, textbooks, drawing tools and project materials end up in cupboards or bins, while someone else on the same campus buys the same thing new. There was no trusted, campus-only place to pass them on.

## The idea

**ReUseHub** is a campus-only marketplace where members **list what they no longer need, find what they do, request it, and hand it over**. Every confirmed handover is recorded in a reuse log, so the impact becomes visible.

> Theme: *Digital Empowerment for All* (IDEA Lab-1)

<img src="assets/flow.svg" width="100%" alt="List, Discover, Approve, Hand over">

<img src="assets/divider.svg" width="100%" alt="">

## Features

<img src="assets/features.svg" width="100%" alt="Approval flow, pickup spots, reuse log, wanted board">

| | |
|---|---|
| **Listings with photos** | Up to 4 photos, condition, category, department and pickup spot |
| **Search and filters** | Full-text search, URL-driven filters, shareable links |
| **Request and approve** | One approved request per item; the rest auto-decline in one database transaction |
| **Two-sided handover** | Both people confirm before the reuse is recorded |
| **Wanted board** | Post what you need; new listings trigger match notifications |
| **AI listing assist** | Upload a photo, get an editable title, category and description suggestion |
| **Realtime notifications** | Bell with live unread count |
| **Admin tools** | Reports, moderation, audit log |
| **Accessible by default** | AA contrast, keyboard navigation, reduced-motion support |

## Screens

<!-- Replace with real screenshots from the finished app. Save them in docs/screens -->
| Landing | Browse | Item |
|:--:|:--:|:--:|
| <img src="docs/screens/landing.png" width="280" alt="Landing"> | <img src="docs/screens/browse.png" width="280" alt="Browse"> | <img src="docs/screens/item.png" width="280" alt="Item detail"> |

| List an item | Dashboard | Impact |
|:--:|:--:|:--:|
| <img src="docs/screens/list.png" width="280" alt="List an item"> | <img src="docs/screens/dashboard.png" width="280" alt="Dashboard"> | <img src="docs/screens/impact.png" width="280" alt="Impact"> |

<img src="assets/divider.svg" width="100%" alt="">

## Tech stack

<img src="assets/stack.svg" width="100%" alt="Next.js, TypeScript, Tailwind CSS, Supabase, PostgreSQL, Framer Motion, Zod, Playwright, Vitest, Vercel">

## How it works under the hood

```mermaid
flowchart LR
  U[Member] --> W[Next.js App Router]
  W -->|server actions + Zod| S[(Supabase Postgres)]
  W --> A[Supabase Auth]
  W --> ST[Supabase Storage]
  S -->|RLS on every table| S
  S -->|Realtime| W
  W -.->|photo to suggestions| AI[Anthropic API]
```

**Item lifecycle**

```mermaid
stateDiagram-v2
  [*] --> available
  available --> reserved: owner approves a request
  reserved --> available: approved request cancelled
  reserved --> handed_over: both confirm handover
  available --> archived: owner archives
  reserved --> archived: owner archives
  handed_over --> [*]
```

**Data model (core)**

```mermaid
erDiagram
  PROFILES ||--o{ ITEMS : owns
  ITEMS ||--o{ ITEM_IMAGES : has
  ITEMS ||--o{ REQUESTS : receives
  PROFILES ||--o{ REQUESTS : makes
  REQUESTS ||--o| HANDOVERS : completes
  PROFILES ||--o{ NOTIFICATIONS : gets
  PROFILES ||--o{ WANTED_POSTS : posts
  WANTED_POSTS ||--o{ WANTED_OFFERS : receives
```

### Engineering decisions worth noting

- **Business rules live in the database.** Approve, decline, cancel and confirm run as Postgres functions in a single transaction, so two simultaneous approvals cannot both win.
- **Row-level security on every table.** The client never gets more than the policies allow.
- **Validate twice.** Zod on the client for UX, Zod on the server for safety.
- **AI is optional and untrusted.** Model output is parsed and validated; if the API fails, the manual form still works.
- **Motion respects the user.** All looping animation stops under `prefers-reduced-motion`.

## Quick start

```bash
git clone https://github.com/abhishek-s-gupta/reusehub.git
cd reusehub
cp .env.example .env.local     # add your Supabase keys
npm install
npm run dev
```

Open <http://localhost:3000>.

<details>
<summary><b>Environment variables</b></summary>

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Admin tasks and seeding |
| `ALLOWED_EMAIL_DOMAIN` | server | Restricts sign-up to the college domain |
| `ANTHROPIC_API_KEY` | **server only** | AI listing assist |

</details>

<details>
<summary><b>Scripts</b></summary>

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run check` | Lint, typecheck, unit and end-to-end tests |
| `npm run seed` | Fill the database with demo data |

</details>

## Testing

- **Unit (Vitest):** validators, state transitions, filters
- **End to end (Playwright):** sign up, list, request, approve, confirm handover, impact numbers update, blocked-domain sign-up, logged-out redirects
- **Manual button audit:** every control is tracked in [`docs/BUTTON_AUDIT.md`](docs/BUTTON_AUDIT.md)

## Impact (pilot)

<!-- Fill with REAL numbers after the pilot. Never publish sample numbers as results. -->

| Metric | Value |
|---|---|
| Pilot department | `[ENTER]` |
| Active members | `[ENTER]` |
| Items listed | `[ENTER]` |
| Handovers completed | `[ENTER]` |
| Estimated money saved | `[ENTER]` (estimate; method in [docs](docs/)) |

## Roadmap

- [x] Design system and landing page
- [ ] Auth and database with RLS
- [ ] Listings, browse and search
- [ ] Requests, approval and handover
- [ ] Dashboard and impact
- [ ] Notifications, saved items and profile
- [ ] Wanted board
- [ ] AI listing assist
- [ ] Admin moderation
- [ ] Pilot on campus

## Project structure

```text
src/
  app/            routes (landing, browse, items, list, dashboard, impact, admin)
  components/     ui primitives and feature components
  lib/            supabase clients, validators, server actions
supabase/         migrations and seed
tests/            unit and e2e
docs/             PRD, design system, architecture, screens
```

## Documentation

[PRD](docs/PRD.md) · [Design system](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Button audit](docs/BUTTON_AUDIT.md)

<img src="assets/divider.svg" width="100%" alt="">

<div align="center">

**Built by [Abhishek Gupta](https://github.com/abhishek-s-gupta)**
B.Tech ECSE, University of Mumbai

<sub>If this idea helps your campus too, give it a star.</sub>

</div>
