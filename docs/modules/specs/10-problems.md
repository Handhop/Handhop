# Module 10: Problems after the job

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/6 | **Tested:** 0/4 | **Where:** Database, Phone app, Website

## What this module is

Reports with photos, Specialist reply, free fix, Admin review page.

**When it is done you can:** A Client reports a problem with photos, the Specialist replies, and an Admin decides.

**Needs first:** Modules 03 and 06.

## Where to read more

- Story and requirements: US8 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-029 to FR-031, FR-033)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/6)

**Database**

- [ ] T114 Functions `report_problem`, `reply_to_report`, `request_free_fix`, `report_person`, `admin_decide_report`, `admin_get_report` in `supabase/migrations/0019_reports.sql`
- [ ] T115 Scheduled job `flag_overdue_replies` in `supabase/migrations/0020_cron_reports.sql`

**Phone app**

- [ ] T116 Client report screen with up to 3 photos in `apps/mobile/src/features/report/ReportProblem.tsx`
- [ ] T117 Specialist reply screen with up to 3 photos in `apps/mobile/src/features/report/ReplyToReport.tsx`
- [ ] T133 "Report" screens for a person: a Client reports a Specialist and a Specialist reports a Client (FR-033), in `apps/mobile/src/features/report/ReportPerson.tsx`

**Website**

- [ ] T118 Admin report page showing all photos together (Client, Specialist reply, before and after) and the action buttons in `apps/web/src/app/admin/reports/[id]/page.tsx` and `apps/web/src/app/admin/reports/page.tsx`

## Test tasks (0/4)

**Database**

- [ ] T110 pgTAP: reports only within 24 hours, free fix only within 7 days and once, in `supabase/tests/090_report_windows.test.sql`
- [ ] T111 pgTAP: up to 3 photos per side, a 4th is refused, in `supabase/tests/091_report_photos.test.sql`
- [ ] T112 pgTAP: `admin_decide_report` for warn, suspend and ban, and a ban blocks a new sign-up, in `supabase/tests/092_admin_decide.test.sql`
- [ ] T113 pgTAP: overdue Specialist replies are flagged after 48 hours, in `supabase/tests/093_overdue_reply.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/10-problems-verification.md`.

---
*Back to [Modules](../README.md)*
