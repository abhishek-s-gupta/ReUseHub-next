# Project rules for the coding agent (ReUseHub)

Read /docs/PRD.md, /docs/DESIGN.md and /docs/ARCHITECTURE.md before every task. Look at /docs/screens for the target visuals.

## Non-negotiables
1. **No dead UI.** Every button, link, chip, input and menu has a real handler or route. No `href="#"`, no empty onClick, no TODO placeholders.
2. **No hardcoded data in shipped screens.** Read from Supabase; use seed scripts for demo data.
3. **TypeScript strict.** No `any`. Validate all inputs with Zod, on the server too.
4. **Every mutation** checks auth, validates input, respects RLS, and returns typed errors shown in the UI.
5. **Every screen has** loading, empty and error states.
6. **Design fidelity.** Use only tokens from DESIGN.md. Match the reference screenshots closely.
7. **Accessibility.** Labels on inputs, visible focus, 44px tap targets, reduced-motion support.
8. **Small steps.** One feature per task. After each task: run lint, typecheck, tests, start the app, click through the feature in the browser, update `BUTTON_AUDIT.md`, then summarise what passed and failed.
9. **Never** commit secrets. Keep `.env.local` out of git; maintain `.env.example`.
10. If something in the docs is ambiguous, ask before guessing.

## Definition of done (per task)
Typecheck and lint clean · unit tests pass · feature manually verified in browser · button audit rows updated · no console errors · responsive at 390px and 1280px.
