# Handhop: Build Progress

Updated 2026-12-31. This file is made by `node scripts/progress.mjs` from the checkboxes in `specs/001-handhop-mvp/tasks.md`. Do not edit it by hand. Open `progress.html` in this folder for the picture version.

| | Done | Total | |
|---|---:|---:|---|
| Planning documents | 11 | 11 | `[##########] 100%` |
| Built (build tasks) | 52 | 105 | `[#####.....]  50%` |
| Tested (test tasks) | 17 | 47 | `[####......]  36%` |
| Modules verified | 3 | 13 | `[##........]  23%` |

## Modules

| ID | Module | Story | Where | Built | Tested | Status | Verification |
|:---:|---|:---:|---|---|---|---|---|
| **01** | Backend setup and login | All | Database, Phone app, Website | `[##########]  96%` 26/27 | `[##########] 100%` 2/2 | In progress | not written |
| **02** | Specialist (service provider) joins | US2 | Database, Phone app | `[##########] 100%` 6/6 | `[##########] 100%` 4/4 | Verified | [report](./verifications/02-specialist-verification.md) |
| **03** | Admin dashboard (website) | US10 | Database, Website | `[##########] 100%` 7/7 | `[##########] 100%` 3/3 | Verified | [report](./verifications/03-admin-dashboard-verification.md) |
| **04** | Wallet and top-ups | US7 | Database, Phone app, Website | `[##########] 100%` 5/5 | `[##########] 100%` 6/6 | Verified | [report](./verifications/04-wallet-verification.md) |
| **05** | Client finds a Specialist nearby | US3 | Database, Phone app | `[##########] 100%` 8/8 | `[##########] 100%` 2/2 | Built and tested | not written |
| **06** | Booking | US1 | Database, Phone app | `[..........]   0%` 0/12 | `[..........]   0%` 0/9 | Not started | not written |
| **07** | Quote and price check | US4 | Database, Phone app, Website | `[..........]   0%` 0/7 | `[..........]   0%` 0/5 | Not started | not written |
| **08** | Cancelling, strikes and blocks | US5 | Database, Phone app, Website | `[..........]   0%` 0/6 | `[..........]   0%` 0/6 | Not started | not written |
| **09** | Chat | US6 | Database, Phone app | `[..........]   0%` 0/2 | `[..........]   0%` 0/3 | Not started | not written |
| **10** | Problems after the job | US8 | Database, Phone app, Website | `[..........]   0%` 0/6 | `[..........]   0%` 0/4 | Not started | not written |
| **11** | Reviews | US9 | Database, Phone app, Website | `[..........]   0%` 0/5 | `[..........]   0%` 0/2 | Not started | not written |
| **12** | Landing page (website) | LP | Website | `[..........]   0%` 0/6 | `[..........]   0%` 0/1 | Not started | not written |
| **13** | Polish and launch readiness | All | - | `[..........]   0%` 0/8 | `[..........]   0%` 0/0 | Not started | not written |

## Planning documents

| Document | Status |
|---|---|
| Business brief (`BRIEF.md`) | Written |
| Project rules (constitution) (`.specify/memory/constitution.md`) | Written |
| Spec (what to build) (`specs/001-handhop-mvp/spec.md`) | Written |
| Plan (how to build) (`specs/001-handhop-mvp/plan.md`) | Written |
| Research (decisions) (`specs/001-handhop-mvp/research.md`) | Written |
| Data model (`specs/001-handhop-mvp/data-model.md`) | Written |
| Contract: database functions (`specs/001-handhop-mvp/contracts/database-functions.md`) | Written |
| Contract: server functions (`specs/001-handhop-mvp/contracts/edge-functions.md`) | Written |
| Quickstart (run and check) (`specs/001-handhop-mvp/quickstart.md`) | Written |
| Tasks (build steps) (`specs/001-handhop-mvp/tasks.md`) | Written |
| Diagrams (`specs/001-handhop-mvp/diagrams.md`) | Written |

---
*Back to [Modules](./README.md)*
