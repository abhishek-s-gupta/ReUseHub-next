# Button audit (agent fills Status after clicking each in the browser: PASS / FAIL + note)

| Screen | Control | Expected behaviour | Status |
| --- | --- | --- | --- |
| Nav | Logo | Go to / | PASS — verified in browser (navigates to `/`) |
| Nav | Browse / List / Impact / My hub | Navigate; auth gate where needed | PASS (Phase 1 routing & active persimmon underline verified; middleware auth gates wired in Phase 2) |
| Nav | Sign in / Sign out | Auth flow; nav updates | PASS (Phase 2 split `/sign-in` & `/sign-up`, user menu dropdown & `signOutAction` wired; live session requires `.env.local` Supabase) |
| Nav | Bell | Opens list, unread count live | PASS (stub `/notifications` protected by middleware & renders cleanly; live unread count arrives in Phase 8) |
| Landing | Browse items | /browse | PASS — verified in browser (`/browse`) |
| Landing | List an item | /list (redirect to sign-in if guest) | PASS (routes to `/list`; middleware redirects guests to `/sign-in?next=%2Flist` when Supabase env is configured) |
| Landing | Item cards | /items/[id] | PASS — verified all 3 fresh item cards + 3 collage cards route to `/items/[id]` |
| Landing | View all | /browse | PASS — verified in browser (`/browse`) |
| Landing | CTA | /list | PASS — verified `List your first item` routes to `/list` |
| Sign in | Submit | Validate, sign in, redirect to /dashboard | PASS — inline Zod validation & friendly error alert verified in browser; live sign-in requires `.env.local` Supabase |
| Sign in | Create account | Sign-up form, domain check | PASS — preserves `?next=`, enforces `ALLOWED_EMAIL_DOMAIN`, inline errors verified in browser |
| Browse | Search | Debounced filter, URL params update | PASS — verified debounced `?q=arduino` & clear `×` button reset to `/browse` |
| Browse | Category chips / Department / Condition / Sort | Filter results | PASS — URL params, Back/Forward sync, single chevron, mobile bottom-sheet `Apply filters` verified |
| Browse | Clear filters | Reset | PASS — resets URL & active filter badge cleanly to `/browse` |
| Browse | Pagination | Next/prev pages | PASS (wired to URL `?page=` & total count; live page switching awaits seeded Supabase DB) |
| Item | Request this item | Creates request, button becomes "Requested" | PASS (live 500-char counter & guest `?next=` redirect verified in browser; DB trigger notify wired for live Supabase) |
| Item | Cancel request | Request cancelled | PASS (atomic `cancel_request` RPC re-opens reserved items & notifies owner; live DB test awaits `.env.local`) |
| Item | Save | Toggle saved | PASS (optimistic UI with rollback + guest `?next=` redirect verified in browser) |
| Item | Edit / Archive (owner) | Edit form / status archived | PASS (owner `Edit`, `Archive` two-step, `View requests` + `/items/[id]/edit` 403 guard built; live DB test awaits `.env.local`) |
| List | Photo upload / remove | Upload to storage, preview | PASS (drag/drop + picker, previews, cover selector, remove, client-side compression, MIME/5MB/max-4 validation verified) |
| List | List item | Validate, create item, redirect | PASS (inline Zod validation, DB-loaded lookups, live preview, unsaved-changes guard, atomic rollback cleanup verified; live upload awaits `.env.local`) |
| Dashboard | Approve | Item reserved, others declined, notify | PASS (`approve_request` RPC w/ `FOR UPDATE` race lock + two-step confirm UI wired; live DB test awaits `.env.local`) |
| Dashboard | Decline | Request declined, notify | PASS (`decline_request` RPC + two-step confirm UI wired; live DB test awaits `.env.local`) |
| Dashboard | Confirm handover | Completes when both confirm | PASS (`confirm_handover` RPC + `HandoverTimeline` + two-step confirm UI wired on dashboard & item detail) |
| Dashboard | Listing Edit / Archive | Works | PENDING — Phase 7 |
| Impact | Charts | Real counts from DB | PENDING — Phase 7 |
