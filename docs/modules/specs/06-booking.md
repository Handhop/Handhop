# Module 06: Booking

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/12 | **Tested:** 0/9 | **Where:** Database, Phone app

## What this module is

Request, accept (fee taken), on the way, completed, alerts by push and SMS.

**When it is done you can:** A Client sends a request, a Specialist accepts it, and the job goes through to Completed.

**Needs first:** Modules 04 and 05.

## Where to read more

- Story and requirements: US1 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-009 to FR-013, FR-019, FR-046)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/12)

**Database**

- [ ] T070 Functions `create_booking`, `accept_booking`, `decline_booking`, `mark_on_the_way`, `mark_completed`, `get_booking` in `supabase/migrations/0012_booking_functions.sql`
- [ ] T071 Scheduled job `expire_requests` in `supabase/migrations/0013_cron.sql`
- [ ] T072 Edge Functions `notify-new-request`, `notify-event`, `send-sms` in `supabase/functions/`
- [ ] T135 Database triggers that call `notify-new-request` on a new booking and `notify-event` on status changes (using `pg_net`, with the service secret read from Supabase Vault) in `supabase/migrations/0013a_notify_triggers.sql`

**Phone app**

- [ ] T073 Push token registration in `apps/mobile/src/lib/push.ts` and table writes via a small function
- [ ] T074 Client booking form (date, time, pin or saved address, wait time) and "Send request" in `apps/mobile/src/app/booking/new.tsx` and `apps/mobile/src/features/booking/`
- [ ] T075 Booking detail screen with status pill and next-step line for both roles in `apps/mobile/src/app/booking/[id].tsx`
- [ ] T076 Specialist requests tab: area first, "Top up to see the job" when below one fee, Accept and Decline buttons with a confirm step for Accept (it takes the fee) in `apps/mobile/src/app/(specialist)/requests.tsx`
- [ ] T077 Specialist job steps: On the Way, Completed with after photos in `apps/mobile/src/features/booking/JobActions.tsx`
- [ ] T078 Before and after photo upload (Edge Function bucket `booking-photos`) in `apps/mobile/src/features/booking/Photos.tsx`
- [ ] T079 Client and Specialist bookings lists (history) in `apps/mobile/src/app/(client)/bookings.tsx` and `apps/mobile/src/app/(specialist)/jobs.tsx`
- [ ] T080 Live updates for booking status with Realtime in `apps/mobile/src/features/booking/useBooking.ts`

## Test tasks (0/9)

**Database**

- [ ] T064 pgTAP: every allowed status move works and every other move is refused, in `supabase/tests/050_status_machine.test.sql`
- [ ] T065 pgTAP: `accept_booking` takes exactly one fee, stores the fee on the booking, and refuses when the wallet holds less than one fee or the request expired, in `supabase/tests/051_accept_booking.test.sql`
- [ ] T066 pgTAP: the Specialist cannot read the exact address before accept, can after, in `supabase/tests/052_address_privacy.test.sql`
- [ ] T067 pgTAP: `expire_requests` cancels past-due Pending requests with no fee, in `supabase/tests/053_expire.test.sql`
- [ ] T068 pgTAP: `create_booking` refuses a blocked Client, a Client who already has a Pending request (`open_request_exists`, FR-010), an offline, unapproved or blocked Specialist, in `supabase/tests/054_create_booking.test.sql`
- [ ] T069 Deno test: `notify-new-request` sends push and one SMS, hides the exact address, and still alerts a low-wallet Specialist, in `supabase/functions/notify-new-request/index.test.ts`
- [ ] T136 pgTAP: creating a booking calls `notify-new-request`, and a status change calls `notify-event` (the call is recorded by a test stand-in), in `supabase/tests/055_notify_triggers.test.sql`
- [ ] T139 Deno tests: `notify-event` sends push only, and `send-sms` logs instead of sending in local mode and respects the `sms_alerts_on` setting, in `supabase/functions/notify-event/index.test.ts` and `supabase/functions/sen...

**Phone app**

- [ ] T140 Jest tests for client-side logic: booking form checks (time in the future, wait time is 5, 10 or 60), quote total, and the "what happens next" lines, in `apps/mobile/tests/booking-logic.test.ts` and `apps/mobile/tests...

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/06-booking-verification.md`.

---
*Back to [Modules](../README.md)*
