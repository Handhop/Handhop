# Implementation Plan: Handhop MVP (Phase 1)

**Branch**: `001-handhop-mvp` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Handhop lets Clients in Davao City book home-service Specialists, pay cash, and lets the founders earn a flat fee per job taken from the Specialist's wallet. Phase 1 has three parts that share one database:

1. A **phone app** (Expo and React Native) for Clients and Specialists.
2. An **Admin website** (Next.js) for the two founders.
3. A **Supabase backend** where the rules live as database functions, so the app cannot skip a rule.

The technical approach is in [research.md](./research.md): rules in Postgres functions, an append-only wallet history, PostGIS for distance search, PayMongo for top-ups through a signed webhook, and push plus SMS alerts. Per the launch plan, the app is built only after the manual test passes (Stage 2 of the roadmap). This plan is ready for that moment.

## Technical Context

**Language/Version**: TypeScript 6 (already in the project), SQL (Postgres), Node for Edge Functions and the Admin website.

**Primary Dependencies**: Expo SDK 58, React Native 0.88, Expo Router, `@supabase/supabase-js`, MapLibre for React Native (check at install), Next.js for `apps/web/`. Install every package with `npx @expo/agent-cli install <package>`.

**Storage**: Supabase Postgres with PostGIS, `pg_cron`. Supabase Storage for photos (private buckets). Local cache on the phone for the last results.

**Testing**: pgTAP through `supabase test db` for database rules, Jest with `jest-expo` for app logic, Vitest for the Admin website. Tests come first (constitution rule II).

**Target Platform**: iOS and Android phones (one codebase). Admin website in a desktop browser.

**Project Type**: Mobile app plus a small web app, sharing one Supabase backend.

**Performance Goals**: Search results in under 2 seconds on a normal connection. A repeat booking in 4 taps or fewer. Photo uploads under 400 KB after shrinking.

**Constraints**: Works on weak signal (cache first, retry, SMS alerts). Cash only for jobs. No Client money held. English only. Free or near-free services at launch size. No secrets in git.

**Scale/Scope**: About 10 Specialists and 20 Clients in the soft launch, growing to 50 to 80 Specialists in 2 areas. About 25 screens across Client, Specialist and Admin.

## Constitution Check

*GATE: Must pass before research. Re-checked after design.*

| Rule | How the plan meets it | Pass |
|---|---|---|
| I. Simple Code | Rules in a few SQL functions. No extra server. Phase 2 to 4 items excluded | Yes |
| II. Test Every Piece | pgTAP for every function and status move. Tests are the first task in every story | Yes |
| III. Keys Never On GitHub | `.env*` ignored. Service keys only in Supabase and the Admin host settings. Only public keys in the app. PayMongo test keys until launch | Yes |
| IV. Plain Words On Screen | All text in `apps/mobile/src/lib/copy.ts`. Error messages written in the database contract | Yes |
| V. Less Is More | One job per screen. Address and chat shown only after accept. No address search | Yes |
| VI. Private By Default | Row-level security on every table. Exact address in its own table. Private storage buckets. Hashed ID, phone and email for bans | Yes |
| VII. Works On A Weak Connection | Cached lists, photo shrinking, retries, SMS fallback | Yes |
| Stack rule | Matches the constitution: Expo, Supabase with PostGIS, MapLibre with MapTiler, PayMongo, Admin website | Yes |
| Money rule | Append-only wallet entries, no withdrawals, cash only in Phase 1 | Yes |
| Settings in the database | Flat fee, timers and block numbers live in `settings` | Yes |

**Post-design re-check:** the data model and contracts add no new tools and no rule breaks. Pass.

## Project Structure

### Documentation (this feature)

```text
specs/001-handhop-mvp/
  plan.md              This file
  research.md          Decisions and reasons
  data-model.md        Tables, fields, status moves, access rules
  quickstart.md        How to run and check it
  contracts/
    database-functions.md   Functions the apps call
    edge-functions.md       Server code: top-ups, alerts, uploads
  tasks.md             Build steps (from /speckit-tasks)
  diagrams.md          Mermaid pictures
  spec.md              What to build
```

### Source Code (repository root)

```text
apps/
  mobile/                    Phone app (Expo Router). Own package.json
    src/
      app/                   Screens. Every file is a route
        (auth)/              Sign in, phone code
        (client)/            Client tabs: find, bookings, profile
        (specialist)/        Specialist tabs: requests, jobs, wallet, profile
        booking/[id].tsx     Booking detail, chat, quote, report
      components/            Shared pieces (buttons, cards, status pill, map pin picker)
      features/              One folder per story: search, booking, quote, wallet, chat, report, review
      lib/
        supabase.ts          The one Supabase client
        copy.ts              All screen text
        money.ts             Centavos to peso text
        status.ts            Status names and "what happens next" lines
        theme.ts             Colour and type tokens (placeholder theme)
      hooks/                 Shared hooks
    tests/                   Jest tests for app logic and screens
    .env.example             Names of public keys with empty values

  web/                       Website (Next.js). Own package.json
    src/app/                 Landing page at "/", terms and privacy pages
    src/app/admin/           Admin dashboard: approvals, bookings, reports, wallets, categories, settings
    src/lib/                 Supabase server client, helpers
    tests/                   Vitest tests
    .env.example             Names of server keys with empty values

supabase/
  migrations/                Tables, enums, indexes, security rules, functions
  functions/                 Edge Functions (create-topup, paymongo-webhook, notify-*, send-sms, signed-upload)
  tests/                     pgTAP tests for every function and rule
  seed.sql                   Categories, launch areas, default settings, test accounts (local only)

.github/workflows/           db-deploy.yml, test.yml
docs/                        Short working notes: manual-test.md (Stage 1 sheet), tap-count.md, environments.md
  modules/                   Module list, progress table and picture page, verification reports
scripts/
  progress.mjs               Rebuilds docs/modules/PROGRESS.md and progress.html from tasks.md
```

Real key values are never committed. Only the `.env.example` files, with empty values, are.

**Structure Decision:** one repository (a monorepo) with two apps and one shared backend. `apps/mobile` is the phone app (already scaffolded). `apps/web` is one Next.js project holding both the public landing page and the Admin dashboard under `/admin`. `supabase/` holds everything on the server. Each app has its own install, with no shared package workspace, so the phone app and the website can use different library versions without clashing. The Admin dashboard is on the web because the constitution puts Admin tools there, not in the phone app (see Complexity Tracking).

## Build Order

```mermaid
flowchart LR
  A["Setup"] --> B["Foundation: schema, security, settings, login"]
  B --> C["Specialist joins and Admin approves"]
  C --> D["Wallet and top-up"]
  D --> E["Search nearby"]
  E --> F["Book, accept, quote, finish"]
  F --> G["Cancel, strikes, blocks"]
  F --> H["Chat"]
  F --> I["Reports and reviews"]
  G --> J["Polish and launch checks"]
  H --> J
  I --> J
```

Each step ends with a thing you can try, using the checks in [quickstart.md](./quickstart.md). Story order follows priority: P1 first (US2, US10, US3, US1), then P2 (US7, US4, US5, US6), then P3 (US8, US9). Wallet comes before booking acceptance in the build because accepting takes the fee.

## Database deploys

Table and rule changes are migration files in git. A GitHub Action applies them to a staging project first and then to the live project when a change merges to `main` (tasks T142 to T144). No Prisma. Photos stay in Supabase Storage, behind one upload function so they can move to Cloudflare R2 later. Reasons are in [research.md](./research.md) R16.

## Launch gates (not build tasks)

These must finish before real users. They sit outside the code: lawyer (Terms, Privacy Policy, independent-worker status), BSP wallet rules, accountant, Data Privacy Act for stored IDs, a live PayMongo account, an SMS provider, the final launch area, the full category list, and the name check for colours and logo.

## Risks

| Risk | Plan |
|---|---|
| MapLibre may not support Expo SDK 58 | Check at install. The pin picker is one small component, so the map library can be swapped for `react-native-maps` |
| SMS cost or provider limits | One `send-sms` function, an Admin switch to turn SMS off, push still works |
| Wallet rules from the BSP | Wallet stays fee-only with no withdrawals. Legal check before launch |
| Phone number blocking misses disguised numbers | Many test cases. Admin Report button on messages as a backup |
| PayMongo webhook repeated or forged | Signature check and a unique payment reference |
| Flat fee still unknown | A setting with a placeholder. The manual test decides it |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| A second project (`apps/web`) beside the phone app | The constitution puts Admin work on a website. ID and photo review needs a big screen | Admin screens inside the app are cramped and need a store release for every change |
| Business rules in database functions (not in the app) | Money and status rules must not be skippable, and need an all-or-nothing transaction | Rules in the app can be bypassed and are hard to test |
