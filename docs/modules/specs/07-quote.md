# Module 07: Quote and price check

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/7 | **Tested:** 0/5 | **Where:** Database, Phone app, Website

## What this module is

Specialist quote, Client approval, amount-paid question, auto-complete, day rates.

**When it is done you can:** A Specialist sends a quote, the Client approves it, and both confirm the amount paid.

**Needs first:** Module 06.

## Where to read more

- Story and requirements: US4 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-014 to FR-018, FR-042)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/7)

**Database**

- [ ] T086 Functions `send_quote`, `approve_quote`, `decline_quote`, `confirm_done` and the view `flagged_specialists` in `supabase/migrations/0014_quote_functions.sql`
- [ ] T087 Scheduled job `auto_complete` in `supabase/migrations/0015_cron_complete.sql`

**Phone app**

- [ ] T088 Quote form for the Specialist (labor, optional travel, parts, who buys parts) in `apps/mobile/src/features/quote/QuoteForm.tsx`
- [ ] T089 Quote review for the Client with Approve quote and Decline buttons in `apps/mobile/src/features/quote/QuoteReview.tsx`
- [ ] T090 "Confirm done and amount paid" step for the Client in `apps/mobile/src/features/quote/ConfirmDone.tsx`
- [ ] T091 Day rate input for petty-job categories on the Specialist profile in `apps/mobile/src/features/quote/DayRate.tsx`

**Website**

- [ ] T092 Admin flag list for Specialists with repeated price mismatches (reads the `flagged_specialists` view) in `apps/web/src/app/admin/flags/page.tsx`

## Test tasks (0/5)

**Database**

- [ ] T081 pgTAP: work cannot start until a quote is approved, a new quote replaces the old, only one is approved, in `supabase/tests/060_quotes.test.sql`
- [ ] T082 pgTAP: three "No" price answers in 30 days puts the Specialist in the `flagged_specialists` view, in `supabase/tests/061_price_check.test.sql`
- [ ] T083 pgTAP: a job auto-completes 24 hours after Completed when the Client has not confirmed, in `supabase/tests/062_auto_complete.test.sql`
- [ ] T084 pgTAP: declining a quote cancels the booking and refunds the fee, in `supabase/tests/063_decline_quote.test.sql`
- [ ] T085 pgTAP: day-rate categories use the agreed day rate as the approved quote, in `supabase/tests/064_day_rate.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/07-quote-verification.md`.

---
*Back to [Modules](../README.md)*
