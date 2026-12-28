# Module 04: Wallet and top-ups

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/5 | **Tested:** 0/6 | **Where:** Database, Phone app, Website

## What this module is

Fee-only wallet history, PayMongo top-ups, no negative balance, Admin fixes.

**When it is done you can:** A Specialist tops up with GCash, sees the balance, and an Admin can fix a mistake.

**Needs first:** Modules 01 to 03.

## Where to read more

- Story and requirements: US7 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-022 to FR-026)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/5)

**Database**

- [ ] T049 Function `get_wallet` and the full `admin_fix_wallet` in `supabase/migrations/0010_wallet_functions.sql`
- [ ] T050 Edge Function `create-topup` (amount range, PayMongo payment page for GCash, Maya, card) in `supabase/functions/create-topup/index.ts`
- [ ] T051 Edge Function `paymongo-webhook` (signature check, one transaction, unique payment reference) in `supabase/functions/paymongo-webhook/index.ts`

**Phone app**

- [ ] T052 Wallet screen (balance, history, Top up button, low balance alert, "Waiting for payment") in `apps/mobile/src/app/(specialist)/wallet.tsx` and `apps/mobile/src/features/wallet/`

**Website**

- [ ] T053 Admin wallets page (look up a Specialist, history, Fix wallet with note) in `apps/web/src/app/admin/wallets/page.tsx`

## Test tasks (0/6)

**Database**

- [ ] T044 pgTAP: wallet history cannot be updated or deleted, in `supabase/tests/030_wallet_append_only.test.sql`
- [ ] T045 pgTAP: balance can never go below zero, even with two requests at once, in `supabase/tests/031_wallet_no_negative.test.sql`
- [ ] T046 pgTAP: a repeated top-up payment reference adds money only once, in `supabase/tests/032_topup_idempotent.test.sql`
- [ ] T047 pgTAP: `admin_fix_wallet` needs a note, is Admin only, and is logged, in `supabase/tests/033_wallet_fix.test.sql`
- [ ] T048 Deno test: `paymongo-webhook` rejects a bad signature and handles a repeat, in `supabase/functions/paymongo-webhook/index.test.ts`
- [ ] T137 Deno test: `create-topup` refuses an amount outside the allowed range and a non-Specialist, and returns a payment link, in `supabase/functions/create-topup/index.test.ts`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/04-wallet-verification.md`.

---
*Back to [Modules](../README.md)*
