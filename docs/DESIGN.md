# ReUseHub — Design System

**Direction:** Editorial landing + rich app screens. Warm, human, confident. No generic green/cream or purple-gradient AI look.

## Colour tokens
| Token | Hex | Use |
|---|---|---|
| bone | #F1ECE2 | page background |
| paper | #FAF7F0 | cards, inputs |
| sand | #E2DACA | borders, dividers |
| ink | #16130F | text, dark surfaces |
| mute | #675F54 | secondary text |
| persimmon | #FF5A2C | primary accent, CTAs |
| pine | #0F3D36 | dark sections, KPI |
| butter | #F4D35E | highlights, badges |
Rules: text on persimmon/butter is **ink**, never white (contrast). Persimmon is the only loud colour per viewport.

## Type
- Headings: **Bricolage Grotesque** 700–800, tracking -0.04em, line-height 0.9–1.05.
- Body: **DM Sans** 400–600.
- Scale: hero clamp(56px, 11.6vw, 168px) · h2 clamp(40px, 6vw, 84px) · h3 20–34px · body 16–20px · label 12px uppercase +0.1em.

## Shape and depth
Radius: inputs 14 · cards 24 · panels 32–48 · buttons/chips full. Shadows layered: `0 1px 0 rgba(22,19,15,.04), 0 8px 24px rgba(22,19,15,.05)`; hover `0 28px 48px rgba(22,19,15,.14)`. Dark sections get a soft radial highlight overlay.

## Components
Button (primary persimmon, dark ink, outline) · Card · Tag/chip · Input/Select/Textarea · Item card with illustration tile · KPI card · Bar chart · Donut · Timeline · Marquee · Rotating badge · Dropzone · Notification bell.

## Motion (Framer Motion + CSS)
- Entrance: fade-up 30px, 0.9s, cubic-bezier(.2,.7,.2,1), stagger 120ms.
- Scroll reveal on sections (once).
- Floating cards 7–8s ease-in-out loops, ±16px, ±3° rotation.
- Marquee 30s linear, rotated −1.2° band.
- Hover: cards lift 6px + shadow; buttons lift 2px, scale 1.02.
- Page transitions: 250ms fade/slide.
- Respect `prefers-reduced-motion`: disable loops, keep opacity fades only.

## Layout
Max width 1240px, 32px gutters, 8px spacing grid. Breakpoints 640 / 1024 / 1280. Mobile: stacked, 44px minimum tap targets.

## Screens (reference images in /docs/screens)
Landing · Sign in · Browse · Item detail · List an item · Dashboard · Impact.

## Imagery
Item cards use illustrated tiles (colour block + object illustration) as fallback when no photo exists; real uploaded photos replace them with `object-fit: cover`, same radius.
