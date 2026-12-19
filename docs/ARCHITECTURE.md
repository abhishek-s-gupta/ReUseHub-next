# ReUseHub — Architecture

## Stack
Next.js (App Router) + TypeScript (strict) · Tailwind CSS · Framer Motion · Supabase (Auth, Postgres, Storage, Realtime) · Zod + React Hook Form · Vitest (unit) · Playwright (E2E) · Deployed on Vercel.

## Folder structure
```
src/
  app/
    (marketing)/page.tsx            # landing
    (auth)/sign-in, sign-up
    browse/page.tsx
    items/[id]/page.tsx
    list/page.tsx
    dashboard/page.tsx
    impact/page.tsx
    api/ (only where server actions are not enough)
  components/ui/                     # Button, Card, Tag, Input...
  components/features/               # ItemCard, RequestList, Chart...
  lib/supabase/ (client.ts, server.ts, middleware.ts)
  lib/validators/                    # zod schemas
  lib/actions/                       # server actions: items, requests, notifications
  styles/tokens.css
supabase/migrations/
tests/ (unit, e2e)
docs/
```

## Data model (Postgres)
```sql
create type item_status as enum ('available','reserved','handed_over','archived');
create type request_status as enum ('pending','approved','declined','cancelled','completed');

create table departments (id serial primary key, name text unique not null);
create table categories  (id serial primary key, name text unique not null);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null, department_id int references departments,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz default now()
);

create table items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text, category_id int references categories,
  department_id int references departments,
  condition text not null check (condition in ('like_new','good','fair')),
  pickup_spot text not null, status item_status not null default 'available',
  created_at timestamptz default now()
);
create table item_images (id uuid primary key default gen_random_uuid(),
  item_id uuid references items on delete cascade, path text not null, position int default 0);

create table requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items on delete cascade,
  requester_id uuid not null references profiles on delete cascade,
  message text, status request_status not null default 'pending',
  created_at timestamptz default now(),
  unique (item_id, requester_id)
);
create table handovers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique references requests, item_id uuid references items,
  owner_confirmed_at timestamptz, requester_confirmed_at timestamptz,
  completed_at timestamptz
);
create table saved_items (user_id uuid references profiles, item_id uuid references items, primary key (user_id,item_id));
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  type text not null, payload jsonb not null default '{}', read_at timestamptz,
  created_at timestamptz default now()
);
```

## Row-level security (every table enabled)
- profiles: read all authenticated; update own.
- items: read all authenticated (except archived → owner/admin); insert/update/delete own; admin all.
- requests: requester and item owner can read; requester inserts (not on own item); owner updates status; requester can cancel.
- notifications: user reads/updates own only.
- storage bucket `item-images`: public read, authenticated write to own folder `{user_id}/…`.

## Business rules (enforce in DB function or server action, in one transaction)
- Approve request: set request `approved`, item `reserved`, all other pending requests for item `declined`, create notifications.
- Handover completes only when both confirmations exist → item `handed_over`, request `completed`.
- A user cannot request their own item or request twice.

## Realtime
Subscribe to `notifications` for the signed-in user (bell updates live) and to `requests` on the owner's dashboard.

## Security
Zod validation on every server action; auth check at the top of each action; env secrets server-only; rate-limit mutations; sanitise text output; no service-role key in client bundles.

## Testing
Unit: validators, state-transition helpers. E2E (Playwright): sign up → list → request → approve → confirm handover → impact counts update.

## Trust, Safety & Feedback Schema (Phase 16 — Migration `0014`)
- `public.pickup_spots`: admin-managed public campus locations (`Central Library Desk`, `Main Canteen Plaza`, etc.).
- `public.user_blocks (blocker_id, blocked_id)`: RLS scoped to blocker/admin; `trg_block_blocked_user_request` blocks requests both ways.
- `public.reports`: extended with nullable `item_id` and `target_user_id` (`check (item_id is not null or target_user_id is not null)`).
- `public.handover_feedback`: private comments (`SELECT` restricted to author or admin); aggregate-only `get_owner_feedback_summary(owner_id)` returns percentage only when `totalRatings >= 3`.
- `public.rate_limit_events` + `public.check_db_rate_limit(action, limit, window_seconds)`: DB-backed per-user hourly rate limits.
- Triggers `trg_flag_user_on_feedback` and `trg_flag_user_on_report` set `profiles.flagged_for_review = true` automatically.
