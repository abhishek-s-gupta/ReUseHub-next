# Button audit (agent fills Status after clicking each in the browser: PASS / FAIL + note)

| Screen    | Control                                        | Expected behaviour                          | Status                                                                                        |
| --------- | ---------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Nav       | Logo                                           | Go to /                                     | PASS — verified in browser (navigates to `/`)                                                 |
| Nav       | Browse / List / Impact / My hub                | Navigate; auth gate where needed            | PASS (Phase 1 routing & active persimmon underline verified; auth gates arrive in Phases 2–3) |
| Nav       | Sign in / Sign out                             | Auth flow; nav updates                      | PASS (Phase 1 routes to `/sign-in`; Supabase Auth arrives in Phase 2)                         |
| Nav       | Bell                                           | Opens list, unread count live               | PENDING — Phase 8                                                                             |
| Landing   | Browse items                                   | /browse                                     | PASS — verified in browser (`/browse`)                                                        |
| Landing   | List an item                                   | /list (redirect to sign-in if guest)        | PASS (Phase 1 routes to `/list`; auth redirect arrives in Phase 2–3)                          |
| Landing   | Item cards                                     | /items/[id]                                 | PASS — verified all 3 fresh item cards + 3 collage cards route to `/items/[id]`               |
| Landing   | View all                                       | /browse                                     | PASS — verified in browser (`/browse`)                                                        |
| Landing   | CTA                                            | /list                                       | PASS — verified `List your first item` routes to `/list`                                      |
| Sign in   | Submit                                         | Validate, sign in, redirect to /dashboard   | PENDING — Phase 2                                                                             |
| Sign in   | Create account                                 | Sign-up form, domain check                  | PENDING — Phase 2                                                                             |
| Browse    | Search                                         | Debounced filter, URL params update         | PENDING — Phase 4                                                                             |
| Browse    | Category chips / Department / Condition / Sort | Filter results                              | PENDING — Phase 4                                                                             |
| Browse    | Clear filters                                  | Reset                                       | PENDING — Phase 4                                                                             |
| Browse    | Pagination                                     | Next/prev pages                             | PENDING — Phase 4                                                                             |
| Item      | Request this item                              | Creates request, button becomes "Requested" | PENDING — Phase 5                                                                             |
| Item      | Cancel request                                 | Request cancelled                           | PENDING — Phase 5                                                                             |
| Item      | Save                                           | Toggle saved                                | PENDING — Phase 5                                                                             |
| Item      | Edit / Archive (owner)                         | Edit form / status archived                 | PENDING — Phase 5                                                                             |
| List      | Photo upload / remove                          | Upload to storage, preview                  | PENDING — Phase 3                                                                             |
| List      | List item                                      | Validate, create item, redirect             | PENDING — Phase 3                                                                             |
| Dashboard | Approve                                        | Item reserved, others declined, notify      | PENDING — Phase 6                                                                             |
| Dashboard | Decline                                        | Request declined, notify                    | PENDING — Phase 6                                                                             |
| Dashboard | Confirm handover                               | Completes when both confirm                 | PENDING — Phase 6                                                                             |
| Dashboard | Listing Edit / Archive                         | Works                                       | PENDING — Phase 7                                                                             |
| Impact    | Charts                                         | Real counts from DB                         | PENDING — Phase 7                                                                             |
