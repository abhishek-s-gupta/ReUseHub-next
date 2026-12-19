# ReUseHub — Product Requirements Document

**Theme:** Digital Empowerment for All · **Context:** IDEA Lab-1 · **Type:** Responsive web app (PWA-ready)

## 1. Problem
Students and departments discard usable lab kits, books, tools and project materials every semester, while others buy the same things new. There is no trusted, campus-only channel to pass them on.

## 2. Solution
A campus-only platform where members **list → discover → request → approve → hand over**, and every handover is recorded in a reuse log that shows impact.

## 3. Users and roles
| Role | Can do |
|---|---|
| Member (student/staff) | Browse, list, request, approve own items, see own hub |
| Admin | Everything a Member can, plus remove listings, suspend users, view all stats |

Sign-up is restricted to the college email domain (configurable via env).

## 4. Core flows
1. **List:** Member uploads up to 4 photos, fills name, category, department, condition, pickup spot, notes. Listing is `available`.
2. **Discover:** Browse with search, category, department, condition filters, sort, pagination.
3. **Request:** Member sends a request with a message. Item stays `available` until one request is approved.
4. **Approve:** Owner approves one request. Item becomes `reserved`; other pending requests auto-decline with a notification.
5. **Hand over:** Both parties confirm. Item becomes `handed_over`; a reuse-log entry is created.
6. **Impact:** Counts by department and category, personal and campus totals.

## 5. State machines
- Item: `available → reserved → handed_over`; owner may `archive` from `available`/`reserved`; `reserved → available` if the approved request is cancelled.
- Request: `pending → approved | declined | cancelled`; `approved → completed | cancelled`.

## 6. Screens and every button (must all work)
**Landing:** Browse items → /browse · List an item → /list (auth gate) · nav links · Sign in · View all → /browse · item cards → /items/[id] · CTA → /list.
**Sign in / Sign up:** Submit (validate, show errors) · Create account toggle · Sign out in nav.
**Browse:** search (debounced), category chips, department select, condition chips, sort, pagination, card click, empty state, clear filters.
**Item detail:** Request this item (modal-less inline form, disabled for own item/after request), Save/unsave, Cancel request, owner actions (Edit, Archive), similar items.
**List an item:** photo upload (drag/drop + picker, preview, remove), form validation, live preview, submit, success redirect.
**Dashboard:** KPI cards (real counts), reuse chart (from DB), Approve/Decline request, Confirm handover, listing cards with Edit/Archive.
**Impact:** department bars, category donut, totals — all from DB.
**Notifications:** bell with unread count, mark as read, mark all read.

## 7. Non-functional
- WCAG AA contrast, keyboard navigation, visible focus, `prefers-reduced-motion` respected.
- Lighthouse ≥ 90 performance/accessibility on landing and browse.
- Image uploads ≤ 5 MB, jpeg/png/webp only.
- Server-side validation on every mutation; RLS on every table.

## 8. Out of scope (v1)
Payments, chat threads (use request message + notifications), multi-campus, native apps.

## 9. Success metrics
Items listed, request-to-approval rate, handover completion rate, items reused per department.

## Trust, Safety & Feedback (Phase 16)
- Public campus pickup spots (`pickup_spots`, admin-managed) with warnings against home or hostel-room addresses in free text.
- Dismissible first-request/approval campus safety reminder.
- User blocking (`user_blocks`) preventing requests from blocked users, plus user reporting (`reports.target_user_id`).
- Database-backed per-user hourly rate limits (`rate_limit_events` + `check_db_rate_limit`).
- Private post-handover feedback (`handover_feedback`: `yes` / `mostly` / `no` + optional comment ≤ 200 chars), showing an aggregate "as described" percentage once ≥ 3 ratings exist.
- Automatic admin review flagging (`profiles.flagged_for_review`) after repeated `'no'` ratings or multiple reports.
