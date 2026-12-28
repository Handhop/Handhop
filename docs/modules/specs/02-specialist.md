# Module 02: Specialist (service provider) joins

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/6 | **Tested:** 0/4 | **Where:** Database, Phone app

## What this module is

Sign up with ID and selfie, waiting for approval, profile, status.

**When it is done you can:** Sign up as a Specialist, send ID and selfie, and see "Waiting for approval".

**Needs first:** Module 01.

## Where to read more

- Story and requirements: US2 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-002, FR-003, FR-039, FR-041)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/6)

**Database**

- [ ] T029 Functions `register_specialist`, `approve_specialist`, `reject_specialist`, `set_availability` in `supabase/migrations/0008_specialist_functions.sql` (the keyed-hash secret is read from Supabase Vault, never written i...
- [ ] T030 Edge Function `signed-upload` for all three buckets (`ids`, `booking-photos`, `report-photos`) in `supabase/functions/signed-upload/index.ts`

**Phone app**

- [ ] T031 Photo shrinking helper in `apps/mobile/src/lib/image.ts` with tests in `apps/mobile/tests/image.test.ts`
- [ ] T032 Specialist sign-up screens (ID, selfie, area) in `apps/mobile/src/app/(specialist)/join.tsx` and a "Waiting for approval" screen in `apps/mobile/src/app/(specialist)/waiting.tsx`
- [ ] T033 Specialist profile screen (area, "starts at" prices, status Available, Busy, Offline) in `apps/mobile/src/app/(specialist)/profile.tsx`
- [ ] T034 Specialist onboarding screens with the benefits copy (FR-039) in `apps/mobile/src/app/(specialist)/welcome.tsx`

## Test tasks (0/4)

**Database**

- [ ] T026 pgTAP: `register_specialist` creates `waiting`, stores `specialists.id_number_hash` as a keyed hash (not a plain hash), refuses a repeated ID and a banned ID, in `supabase/tests/010_register_specialist.test.sql`
- [ ] T027 pgTAP: a waiting Specialist is not in search and cannot accept, in `supabase/tests/011_unapproved_hidden.test.sql`
- [ ] T028 pgTAP: `approve_specialist` and `reject_specialist` only work for Admins and are written to `audit_log`, in `supabase/tests/012_approval.test.sql`
- [ ] T138 Deno test: `signed-upload` lets only the right person upload to each bucket (own ID folder, the booking's Specialist for job photos, up to 3 report photos per side), in `supabase/functions/signed-upload/index.test.ts`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/02-specialist-verification.md`.

---
*Back to [Modules](../README.md)*
