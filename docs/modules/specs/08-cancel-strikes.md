# Module 08: Cancelling, strikes and blocks

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/6 | **Tested:** 0/6 | **Where:** Database, Phone app, Website

## What this module is

Cancel rules, no-shows, Client and Specialist blocks, bans.

**When it is done you can:** Cancel a booking, report a no-show, and see strikes, blocks and bans work.

**Needs first:** Module 06.

## Where to read more

- Story and requirements: US5 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-020, FR-021, FR-043, FR-043a, FR-044, FR-047)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/6)

**Database**

- [ ] T099 Functions `cancel_booking`, `specialist_cancel_booking`, `mark_arrived`, `report_client_no_show`, `report_specialist_no_show` in `supabase/migrations/0016_cancel_functions.sql`
- [ ] T100 Scheduled jobs `apply_blocks` and `end_blocks` in `supabase/migrations/0017_cron_blocks.sql`

**Phone app**

- [ ] T101 Cancel button for both Client and Specialist, with a confirm step and the cancel result message in `apps/mobile/src/features/booking/CancelAction.tsx`
- [ ] T102 "I'm here" button and Client no-show report in `apps/mobile/src/features/booking/ArrivedAction.tsx`
- [ ] T103 Blocked screen with the date the Client can book again in `apps/mobile/src/features/booking/BlockedNotice.tsx`

**Website**

- [ ] T104 Admin page for 3rd-block reviews and bans in `apps/web/src/app/admin/blocks/page.tsx`

## Test tasks (0/6)

**Database**

- [ ] T093 pgTAP: free and late cancels follow the rules (before accept, more than 2 hours ahead, Specialist late, meaning no "I'm here" within the late grace time), and the fee is refunded; a Specialist can cancel an Accepted b...
- [ ] T094 pgTAP: three Client strikes in 30 days give a 24 hour block, then 10 days, then Admin review, and a blocked Client can still read history and chat on existing bookings, in `supabase/tests/071_client_blocks.test.sql`
- [ ] T095 pgTAP: Specialist blocks for 3 no-shows, 3 back jobs or 3 negative reviews in a row, a good job resets the count, in `supabase/tests/072_specialist_blocks.test.sql`
- [ ] T096 pgTAP: the 3rd Specialist block in 6 months bans them, in `supabase/tests/073_specialist_ban.test.sql`
- [ ] T097 pgTAP: no-show rules (Specialist: fee refunded, strike; Client: wait 15 minutes, fee kept, strike), in `supabase/tests/074_no_show.test.sql`
- [ ] T098 pgTAP: the numbers come from `settings`, not fixed values, in `supabase/tests/075_settings_drive_rules.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/08-cancel-strikes-verification.md`.

---
*Back to [Modules](../README.md)*
