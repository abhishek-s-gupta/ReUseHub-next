# ReUseHub — 5-Minute Live Demo Script (`DEMO_SCRIPT.md`)

**Goal:** Show how students pass usable lab kits, books, and tools across campus with **zero friction**, **verified trust**, and **measurable impact**.

**Pre-demo prep (2 minutes before going on stage):**

1. Ensure migrations `0001–0010`, `supabase/seed.sql`, and `supabase/seed_demo.sql` are applied.
2. Open **two browser windows** side by side (or one normal + one incognito):
   - **Window A (Owner — Aarav):** Signed in as `aarav@college.edu` / `ReUseHubDemo!2026`.
   - **Window B (Requester — Meera):** Signed in as `meera@college.edu` / `ReUseHubDemo!2026`.
3. Have a sample photo ready on Desktop for the live listing step.
4. Optional **Admin tab:** Signed in as `rohan@college.edu` / `ReUseHubDemo!2026`.

---

## Walkthrough (5:00 total)

### 0:00 – 0:45 · Problem & Landing Page

- **Show:** `/` on Window A.
- **Say:** _"Every semester, students throw away or stash working Arduino kits, drafters, calculators, and textbooks — while incoming batches buy the exact same items new. ReUseHub is a campus-only platform that keeps gear circulating and records every handover."_
- **Click:** Scroll briefly past the hero collage → marquee → bento grid → **Browse items** (`/browse`).

### 0:45 – 1:45 · List an Item with a Photo (Window A — Aarav)

- **Click:** Nav → **List an item** (`/list`).
- **Action:**
  1. Drag/drop a photo into the dropzone (point out client-side compression & live preview card updating in real time).
  2. Enter Title: `ESP32 IoT Dev Kit`
  3. Category: `Electronics` · Department: `ECS` · Condition: `Like new` · Pickup spot: `IDEA Lab Desk 2`.
  4. Click **List item**.
- **Highlight:** Toast confirms creation, redirects straight to `/items/[id]`. If any upload step fails, both the DB row and storage files roll back atomically (no half-created listings).

### 1:45 – 2:30 · Discover & Request (Window B — Meera)

- **Click:** On Window B, open `/browse`, type `ESP32` into the search bar (note debounced Postgres full-text search & URL query params for shareable links!).
- **Click:** Open the **ESP32 IoT Dev Kit** card.
- **Action:** Enter message `"Need this for our Semester 4 sensor lab!"` → click **Request this item**.
- **Highlight:** Button immediately switches to **Requested** with a **Cancel request** option; Aarav's notification bell in Window A lights up live via **Supabase Realtime**.

### 2:30 – 3:15 · Approve & Atomic Race Safety (Window A — Aarav)

- **Click:** Window A → Notification bell dropdown → click the new request notification → jumps to `/items/[id]` (or go to **My hub** `/dashboard`).
- **Action:** In **Incoming requests**, click **Approve** → **Confirm approve**.
- **Highlight:** In a **single Postgres transaction** with `FOR UPDATE` row locking: the request becomes `approved`, the item becomes `reserved`, all competing pending requests auto-decline, and notifications fire to everyone affected. Two concurrent approvals can never both succeed.

### 3:15 – 4:00 · Two-Sided Handover Confirmation

- **Action (Window A — Aarav):** Click **Confirm handover** → confirm. Timeline updates to waiting on requester.
- **Action (Window B — Meera):** Refresh/view `/items/[id]`, click **Confirm handover** → confirm.
- **Highlight:** Only when **both parties** confirm does the handover complete (`handed_over` / `completed`), `handovers.completed_at` is stamped, and the item enters the permanent reuse log.

### 4:00 – 4:40 · Live Impact & Admin Moderation

- **Click:** **Impact** (`/impact`).
- **Say:** _"Every number comes straight from Postgres SQL views — by-department bars, by-category donut chart, campus total, and your personal reuse count. Our completed ESP32 handover just incremented the live campus counter."_
- **Click (Optional Admin tab — Rohan):** Open `/admin` → show KPI overview → click **Reports** tab → show the open seeded report on `Old Workshop Safety Goggles` → click **Dismiss** or **Resolve & archive** → open **Audit log** tab (`/admin/audit`) to show the immutable who/what/when entry.

### 4:40 – 5:00 · Close & Reliability

- Mention **Security & Quality**: strict college-domain sign-up (`@college.edu`), RLS on all 11 tables + storage buckets, HTTP security headers (CSP, HSTS, `X-Frame-Options`), `/health` monitoring endpoint, 84 unit tests, and Playwright E2E coverage across desktop (`1280px`) and mobile (`390px`).

---

## Likely Judge Questions & Crisp Answers

1. **Why not just use a WhatsApp group?**
   WhatsApp messages vanish in chat scroll, have no search/category filters, no availability status (people ping about already-taken items), and zero impact tracking. ReUseHub gives structured state machines (`available → reserved → handed_over`) and verified campus impact metrics.
2. **How do you prevent outsiders or scammers from joining?**
   Sign-up strictly enforces `ALLOWED_EMAIL_DOMAIN` on both client and server (exact domain match, rejecting spoofs like `user@college.edu.evil.com`), plus Supabase email confirmation, reporting queue, and admin suspension.
3. **What if two people approve or grab the same item at the exact same millisecond?**
   Approvals run inside a single transactional Postgres `SECURITY DEFINER` RPC (`approve_request`) that acquires a `FOR UPDATE` row lock on `items` before reading `requests`. Only one winner succeeds; the second receives a clean conflict error.
4. **How do you stop a user from reading another student's notifications or editing someone else's listing?**
   Every one of the 11 tables has Postgres Row-Level Security (RLS) enabled, column-immutability triggers (`guard_*`), own-folder storage policies blocking `..` / `\`, and server-side ownership checks on every mutation.
5. **Can an admin tamper with moderation history?**
   No. `public.audit_logs` is append-only with no INSERT/UPDATE/DELETE policies for users and a `BEFORE UPDATE OR DELETE` trigger (`trg_immutable_audit_logs`) that raises an exception even for admins.
6. **What happens if a photo uploads but saving the database row fails?**
   `createItemAction` tracks created rows/paths and rolls back both the database insert and strictly owned uploaded storage files atomically so no half-created listings remain.
7. **How does the app perform on mobile / slow campus Wi-Fi?**
   Responsive mobile-first layouts tested at `390px` (bottom-sheet filter drawer, 44px tap targets), client-side image compression before upload, `next/font` zero-CLS fonts, `next/image` AVIF/WebP config, and lightweight bundles (103 kB shared First Load JS).
8. **Is it accessible?**
   Yes — WCAG AA contrast mathematically verified across all token pairs (`ink` on `persimmon` 5.95:1, `ink` on `butter` 12.63:1), accessible data tables behind charts, visible focus rings, keyboard Escape handling, and full `prefers-reduced-motion` support.
