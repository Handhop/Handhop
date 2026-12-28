# Module 12: Landing page (website)

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/6 | **Tested:** 0/1 | **Where:** Website

## What this module is

Public page for Clients and Specialists, terms and privacy, deploy to handhop.app.

**When it is done you can:** Open the public website, read why to join, and tap through to the app stores.

**Needs first:** Module 01 (the website folder).

## Where to read more

- Story and requirements: LP in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-048)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/6)

**Website**

- [ ] T145 Landing page shell (header, footer, one main button) in `apps/web/src/app/page.tsx`, using the placeholder theme
- [ ] T146 Section for Clients: find a worker near you in a few taps, every Specialist is checked with an ID and selfie (unlike a Facebook group), see price and rating before you book (FR-040 words), in `apps/web/src/app/_sectio...
- [ ] T147 Section for Specialists: set your own price, pay the flat fee only when you accept a job, ratings build your name, you choose when you are Available (FR-039 words), with a "Join as a Specialist" button, in `apps/web/s...
- [ ] T148 "How it works" in 5 steps and a short FAQ in `apps/web/src/app/_sections/HowItWorks.tsx` and `apps/web/src/app/_sections/Faq.tsx`
- [ ] T149 `/terms` and `/privacy` pages with a "coming soon" note until the lawyer's text arrives (launch gate), in `apps/web/src/app/terms/page.tsx` and `apps/web/src/app/privacy/page.tsx`
- [ ] T151 Deploy `apps/web` to Vercel (free plan) with the domain handhop.app. Keys in Vercel settings only

## Test tasks (0/1)

**Website**

- [ ] T150 Vitest: the landing page renders with no errors and every link resolves, in `apps/web/tests/landing.test.ts`. Then add the page title, description and share image (metadata) in `apps/web/src/app/layout.tsx`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/12-landing-page-verification.md`.

---
*Back to [Modules](../README.md)*
