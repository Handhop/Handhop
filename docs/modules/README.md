# Handhop: Modules and Progress

This folder tracks what is **built**, what is **tested**, and what is **not done yet**, one module at a time, in build order: module 01 first, module 13 last. Same idea as the JAXIS StatLab modules folder.

**This file and everything marked "made by the script" is rebuilt by `node scripts/progress.mjs`. Do not edit those by hand.**

Updated 2026-12-31: **52/105** built, **17/47** tested, **3/13** modules verified. Full table with bars: [PROGRESS.md](./PROGRESS.md).

## Module matrix

| Module | Domain | Where | Specification | Built | Tested | Status | Verification |
|:---:|---|---|---|---|---|---|---|
| **01** | Backend setup and login | Database, Phone app, Website | [01-auth-and-backend.md](./specs/01-auth-and-backend.md) | 26/27 | 2/2 | In progress | Not written yet |
| **02** | Specialist (service provider) joins | Database, Phone app | [02-specialist.md](./specs/02-specialist.md) | 6/6 | 4/4 | Verified | [Report](./verifications/02-specialist-verification.md) |
| **03** | Admin dashboard (website) | Database, Website | [03-admin-dashboard.md](./specs/03-admin-dashboard.md) | 7/7 | 3/3 | Verified | [Report](./verifications/03-admin-dashboard-verification.md) |
| **04** | Wallet and top-ups | Database, Phone app, Website | [04-wallet.md](./specs/04-wallet.md) | 5/5 | 6/6 | Verified | [Report](./verifications/04-wallet-verification.md) |
| **05** | Client finds a Specialist nearby | Database, Phone app | [05-client-search.md](./specs/05-client-search.md) | 8/8 | 2/2 | Built and tested | Not written yet |
| **06** | Booking | Database, Phone app | [06-booking.md](./specs/06-booking.md) | 0/12 | 0/9 | Not started | Not written yet |
| **07** | Quote and price check | Database, Phone app, Website | [07-quote.md](./specs/07-quote.md) | 0/7 | 0/5 | Not started | Not written yet |
| **08** | Cancelling, strikes and blocks | Database, Phone app, Website | [08-cancel-strikes.md](./specs/08-cancel-strikes.md) | 0/6 | 0/6 | Not started | Not written yet |
| **09** | Chat | Database, Phone app | [09-chat.md](./specs/09-chat.md) | 0/2 | 0/3 | Not started | Not written yet |
| **10** | Problems after the job | Database, Phone app, Website | [10-problems.md](./specs/10-problems.md) | 0/6 | 0/4 | Not started | Not written yet |
| **11** | Reviews | Database, Phone app, Website | [11-reviews.md](./specs/11-reviews.md) | 0/5 | 0/2 | Not started | Not written yet |
| **12** | Landing page (website) | Website | [12-landing-page.md](./specs/12-landing-page.md) | 0/6 | 0/1 | Not started | Not written yet |
| **13** | Polish and launch readiness | - | [13-launch-readiness.md](./specs/13-launch-readiness.md) | 0/8 | 0/0 | Not started | Not written yet |

## How it works

1. Pick the first module that is not finished. Open its spec page in `specs/`.
2. Build its tasks in order. Tests come first (project rule).
3. When a task is done and its tests pass, tick it in [`tasks.md`](../../specs/001-handhop-mvp/tasks.md): change `- [ ]` to `- [x]`.
4. Run `node scripts/progress.mjs` from the repo root. The matrix, the spec pages and `PROGRESS.md` update.
5. When a module is 100% built and tested, copy [`verifications/_TEMPLATE.md`](./verifications/_TEMPLATE.md) to `verifications/NN-name-verification.md` and fill it in. Then the module becomes **Verified**.

| Status | Meaning |
|---|---|
| Not started | No task ticked |
| In progress | Some tasks ticked |
| Built, not tested | All build tasks ticked, tests not all ticked |
| Built and tested | All build and test tasks ticked |
| Verified | Built and tested, and the verification report exists |

## Other files

| File | What it is |
|---|---|
| `modules.json` | Which tasks belong to which module (edit by hand when modules change) |
| `specs/` | One page per module (made by the script) |
| `verifications/` | One report per finished module (written by hand) |
| `PROGRESS.md`, `progress.json` | The numbers (made by the script) |
| `progress.html` | Optional picture page. Double-click to open (made by the script) |

---
*Back to [Handhop README](../../README.md)*
