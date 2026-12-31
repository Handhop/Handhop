# Tasks: Handhop MVP (Phase 1)

**Input**: Design documents in `specs/001-handhop-mvp/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: Required. The constitution says every piece of logic has a test, written first and seen failing. Money rules get the most tests.

**Organization**: Grouped by user story. Each story can be built and checked on its own, using the matching row in [quickstart.md](./quickstart.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 to US10, from spec.md
- Progress: tick a task with `[x]` only after its tests pass, then run `node scripts/progress.mjs` (see `docs/modules/README.md`).
- Paths follow the plan: phone app in `apps/mobile/src/`, server in `supabase/`, website and Admin dashboard in `apps/web/`

## Build order (from the plan)

Setup, Foundation, then **US2** (Specialist joins), **US10** (Admin), **US7** (Wallet), **US3** (Search), **US1** (Booking), **US4** (Quote), **US5** (Cancel), **US6** (Chat), **US8** (Problems), **US9** (Reviews), Polish. US7 comes before US1 because accepting a job takes the fee.

**Do not start Phase 3 until the Stage 1 manual test passes and the flat fee is chosen.** Phases 1 and 2 are safe to do earlier.

---

## Phase 1: Setup

**Purpose**: Project tools and folders.

- [x] T001 Clear the Expo starter screens and keep the route skeleton: remove demo content in `apps/mobile/src/app/index.tsx`, `apps/mobile/src/app/explore.tsx`, `apps/mobile/src/components/` (run `npm run reset-project` only after checking what it deletes)
- [x] T002 Create folders from the plan: `apps/mobile/src/features/`, `apps/mobile/src/lib/`, `apps/mobile/tests/`, `supabase/migrations/`, `supabase/functions/`, `supabase/tests/`
- [x] T003 [P] Install the Supabase client and local storage cache in the app with `npx @expo/agent-cli install @supabase/supabase-js` and the matching storage package (run inside `apps/mobile/`); record versions
- [x] T004 [P] Set up Jest with `jest-expo` and add `npm test` in `apps/mobile/package.json`
- [x] T005 [P] Run `npx supabase init` and `npx supabase start`; commit `supabase/config.toml` (no secrets)
- [x] T006 [P] Create `apps/mobile/.env.example` and `apps/web/.env.example` listing every key name with empty values (public keys in the first, server keys in the second); confirm `.gitignore` ignores `.env` and `.env.*` except the example
- [x] T007 [P] Create `apps/mobile/src/lib/supabase.ts` (one client using public keys only)
- [x] T008 [P] Create `apps/mobile/src/lib/copy.ts` with the plain-English words and button names from the constitution, and `apps/mobile/src/lib/money.ts` (centavos to pesos text) with tests in `apps/mobile/tests/money.test.ts`
- [x] T009 [P] Create `apps/mobile/src/lib/theme.ts` with placeholder colour, type and spacing tokens (neutral, to be replaced after the name check)
- [x] T010 Scaffold `apps/web/` with Next.js (own `package.json`, own install, no shared workspace), Vitest, and a sign-in page shell under `/admin`

- [x] T141 [P] Create `docs/manual-test.md`: the Stage 1 sheet columns (date, service, price, booked again, fee paid) and the rule that a job counts only when the Specialist posts "done" and the Client replies "confirmed" with the amount paid (FR-045)

- [x] T142 Create a second Supabase project for staging (free tier) and write down its name in `docs/environments.md` (no keys in the file)
- [x] T143 GitHub Action `.github/workflows/db-deploy.yml`: on merge to `main`, run `supabase db push` on staging, then on the live project. Uses GitHub Actions secrets for the Supabase access token and database password (constitution III)
- [x] T144 [P] GitHub Action `.github/workflows/test.yml`: on every pull request run `supabase test db`, the app tests and the Admin tests, so a bad migration never reaches `main`

**Checkpoint**: `npx supabase start` runs, `npm test` runs, the app opens on a device, `apps/web/` starts.

---

## Phase 2: Foundation (blocks all stories)

**Purpose**: Database, security, settings and login that every story needs.

### Tests first
- [x] T011 [P] pgTAP test: row-level security is ON for every table and a Client cannot read another Client's rows, in `supabase/tests/001_rls_basics.test.sql`
- [x] T012 [P] pgTAP test: settings are readable (safe subset) by anyone signed in and writable only by Admins, in `supabase/tests/002_settings.test.sql`

### Implementation
- [x] T013 Migration: extensions (PostGIS, pg_cron), enums, and `profiles`, `launch_areas`, `categories`, `settings` in `supabase/migrations/0001_core.sql`. Fields per data-model.md: `profiles.role`, `profiles.phone` (unique, E.164), `profiles.account_state`, `categories.pricing_style`, `launch_areas.boundary`, and every `settings.key` seed (`settings.flat_fee_centavos`, `settings.auto_complete_hours`, `settings.late_grace_minutes`, `settings.specialist_no_show_wait_minutes` and the rest)
- [x] T014 Migration: `specialists`, `specialist_categories`, `client_addresses` with the GiST index on location in `supabase/migrations/0002_people.sql`. Fields per data-model.md: `specialists.id_number_hash` (keyed hash, unique), `specialists.approval_state`, `specialists.availability`, `specialists.location`, `specialist_categories.starts_at_centavos`, `client_addresses.location`
- [x] T015 Migration: `bookings`, `booking_addresses`, `quotes`, `booking_photos` with the indexes from data-model.md in `supabase/migrations/0003_bookings.sql`. Fields per data-model.md: `bookings.status`, `bookings.wait_minutes` (5, 10 or 60), `bookings.cancel_kind`, `bookings.fee_centavos`, `bookings.approx_location`, a unique partial index on `bookings.client_id` while `bookings.status` is pending, `booking_addresses.line_text`, `quotes.total_centavos` (generated), `quotes.state`, `quotes.parts_bought_by`, `booking_photos.kind`
- [x] T016 Migration: `wallet_entries` (append only trigger, no-negative check, unique fee and refund per booking), `wallet_balances` view, `topup_attempts` in `supabase/migrations/0004_wallet.sql`. Fields per data-model.md: `wallet_entries.amount_centavos`, `wallet_entries.kind`, `wallet_entries.payment_ref` (unique), `wallet_entries.note` (required for fix), `topup_attempts.state`
- [x] T017 Migration: `chat_messages`, `reports`, `report_photos`, `reviews`, `strikes`, `blocks`, `bans`, `push_tokens`, `audit_log` in `supabase/migrations/0005_trust.sql`. Fields per data-model.md: `chat_messages.body` (phone number check), `reports.kind`, `reports.reply_due_at`, `report_photos.side` (max 3 per side), `reviews.rating` (1 to 5), `strikes.kind`, `blocks.sequence_no`, `bans.phone_hash`, `bans.email_hash`, `bans.id_hash` (all keyed hashes)
- [x] T018 Migration: row-level security policies for every table per the access table in data-model.md, in `supabase/migrations/0006_rls.sql`
- [x] T019 Migration: private storage buckets `ids`, `booking-photos`, `report-photos` and their policies in `supabase/migrations/0007_storage.sql`
- [x] T020 Seed: launch areas, categories (4 quote categories, 3 day-rate petty jobs), default settings (placeholder flat fee), and local test accounts in `supabase/seed.sql`
- [x] T021 Phone login: sign-in and code screens in `apps/mobile/src/app/(auth)/sign-in.tsx` and `apps/mobile/src/app/(auth)/verify.tsx`, role chosen at sign-up, session kept in `apps/mobile/src/lib/session.ts`
- [ ] T022 [P] Limit SMS codes to 3 per phone per hour (Supabase Auth rate limit setting) and document it in `supabase/config.toml` (FR-005)
- [x] T023 [P] Shared components: `apps/mobile/src/components/Button.tsx`, `StatusPill.tsx`, `NextStepLine.tsx`, `EmptyState.tsx`, `ErrorMessage.tsx` with tests in `apps/mobile/tests/components.test.tsx`
- [x] T024 [P] `apps/mobile/src/lib/status.ts`: status names and the "what the Client sees, what the Specialist sees" lines from the spec, with tests in `apps/mobile/tests/status.test.ts`
- [x] T025 Role-based route groups and redirect in `apps/mobile/src/app/_layout.tsx` (auth, client, specialist)

**Checkpoint**: Tests T011 and T012 pass. A Client and a Specialist can sign in locally and land on their own empty tab screens.

---

## Phase 3: US2 Specialist joins and is approved (P1)

**Goal**: A Specialist signs up with ID and selfie and waits for approval.

**Independent test**: Quickstart rows 1 and 2.

### Tests first
- [x] T026 [P] [US2] pgTAP: `register_specialist` creates `waiting`, stores `specialists.id_number_hash` as a keyed hash (not a plain hash), refuses a repeated ID and a banned ID, in `supabase/tests/010_register_specialist.test.sql`
- [x] T027 [P] [US2] pgTAP: a waiting Specialist is not in search and cannot accept, in `supabase/tests/011_unapproved_hidden.test.sql`
- [x] T028 [P] [US2] pgTAP: `approve_specialist` and `reject_specialist` only work for Admins and are written to `audit_log`, in `supabase/tests/012_approval.test.sql`

### Implementation
- [x] T029 [US2] Functions `register_specialist`, `approve_specialist`, `reject_specialist`, `set_availability` in `supabase/migrations/0008_specialist_functions.sql` (the keyed-hash secret is read from Supabase Vault, never written in the file)
- [x] T138 [P] [US2] Deno test: `signed-upload` lets only the right person upload to each bucket (own ID folder, the booking's Specialist for job photos, up to 3 report photos per side), in `supabase/functions/signed-upload/index.test.ts`
- [x] T030 [P] [US2] Edge Function `signed-upload` for all three buckets (`ids`, `booking-photos`, `report-photos`) in `supabase/functions/signed-upload/index.ts`
- [x] T031 [P] [US2] Photo shrinking helper in `apps/mobile/src/lib/image.ts` with tests in `apps/mobile/tests/image.test.ts`
- [x] T032 [US2] Specialist sign-up screens (ID, selfie, area) in `apps/mobile/src/app/(specialist)/join.tsx` and a "Waiting for approval" screen in `apps/mobile/src/app/(specialist)/waiting.tsx`
- [x] T033 [US2] Specialist profile screen (area, "starts at" prices, status Available, Busy, Offline) in `apps/mobile/src/app/(specialist)/profile.tsx`
- [x] T034 [US2] Specialist onboarding screens with the benefits copy (FR-039) in `apps/mobile/src/app/(specialist)/welcome.tsx`

**Checkpoint**: Quickstart rows 1 and 2 work (approval screens come in Phase 4).

---

## Phase 4: US10 Admin runs the platform (P1)

**Goal**: The two founders approve Specialists and manage settings on a website.

**Independent test**: Quickstart rows 2 and 15.

### Tests first
- [x] T035 [P] [US10] pgTAP: `admin_set_setting` validates ranges, refuses non-Admins, and logs the change, in `supabase/tests/020_admin_settings.test.sql`
- [x] T036 [P] [US10] pgTAP: a ban stores `bans.phone_hash`, `bans.email_hash` and `bans.id_hash` as keyed hashes, and sign-up with any one of them is refused, in `supabase/tests/021_bans.test.sql`
- [x] T037 [P] [US10] Vitest: Admin pages refuse a signed-in non-Admin, in `apps/web/tests/access.test.ts`

### Implementation
- [x] T038 [US10] Functions `admin_list_pending_specialists`, `admin_set_setting`, `admin_upsert_category`, `admin_set_area_open`, in `supabase/migrations/0009_admin_functions.sql`
- [x] T039 [US10] Admin sign-in with email, password and a code, and an Admin-only layout in `apps/web/src/app/admin/layout.tsx` and `apps/web/src/lib/auth.ts`
- [x] T040 [P] [US10] Approvals page (ID and selfie by short-lived signed link, Approve and Reject with reason) in `apps/web/src/app/admin/approvals/page.tsx`
- [x] T041 [P] [US10] Settings page (flat fee, timers, block numbers) in `apps/web/src/app/admin/settings/page.tsx`
- [x] T042 [P] [US10] Categories and launch areas page in `apps/web/src/app/admin/categories/page.tsx`
- [x] T043 [P] [US10] Bookings list page (read only, filter by status) in `apps/web/src/app/admin/bookings/page.tsx`
- [x] T152 [P] [US10] Build progress page for the founders in `apps/web/src/app/admin/progress/page.tsx`: reads `docs/modules/progress.json` when the site is built and shows the same bars (built, tested, verified) as `docs/modules/progress.html`. Run `node scripts/progress.mjs` before each deploy so the numbers are fresh (on Vercel, turn on "Include files outside the root directory")

**Checkpoint**: An Admin approves a waiting Specialist and changes the flat fee on the website.

---

## Phase 5: US7 Wallet (P2, built early because accept needs it)

**Goal**: Specialists top up and the wallet holds the fee money.

**Independent test**: Quickstart row 3.

### Tests first
- [x] T044 [P] [US7] pgTAP: wallet history cannot be updated or deleted, in `supabase/tests/030_wallet_append_only.test.sql`
- [x] T045 [P] [US7] pgTAP: balance can never go below zero, even with two requests at once, in `supabase/tests/031_wallet_no_negative.test.sql`
- [x] T046 [P] [US7] pgTAP: a repeated top-up payment reference adds money only once, in `supabase/tests/032_topup_idempotent.test.sql`
- [x] T047 [P] [US7] pgTAP: `admin_fix_wallet` needs a note, is Admin only, and is logged, in `supabase/tests/033_wallet_fix.test.sql`
- [x] T048 [P] [US7] Deno test: `paymongo-webhook` rejects a bad signature and handles a repeat, in `supabase/functions/paymongo-webhook/index.test.ts`

### Implementation
- [x] T049 [US7] Manual top-up first: `request_topup`, `cancel_topup`, `admin_list_topups`, `admin_confirm_topup`, `admin_reject_topup`, `admin_list_wallets`, full `admin_fix_wallet` in `supabase/migrations/0011_wallet_functions.sql` (the app reads the balance from the `wallet_balances` view, so no `get_wallet`). Tests are `032_topup_manual` and `033_wallet_fix`; the PayMongo online top-up is `0012_paymongo_topups.sql` with test `034_paymongo_topup` (built and tested on the laptop; the live round trip with a public webhook address is done on Staging)
- [x] T137 [P] [US7] Deno test: `create-topup` refuses an amount outside the allowed range and a non-Specialist, and returns a payment link, in `supabase/functions/create-topup/index.test.ts`
- [x] T050 [US7] Edge Function `create-topup` (amount range, PayMongo payment page for GCash, Maya, card) in `supabase/functions/create-topup/index.ts`
- [x] T051 [US7] Edge Function `paymongo-webhook` (signature check, one transaction, unique payment reference) in `supabase/functions/paymongo-webhook/index.ts`
- [x] T052 [US7] Wallet screen (balance, history, Top up button, low balance alert, "Waiting for payment") in `apps/mobile/src/app/(specialist)/wallet.tsx` and `apps/mobile/src/features/wallet/`
- [x] T053 [P] [US7] Admin wallets page (look up a Specialist, history, Fix wallet with note) in `apps/web/src/app/admin/wallets/page.tsx`

**Checkpoint**: A test top-up from PayMongo adds money once. The balance never goes negative.

---

## Phase 6: US3 Client finds a Specialist nearby (P1)

**Goal**: Distance search with price, rating and status.

**Independent test**: Quickstart row 4.

### Tests first
- [x] T054 [P] [US3] pgTAP: `search_specialists` returns only approved, not blocked Specialists inside the radius, nearest first, for 1, 3, 5 and 10 km, in `supabase/tests/040_search.test.sql`
- [x] T055 [P] [US3] pgTAP: `save_address` refuses a pin outside open launch areas, in `supabase/tests/041_address_area.test.sql`

### Implementation
- [x] T056 [US3] Functions `search_specialists`, `list_categories`, `save_address` in `supabase/migrations/0011_search_functions.sql`
- [x] T057 [US3] Install check first: run `npx @expo/agent-cli status`, install the map library, and set up the development build for MapLibre (document in `quickstart.md`). If it does not support this SDK, choose `react-native-maps` instead
- [x] T058 [US3] Map pin picker component (drag a pin, MapLibre with MapTiler tiles) in `apps/mobile/src/components/PinPicker.tsx`; keep the map library inside this one component so it can be swapped
- [x] T059 [US3] Client home: category list, distance chips (1, 3, 5, 10 km), rating filter, results list with price, rating, status, distance, Verified in `apps/mobile/src/app/(client)/index.tsx` and `apps/mobile/src/features/search/`
- [x] T060 [P] [US3] Saved addresses screen in `apps/mobile/src/app/(client)/addresses.tsx`
- [x] T061 [P] [US3] Empty state with a "Widen distance" button in `apps/mobile/src/features/search/EmptyResults.tsx`
- [x] T062 [P] [US3] Cache last search results on the phone and show them first in `apps/mobile/src/features/search/cache.ts` with tests in `apps/mobile/tests/search-cache.test.ts`
- [x] T063 [P] [US3] Client onboarding screens with the convenience and trust copy (FR-040) in `apps/mobile/src/app/(client)/welcome.tsx`

**Checkpoint**: A Client sees only nearby approved Specialists, nearest first.

---

## Phase 7: US1 Client books a Specialist (P1)

**Goal**: A booking from request to Completed.

**Independent test**: Quickstart rows 5, 6, 7 and 9.

### Tests first
- [ ] T064 [P] [US1] pgTAP: every allowed status move works and every other move is refused, in `supabase/tests/050_status_machine.test.sql`
- [ ] T065 [P] [US1] pgTAP: `accept_booking` takes exactly one fee, stores the fee on the booking, and refuses when the wallet holds less than one fee or the request expired, in `supabase/tests/051_accept_booking.test.sql`
- [ ] T066 [P] [US1] pgTAP: the Specialist cannot read the exact address before accept, can after, in `supabase/tests/052_address_privacy.test.sql`
- [ ] T067 [P] [US1] pgTAP: `expire_requests` cancels past-due Pending requests with no fee, in `supabase/tests/053_expire.test.sql`
- [ ] T068 [P] [US1] pgTAP: `create_booking` refuses a blocked Client, a Client who already has a Pending request (`open_request_exists`, FR-010), an offline, unapproved or blocked Specialist, in `supabase/tests/054_create_booking.test.sql`
- [ ] T069 [P] [US1] Deno test: `notify-new-request` sends push and one SMS, hides the exact address, and still alerts a low-wallet Specialist, in `supabase/functions/notify-new-request/index.test.ts`

### Implementation
- [ ] T070 [US1] Functions `create_booking`, `accept_booking`, `decline_booking`, `mark_on_the_way`, `mark_completed`, `get_booking` in `supabase/migrations/0012_booking_functions.sql`
- [ ] T071 [US1] Scheduled job `expire_requests` in `supabase/migrations/0013_cron.sql`
- [ ] T136 [P] [US1] pgTAP: creating a booking calls `notify-new-request`, and a status change calls `notify-event` (the call is recorded by a test stand-in), in `supabase/tests/055_notify_triggers.test.sql`
- [ ] T139 [P] [US1] Deno tests: `notify-event` sends push only, and `send-sms` logs instead of sending in local mode and respects the `sms_alerts_on` setting, in `supabase/functions/notify-event/index.test.ts` and `supabase/functions/send-sms/index.test.ts`
- [ ] T072 [P] [US1] Edge Functions `notify-new-request`, `notify-event`, `send-sms` in `supabase/functions/`
- [ ] T135 [US1] Database triggers that call `notify-new-request` on a new booking and `notify-event` on status changes (using `pg_net`, with the service secret read from Supabase Vault) in `supabase/migrations/0013a_notify_triggers.sql`
- [ ] T073 [P] [US1] Push token registration in `apps/mobile/src/lib/push.ts` and table writes via a small function
- [ ] T140 [P] [US1] Jest tests for client-side logic: booking form checks (time in the future, wait time is 5, 10 or 60), quote total, and the "what happens next" lines, in `apps/mobile/tests/booking-logic.test.ts` and `apps/mobile/tests/quote-total.test.ts`
- [ ] T074 [US1] Client booking form (date, time, pin or saved address, wait time) and "Send request" in `apps/mobile/src/app/booking/new.tsx` and `apps/mobile/src/features/booking/`
- [ ] T075 [US1] Booking detail screen with status pill and next-step line for both roles in `apps/mobile/src/app/booking/[id].tsx`
- [ ] T076 [US1] Specialist requests tab: area first, "Top up to see the job" when below one fee, Accept and Decline buttons with a confirm step for Accept (it takes the fee) in `apps/mobile/src/app/(specialist)/requests.tsx`
- [ ] T077 [US1] Specialist job steps: On the Way, Completed with after photos in `apps/mobile/src/features/booking/JobActions.tsx`
- [ ] T078 [P] [US1] Before and after photo upload (Edge Function bucket `booking-photos`) in `apps/mobile/src/features/booking/Photos.tsx`
- [ ] T079 [P] [US1] Client and Specialist bookings lists (history) in `apps/mobile/src/app/(client)/bookings.tsx` and `apps/mobile/src/app/(specialist)/jobs.tsx`
- [ ] T080 [US1] Live updates for booking status with Realtime in `apps/mobile/src/features/booking/useBooking.ts`

**Checkpoint**: One booking moves from Pending to Completed end to end. The fee leaves the wallet on accept.

---

## Phase 8: US4 Quote and price check (P2)

**Independent test**: Quickstart row 8.

### Tests first
- [ ] T081 [P] [US4] pgTAP: work cannot start until a quote is approved, a new quote replaces the old, only one is approved, in `supabase/tests/060_quotes.test.sql`
- [ ] T082 [P] [US4] pgTAP: three "No" price answers in 30 days puts the Specialist in the `flagged_specialists` view, in `supabase/tests/061_price_check.test.sql`
- [ ] T083 [P] [US4] pgTAP: a job auto-completes 24 hours after Completed when the Client has not confirmed, in `supabase/tests/062_auto_complete.test.sql`
- [ ] T084 [P] [US4] pgTAP: declining a quote cancels the booking and refunds the fee, in `supabase/tests/063_decline_quote.test.sql`
- [ ] T085 [P] [US4] pgTAP: day-rate categories use the agreed day rate as the approved quote, in `supabase/tests/064_day_rate.test.sql`

### Implementation
- [ ] T086 [US4] Functions `send_quote`, `approve_quote`, `decline_quote`, `confirm_done` and the view `flagged_specialists` in `supabase/migrations/0014_quote_functions.sql`
- [ ] T087 [US4] Scheduled job `auto_complete` in `supabase/migrations/0015_cron_complete.sql`
- [ ] T088 [US4] Quote form for the Specialist (labor, optional travel, parts, who buys parts) in `apps/mobile/src/features/quote/QuoteForm.tsx`
- [ ] T089 [US4] Quote review for the Client with Approve quote and Decline buttons in `apps/mobile/src/features/quote/QuoteReview.tsx`
- [ ] T090 [US4] "Confirm done and amount paid" step for the Client in `apps/mobile/src/features/quote/ConfirmDone.tsx`
- [ ] T091 [P] [US4] Day rate input for petty-job categories on the Specialist profile in `apps/mobile/src/features/quote/DayRate.tsx`
- [ ] T092 [P] [US4] Admin flag list for Specialists with repeated price mismatches (reads the `flagged_specialists` view) in `apps/web/src/app/admin/flags/page.tsx`

---

## Phase 9: US5 Cancelling, strikes and blocks (P2)

**Independent test**: Quickstart rows 10 and 11.

### Tests first
- [ ] T093 [P] [US5] pgTAP: free and late cancels follow the rules (before accept, more than 2 hours ahead, Specialist late, meaning no "I'm here" within the late grace time), and the fee is refunded; a Specialist can cancel an Accepted booking, the fee is refunded, and a cancel under 2 hours before adds a strike (FR-047); in `supabase/tests/070_cancel.test.sql`
- [ ] T094 [P] [US5] pgTAP: three Client strikes in 30 days give a 24 hour block, then 10 days, then Admin review, and a blocked Client can still read history and chat on existing bookings, in `supabase/tests/071_client_blocks.test.sql`
- [ ] T095 [P] [US5] pgTAP: Specialist blocks for 3 no-shows, 3 back jobs or 3 negative reviews in a row, a good job resets the count, in `supabase/tests/072_specialist_blocks.test.sql`
- [ ] T096 [P] [US5] pgTAP: the 3rd Specialist block in 6 months bans them, in `supabase/tests/073_specialist_ban.test.sql`
- [ ] T097 [P] [US5] pgTAP: no-show rules (Specialist: fee refunded, strike; Client: wait 15 minutes, fee kept, strike), in `supabase/tests/074_no_show.test.sql`
- [ ] T098 [P] [US5] pgTAP: the numbers come from `settings`, not fixed values, in `supabase/tests/075_settings_drive_rules.test.sql`

### Implementation
- [ ] T099 [US5] Functions `cancel_booking`, `specialist_cancel_booking`, `mark_arrived`, `report_client_no_show`, `report_specialist_no_show` in `supabase/migrations/0016_cancel_functions.sql`
- [ ] T100 [US5] Scheduled jobs `apply_blocks` and `end_blocks` in `supabase/migrations/0017_cron_blocks.sql`
- [ ] T101 [US5] Cancel button for both Client and Specialist, with a confirm step and the cancel result message in `apps/mobile/src/features/booking/CancelAction.tsx`
- [ ] T102 [P] [US5] "I'm here" button and Client no-show report in `apps/mobile/src/features/booking/ArrivedAction.tsx`
- [ ] T103 [P] [US5] Blocked screen with the date the Client can book again in `apps/mobile/src/features/booking/BlockedNotice.tsx`
- [ ] T104 [P] [US5] Admin page for 3rd-block reviews and bans in `apps/web/src/app/admin/blocks/page.tsx`

---

## Phase 10: US6 Chat (P2)

**Independent test**: Quickstart row 12.

### Tests first
- [ ] T105 [P] [US6] pgTAP: chat only on accepted or later bookings, never on cancelled, in `supabase/tests/080_chat_access.test.sql`
- [ ] T106 [P] [US6] pgTAP: phone numbers are refused in many forms (09 and +63 formats, spaced digits, digits spelled in words), in `supabase/tests/081_chat_phone_block.test.sql`
- [ ] T107 [P] [US6] pgTAP: `report_message` creates a report for Admins, in `supabase/tests/082_report_message.test.sql`

### Implementation
- [ ] T108 [US6] Functions `send_message`, `report_message` and the phone number check in `supabase/migrations/0018_chat.sql`
- [ ] T109 [US6] Chat screen (text only, live with Realtime, Report button on each message) in `apps/mobile/src/features/chat/ChatScreen.tsx`

---

## Phase 11: US8 Problems after the job (P3)

**Independent test**: Quickstart row 13.

### Tests first
- [ ] T110 [P] [US8] pgTAP: reports only within 24 hours, free fix only within 7 days and once, in `supabase/tests/090_report_windows.test.sql`
- [ ] T111 [P] [US8] pgTAP: up to 3 photos per side, a 4th is refused, in `supabase/tests/091_report_photos.test.sql`
- [ ] T112 [P] [US8] pgTAP: `admin_decide_report` for warn, suspend and ban, and a ban blocks a new sign-up, in `supabase/tests/092_admin_decide.test.sql`
- [ ] T113 [P] [US8] pgTAP: overdue Specialist replies are flagged after 48 hours, in `supabase/tests/093_overdue_reply.test.sql`

### Implementation
- [ ] T114 [US8] Functions `report_problem`, `reply_to_report`, `request_free_fix`, `report_person`, `admin_decide_report`, `admin_get_report` in `supabase/migrations/0019_reports.sql`
- [ ] T115 [US8] Scheduled job `flag_overdue_replies` in `supabase/migrations/0020_cron_reports.sql`
- [ ] T116 [US8] Client report screen with up to 3 photos in `apps/mobile/src/features/report/ReportProblem.tsx`
- [ ] T117 [P] [US8] Specialist reply screen with up to 3 photos in `apps/mobile/src/features/report/ReplyToReport.tsx`
- [ ] T118 [US8] Admin report page showing all photos together (Client, Specialist reply, before and after) and the action buttons in `apps/web/src/app/admin/reports/[id]/page.tsx` and `apps/web/src/app/admin/reports/page.tsx`
- [ ] T133 [US8] "Report" screens for a person: a Client reports a Specialist and a Specialist reports a Client (FR-033), in `apps/mobile/src/features/report/ReportPerson.tsx`

---

## Phase 12: US9 Reviews (P3)

**Independent test**: Quickstart row 14.

### Tests first
- [ ] T119 [P] [US9] pgTAP: only a Completed booking can be reviewed, one per booking, rating 1 to 5, in `supabase/tests/100_reviews.test.sql`
- [ ] T120 [P] [US9] pgTAP: a 1 or 2 star review adds a strike, a Specialist reply is saved, an Admin can remove a review, in `supabase/tests/101_review_rules.test.sql`

### Implementation
- [ ] T121 [US9] Functions `submit_review`, `reply_to_review`, `remove_review` and a rating average trigger in `supabase/migrations/0021_reviews.sql`
- [ ] T122 [US9] Review screen after Completed in `apps/mobile/src/features/review/ReviewForm.tsx`
- [ ] T123 [P] [US9] Reviews list on a Specialist's page with their reply in `apps/mobile/src/features/review/ReviewList.tsx`
- [ ] T124 [P] [US9] Admin review removal in `apps/web/src/app/admin/reports/reviews.tsx`
- [ ] T134 [P] [US9] Specialist reply form for a review (FR-032) in `apps/mobile/src/features/review/ReplyToReview.tsx`

---

## Phase 13: Landing page (website)

**Goal**: A public page at handhop.app that explains Handhop to Clients and recruits Specialists (FR-048).

**Independent test**: Open the site on a phone and a laptop. Each section reads in plain English and every link works.

- [ ] T145 [LP] Landing page shell (header, footer, one main button) in `apps/web/src/app/page.tsx`, using the placeholder theme
- [ ] T146 [P] [LP] Section for Clients: find a worker near you in a few taps, every Specialist is checked with an ID and selfie (unlike a Facebook group), see price and rating before you book (FR-040 words), in `apps/web/src/app/_sections/ForClients.tsx`
- [ ] T147 [P] [LP] Section for Specialists: set your own price, pay the flat fee only when you accept a job, ratings build your name, you choose when you are Available (FR-039 words), with a "Join as a Specialist" button, in `apps/web/src/app/_sections/ForSpecialists.tsx`
- [ ] T148 [P] [LP] "How it works" in 5 steps and a short FAQ in `apps/web/src/app/_sections/HowItWorks.tsx` and `apps/web/src/app/_sections/Faq.tsx`
- [ ] T149 [P] [LP] `/terms` and `/privacy` pages with a "coming soon" note until the lawyer's text arrives (launch gate), in `apps/web/src/app/terms/page.tsx` and `apps/web/src/app/privacy/page.tsx`
- [ ] T150 [P] [LP] Vitest: the landing page renders with no errors and every link resolves, in `apps/web/tests/landing.test.ts`. Then add the page title, description and share image (metadata) in `apps/web/src/app/layout.tsx`
- [ ] T151 [LP] Deploy `apps/web` to Vercel (free plan) with the domain handhop.app. Keys in Vercel settings only

---

## Phase 14: Polish and checks

- [ ] T125 [P] Tap count check: a repeat Client with a saved address books in 4 taps or fewer (SC-001); write the result in `docs/tap-count.md`
- [ ] T126 [P] Weak connection check: throttle the network and confirm cached screens, retries and photo uploads work, search results show in under 2 seconds and photos upload under 400 KB (FR-037, SC-009)
- [ ] T127 [P] Security pass: confirm no secrets in git history, service key not in the app bundle, every table has row-level security, signed links expire, and ID, phone and email values are stored only as keyed hashes (the secret is not in the repository)
- [ ] T128 [P] Plain words pass: read every screen and error against the constitution (no "Submit" or "OK", every screen says what happens next)
- [ ] T129 [P] Replace the placeholder theme with the real colours, logo and fonts after the name check
- [ ] T130 Run the full walk-through in `quickstart.md` (all 15 rows) on a real Android phone and a real iPhone
- [ ] T131 [P] Build and submit steps with EAS (`npx eas-cli@latest build`) for the soft launch, using test and then live keys kept in EAS secrets
- [ ] T132 Launch gates sign-off: lawyer, BSP, accountant, Data Privacy Act, live PayMongo, SMS provider, final areas, final categories (list in plan.md)

---

## Dependencies

- Phase 1 then Phase 2, then everything else.
- Phase 13 (landing page) only needs Phase 1. It can be done any time, even during the manual test.
- US2 (Phase 3) before US10's approvals can be tried end to end.
- US7 (Phase 5) before US1 (Phase 7): accept takes the fee.
- US3 (Phase 6) before US1: booking starts from a search result.
- US4, US5, US6, US8 and US9 all build on US1.
- Within a story: tests, then migrations, then Edge Functions, then screens.
- Tasks marked [P] touch different files and can run at the same time.

## MVP cut

Phases 1 to 7 give a working app: a Specialist joins, an Admin approves, they top up, a Client finds them and books, the Specialist accepts and finishes. Add Phases 8 to 12 for the full Phase 1 scope.
