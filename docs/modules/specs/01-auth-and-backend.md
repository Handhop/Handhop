# Module 01: Backend setup and login

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** In progress | **Built:** 24/27 | **Tested:** 2/2 | **Where:** Database, Phone app, Website

## What this module is

Folders, tools, database tables, security rules, settings, phone login, shared screens, deploy pipeline.

**When it is done you can:** Run the app, sign in with a phone code as a Client or a Specialist, and see an empty home screen for each role.

**Needs first:** Nothing. This is the first module.

## Where to read more

- Story and requirements: All in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-005, FR-035, FR-037)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (24/27)

**Database**

- [x] T002 Create folders from the plan: `apps/mobile/src/features/`, `apps/mobile/src/lib/`, `apps/mobile/tests/`, `supabase/migrations/`, `supabase/functions/`, `supabase/tests/`
- [x] T003 Install the Supabase client and local storage cache in the app with `npx @expo/agent-cli install @supabase/supabase-js` and the matching storage package (run inside `apps/mobile/`); record versions
- [x] T005 Run `npx supabase init` and `npx supabase start`; commit `supabase/config.toml` (no secrets)
- [x] T013 Migration: extensions (PostGIS, pg_cron), enums, and `profiles`, `launch_areas`, `categories`, `settings` in `supabase/migrations/0001_core.sql`. Fields per data-model.md: `profiles.role`, `profiles.phone` (unique, E....
- [x] T014 Migration: `specialists`, `specialist_categories`, `client_addresses` with the GiST index on location in `supabase/migrations/0002_people.sql`. Fields per data-model.md: `specialists.id_number_hash` (keyed hash, uniqu...
- [x] T015 Migration: `bookings`, `booking_addresses`, `quotes`, `booking_photos` with the indexes from data-model.md in `supabase/migrations/0003_bookings.sql`. Fields per data-model.md: `bookings.status`, `bookings.wait_minute...
- [x] T016 Migration: `wallet_entries` (append only trigger, no-negative check, unique fee and refund per booking), `wallet_balances` view, `topup_attempts` in `supabase/migrations/0004_wallet.sql`. Fields per data-model.md: `wa...
- [x] T017 Migration: `chat_messages`, `reports`, `report_photos`, `reviews`, `strikes`, `blocks`, `bans`, `push_tokens`, `audit_log` in `supabase/migrations/0005_trust.sql`. Fields per data-model.md: `chat_messages.body` (phone...
- [x] T018 Migration: row-level security policies for every table per the access table in data-model.md, in `supabase/migrations/0006_rls.sql`
- [x] T019 Migration: private storage buckets `ids`, `booking-photos`, `report-photos` and their policies in `supabase/migrations/0007_storage.sql`
- [x] T020 Seed: launch areas, categories (4 quote categories, 3 day-rate petty jobs), default settings (placeholder flat fee), and local test accounts in `supabase/seed.sql`
- [ ] T022 Limit SMS codes to 3 per phone per hour (Supabase Auth rate limit setting) and document it in `supabase/config.toml` (FR-005)

**Phone app**

- [x] T001 Clear the Expo starter screens and keep the route skeleton: remove demo content in `apps/mobile/src/app/index.tsx`, `apps/mobile/src/app/explore.tsx`, `apps/mobile/src/components/` (run `npm run reset-project` only af...
- [x] T004 Set up Jest with `jest-expo` and add `npm test` in `apps/mobile/package.json`
- [x] T006 Create `apps/mobile/.env.example` and `apps/web/.env.example` listing every key name with empty values (public keys in the first, server keys in the second); confirm `.gitignore` ignores `.env` and `.env.*` except the...
- [x] T007 Create `apps/mobile/src/lib/supabase.ts` (one client using public keys only)
- [x] T008 Create `apps/mobile/src/lib/copy.ts` with the plain-English words and button names from the constitution, and `apps/mobile/src/lib/money.ts` (centavos to pesos text) with tests in `apps/mobile/tests/money.test.ts`
- [x] T009 Create `apps/mobile/src/lib/theme.ts` with placeholder colour, type and spacing tokens (neutral, to be replaced after the name check)
- [x] T021 Phone login: sign-in and code screens in `apps/mobile/src/app/(auth)/sign-in.tsx` and `apps/mobile/src/app/(auth)/verify.tsx`, role chosen at sign-up, session kept in `apps/mobile/src/lib/session.ts`
- [x] T023 Shared components: `apps/mobile/src/components/Button.tsx`, `StatusPill.tsx`, `NextStepLine.tsx`, `EmptyState.tsx`, `ErrorMessage.tsx` with tests in `apps/mobile/tests/components.test.tsx`
- [x] T024 `apps/mobile/src/lib/status.ts`: status names and the "what the Client sees, what the Specialist sees" lines from the spec, with tests in `apps/mobile/tests/status.test.ts`
- [x] T025 Role-based route groups and redirect in `apps/mobile/src/app/_layout.tsx` (auth, client, specialist)

**Website**

- [x] T010 Scaffold `apps/web/` with Next.js (own `package.json`, own install, no shared workspace), Vitest, and a sign-in page shell under `/admin`

**Other**

- [x] T141 Create `docs/manual-test.md`: the Stage 1 sheet columns (date, service, price, booked again, fee paid) and the rule that a job counts only when the Specialist posts "done" and the Client replies "confirmed" with the a...
- [x] T142 Create a second Supabase project for staging (free tier) and write down its name in `docs/environments.md` (no keys in the file)
- [ ] T143 GitHub Action `.github/workflows/db-deploy.yml`: on merge to `main`, run `supabase db push` on staging, then on the live project. Uses GitHub Actions secrets for the Supabase access token and database password (consti...
- [ ] T144 GitHub Action `.github/workflows/test.yml`: on every pull request run `supabase test db`, the app tests and the Admin tests, so a bad migration never reaches `main`

## Test tasks (2/2)

**Database**

- [x] T011 pgTAP test: row-level security is ON for every table and a Client cannot read another Client's rows, in `supabase/tests/001_rls_basics.test.sql`
- [x] T012 pgTAP test: settings are readable (safe subset) by anyone signed in and writable only by Admins, in `supabase/tests/002_settings.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/01-auth-and-backend-verification.md`.

---
*Back to [Modules](../README.md)*
