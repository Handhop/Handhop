# Module 03: Admin dashboard (website)

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/7 | **Tested:** 0/3 | **Where:** Database, Website

## What this module is

Founders approve Specialists, change settings, manage categories and areas, see bookings.

**When it is done you can:** Sign in to the website at /admin, approve a Specialist, and change the flat fee.

**Needs first:** Modules 01 and 02.

## Where to read more

- Story and requirements: US10 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-004, FR-027, FR-034, FR-034a)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/7)

**Database**

- [ ] T038 Functions `admin_list_pending_specialists`, `admin_set_setting`, `admin_upsert_category`, `admin_set_area_open`, in `supabase/migrations/0009_admin_functions.sql`

**Website**

- [ ] T039 Admin sign-in with email, password and a code, and an Admin-only layout in `apps/web/src/app/admin/layout.tsx` and `apps/web/src/lib/auth.ts`
- [ ] T040 Approvals page (ID and selfie by short-lived signed link, Approve and Reject with reason) in `apps/web/src/app/admin/approvals/page.tsx`
- [ ] T041 Settings page (flat fee, timers, block numbers) in `apps/web/src/app/admin/settings/page.tsx`
- [ ] T042 Categories and launch areas page in `apps/web/src/app/admin/categories/page.tsx`
- [ ] T043 Bookings list page (read only, filter by status) in `apps/web/src/app/admin/bookings/page.tsx`
- [ ] T152 Build progress page for the founders in `apps/web/src/app/admin/progress/page.tsx`: reads `docs/modules/progress.json` when the site is built and shows the same bars (built, tested, verified) as `docs/modules/progress...

## Test tasks (0/3)

**Database**

- [ ] T035 pgTAP: `admin_set_setting` validates ranges, refuses non-Admins, and logs the change, in `supabase/tests/020_admin_settings.test.sql`
- [ ] T036 pgTAP: a ban stores `bans.phone_hash`, `bans.email_hash` and `bans.id_hash` as keyed hashes, and sign-up with any one of them is refused, in `supabase/tests/021_bans.test.sql`

**Website**

- [ ] T037 Vitest: Admin pages refuse a signed-in non-Admin, in `apps/web/tests/access.test.ts`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/03-admin-dashboard-verification.md`.

---
*Back to [Modules](../README.md)*
