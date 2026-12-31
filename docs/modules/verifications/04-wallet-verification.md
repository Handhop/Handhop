# Handhop: Module 04 Verification Report

**Module:** `04-wallet` (Wallet and top-ups)\
**Date:** 2027-01-01\
**Checked by:** Claude, on the laptop (database, Android emulator, Admin website) and on Handhop's Staging with PayMongo **test mode** (no real money)\
**Result:** PASSED on the laptop and on Staging. Not yet in Production (see section 7).

---

## 1. Summary

A Specialist tops up their Wallet in two ways. **Online:** tap "Top up online", pay with GCash, Maya or card on PayMongo's page, and the Wallet fills by itself. **By hand:** pay another way, send the reference number, and an Admin checks and confirms. The balance can never go below zero, the history can never be edited, and the same payment can never be added twice. The Admin can fix a mistake with a note that is kept in the log.

On top of the plan, a safety pass added: the Admin's 6-digit code is enforced in the database, a "Payments that need a look" list, a catch-up job for missed payments, and expiry of old waiting top-ups.

Specs checked against: [`spec.md`](../../../specs/001-handhop-mvp/spec.md), [`contracts/`](../../../specs/001-handhop-mvp/contracts/), [`constitution.md`](../../../.specify/memory/constitution.md).

---

## 2. Requirements check

| Requirement | What was built | Where | Test that proves it | Result |
|---|---|---|---|---|
| FR-022 | Wallet lines are append-only; the balance is the sum | `0004_wallet.sql` | `030_wallet_append_only` | Pass |
| FR-023 | Balance never below zero, even for two jobs at once | `wallet_keep_non_negative` (advisory lock) | `030_wallet_append_only` | Pass |
| FR-024 | Top up online (PayMongo) or by hand with Admin check | `0011`, `0012`, functions `create-topup`, `paymongo-webhook` | `032_topup_manual`, `034_paymongo_topup`, function tests, Staging payment | Pass |
| FR-025 | The same payment never adds money twice | `payment_ref` unique, `confirm_paymongo_topup` | `034_paymongo_topup` | Pass |
| FR-026 | Admin can fix a wallet with a reason, logged | `admin_fix_wallet`, Admin Wallets page | `033_wallet_fix`, seen in browser | Pass |

---

## 3. Tasks

T044 to T053 and T137 are ticked in [`tasks.md`](../../../specs/001-handhop-mvp/tasks.md). **Different from the task text:** wallet functions live in `0011_wallet_functions.sql` and PayMongo in `0012_paymongo_topups.sql`; safety fixes are in `0013_wallet_safety.sql`.

---

## 4. Test results

| Layer | Command | Result |
|---|---|---|
| Database rules | `npx supabase test db` | 144 passed, 0 failed |
| Server functions | `node --experimental-strip-types --test */index.test.ts` (in `supabase/functions`) | 30 passed, 0 failed |
| Website | `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` | 14 passed, 0 errors |
| Phone app | `npx jest`, `npx tsc --noEmit`, `npx expo lint` | 54 passed, 0 errors |

---

## 5. Checked by hand

| Where | What I did | What I saw | Result |
|---|---|---|---|
| Staging, Android emulator | Logged in with a fake number, Wallet tab, **Top up online**, typed 50 | "Enter an amount from ₱100 to ₱5,000." | Pass |
| Staging, Android emulator | Typed 100, "Go to payment page" | Phone browser opened PayMongo's ₱100 page | Pass |
| Staging, PayMongo test page | Chose GCash, fake name and email, authorized the test payment | "GCash Payment Received!" | Pass |
| Staging, Android emulator | Back to the app, Wallet tab | Balance ₱100 to ₱200, two "Top up" lines, no tap needed | Pass |
| Staging, web | Sent a fake "paid" message with no or a wrong signature | Refused (400) | Pass |
| Staging, web | Catch-up job with the right, a wrong, and no secret | 200, 401, 401 | Pass |
| Staging, database | Catch-up job schedule | Ran by itself every 5 minutes, status "succeeded" | Pass |
| Laptop, Admin website | Wallets page with a Specialist at ₱800 | Tabs, balance, "Fix wallet" shown | Pass |
| Laptop, emulator | By-hand top-up ₱300 with a reference, Admin confirmed | "Waiting for us to check", then ₱800 after confirm | Pass |

---

## 6. Weak spots found and fixed (senior review)

| Risk | Fix |
|---|---|
| Admin code step was only checked by the website | `is_admin()` now needs the code step in the database |
| A missed "paid" message loses the money | `reconcile-topups` job double-checks waiting online top-ups |
| Wrong amounts failed silently | "Payments that need a look" list on Admin Wallets |
| Old waiting top-ups blocked new ones | They expire after 2 hours; a late payment still counts |
| Admin could confirm an online top-up by hand and double-credit it | Blocked in the database |
| No limits or timeouts | 10 s PayMongo timeout; 30 files per Specialist folder |
| Login stored in plain phone storage | Moved to the phone's secure store |

---

## 7. Not verified (be honest)

- **Receipt screenshot upload** for by-hand top-ups (needs the server runtime on the laptop; the Staging function is deployed but the upload was not tried).
- **Production**: nothing is there yet.
- **Real money**: test mode only. PayMongo "Individual" account must be upgraded by **29 January 2027**; live money needs business registration.
- **iPhone**: only the Android emulator was used.
- **Repeated real "paid" message**: covered by the database test, not replayed live (a signed message cannot be re-sent by hand).
- **SMS limit (3 codes an hour), captcha, crash reports**: waiting on accounts and a provider choice (see `docs/environments.md`).
