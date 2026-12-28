# Module 11: Reviews

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/5 | **Tested:** 0/2 | **Where:** Database, Phone app, Website

## What this module is

Rate completed jobs, Specialist reply, Admin removal.

**When it is done you can:** A Client rates a finished job, the Specialist replies, and an Admin can remove an unfair review.

**Needs first:** Module 06.

## Where to read more

- Story and requirements: US9 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-032)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/5)

**Database**

- [ ] T121 Functions `submit_review`, `reply_to_review`, `remove_review` and a rating average trigger in `supabase/migrations/0021_reviews.sql`

**Phone app**

- [ ] T122 Review screen after Completed in `apps/mobile/src/features/review/ReviewForm.tsx`
- [ ] T123 Reviews list on a Specialist's page with their reply in `apps/mobile/src/features/review/ReviewList.tsx`
- [ ] T134 Specialist reply form for a review (FR-032) in `apps/mobile/src/features/review/ReplyToReview.tsx`

**Website**

- [ ] T124 Admin review removal in `apps/web/src/app/admin/reports/reviews.tsx`

## Test tasks (0/2)

**Database**

- [ ] T119 pgTAP: only a Completed booking can be reviewed, one per booking, rating 1 to 5, in `supabase/tests/100_reviews.test.sql`
- [ ] T120 pgTAP: a 1 or 2 star review adds a strike, a Specialist reply is saved, an Admin can remove a review, in `supabase/tests/101_review_rules.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/11-reviews-verification.md`.

---
*Back to [Modules](../README.md)*
