# Module 13: Polish and launch readiness

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/8 | **Tested:** 0/0 | **Where:** -

## What this module is

Tap count, weak signal, security pass, plain words pass, real theme, store builds, legal gates.

**When it is done you can:** Pass every launch check and send the app to the stores.

**Needs first:** All modules above.

## Where to read more

- Story and requirements: All in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-035 to FR-037, SC-001, SC-009)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/8)

**Other**

- [ ] T125 Tap count check: a repeat Client with a saved address books in 4 taps or fewer (SC-001); write the result in `docs/tap-count.md`
- [ ] T126 Weak connection check: throttle the network and confirm cached screens, retries and photo uploads work, search results show in under 2 seconds and photos upload under 400 KB (FR-037, SC-009)
- [ ] T127 Security pass: confirm no secrets in git history, service key not in the app bundle, every table has row-level security, signed links expire, and ID, phone and email values are stored only as keyed hashes (the secret ...
- [ ] T128 Plain words pass: read every screen and error against the constitution (no "Submit" or "OK", every screen says what happens next)
- [ ] T129 Replace the placeholder theme with the real colours, logo and fonts after the name check
- [ ] T130 Run the full walk-through in `quickstart.md` (all 15 rows) on a real Android phone and a real iPhone
- [ ] T131 Build and submit steps with EAS (`npx eas-cli@latest build`) for the soft launch, using test and then live keys kept in EAS secrets
- [ ] T132 Launch gates sign-off: lawyer, BSP, accountant, Data Privacy Act, live PayMongo, SMS provider, final areas, final categories (list in plan.md)

## Test tasks (0/0)

None in this module.

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/13-launch-readiness-verification.md`.

---
*Back to [Modules](../README.md)*
