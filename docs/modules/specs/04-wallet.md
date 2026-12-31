# Module 04: Wallet and top-ups

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Verified | **Built:** 5/5 | **Tested:** 6/6 | **Where:** Database, Phone app, Website

## What this module is

Fee-only wallet history, PayMongo top-ups, no negative balance, Admin fixes.

**When it is done you can:** A Specialist tops up with GCash, sees the balance, and an Admin can fix a mistake.

**Needs first:** Modules 01 to 03.

## Where to read more

- Story and requirements: US7 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-022 to FR-026)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (5/5)

**Database**

- [x] T049 Manual top-up first: `request_topup`, `cancel_topup`, `admin_list_topups`, `admin_confirm_topup`, `admin_reject_topup`, `admin_list_wallets`, full `admin_fix_wallet` in `supabase/migrations/0011_wallet_functions.sql` ...
- [x] T050 Edge Function `create-topup` (amount range, PayMongo payment page for GCash, Maya, card) in `supabase/functions/create-topup/index.ts`
- [x] T051 Edge Function `paymongo-webhook` (signature check, one transaction, unique payment reference) in `supabase/functions/paymongo-webhook/index.ts`

**Phone app**

- [x] T052 Wallet screen (balance, history, Top up button, low balance alert, "Waiting for payment") in `apps/mobile/src/app/(specialist)/wallet.tsx` and `apps/mobile/src/features/wallet/`

**Website**

- [x] T053 Admin wallets page (look up a Specialist, history, Fix wallet with note) in `apps/web/src/app/admin/wallets/page.tsx`

## Test tasks (6/6)

**Database**

- [x] T044 pgTAP: wallet history cannot be updated or deleted, in `supabase/tests/030_wallet_append_only.test.sql`
- [x] T045 pgTAP: balance can never go below zero, even with two requests at once, in `supabase/tests/031_wallet_no_negative.test.sql`
- [x] T046 pgTAP: a repeated top-up payment reference adds money only once, in `supabase/tests/032_topup_idempotent.test.sql`
- [x] T047 pgTAP: `admin_fix_wallet` needs a note, is Admin only, and is logged, in `supabase/tests/033_wallet_fix.test.sql`
- [x] T048 Deno test: `paymongo-webhook` rejects a bad signature and handles a repeat, in `supabase/functions/paymongo-webhook/index.test.ts`
- [x] T137 Deno test: `create-topup` refuses an amount outside the allowed range and a non-Specialist, and returns a payment link, in `supabase/functions/create-topup/index.test.ts`

## Verification

Report: [04-wallet-verification.md](../verifications/04-wallet-verification.md)

---
*Back to [Modules](../README.md)*
