# Module 09: Chat

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Not started | **Built:** 0/2 | **Tested:** 0/3 | **Where:** Database, Phone app

## What this module is

Text chat after accept, phone numbers blocked, report a message.

**When it is done you can:** Client and Specialist chat after accept, and phone numbers are blocked.

**Needs first:** Module 06.

## Where to read more

- Story and requirements: US6 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-028)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (0/2)

**Database**

- [ ] T108 Functions `send_message`, `report_message` and the phone number check in `supabase/migrations/0018_chat.sql`

**Phone app**

- [ ] T109 Chat screen (text only, live with Realtime, Report button on each message) in `apps/mobile/src/features/chat/ChatScreen.tsx`

## Test tasks (0/3)

**Database**

- [ ] T105 pgTAP: chat only on accepted or later bookings, never on cancelled, in `supabase/tests/080_chat_access.test.sql`
- [ ] T106 pgTAP: phone numbers are refused in many forms (09 and +63 formats, spaced digits, digits spelled in words), in `supabase/tests/081_chat_phone_block.test.sql`
- [ ] T107 pgTAP: `report_message` creates a report for Admins, in `supabase/tests/082_report_message.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/09-chat-verification.md`.

---
*Back to [Modules](../README.md)*
