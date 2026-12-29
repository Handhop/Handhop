# Handhop: Module 02 Verification Report

**Module:** `02-specialist` (A Specialist joins)\
**Date:** 2026-12-30\
**Checked by:** Claude, with Barth watching the app on the emulator\
**Result:** PASSED on the laptop. Not yet live in staging or production (see section 7).

---

## 1. Summary

A Specialist can now sign up with an ID number, an ID photo, a selfie and an area, and then sees "Waiting for approval". An Admin approves or rejects (by database function for now; the Admin pages come in module 03). An approved Specialist sees Verified, sets Available, Busy or Offline, and sets "starts at" prices. All of this ran on the Android emulator against the local database, and the stored photos and scrambled ID were checked in the database.

Specs checked against:
- [`spec.md`](../../../specs/001-handhop-mvp/spec.md) (story and requirements)
- [`data-model.md`](../../../specs/001-handhop-mvp/data-model.md)
- [`contracts/`](../../../specs/001-handhop-mvp/contracts/)
- [`constitution.md`](../../../.specify/memory/constitution.md)

---

## 2. Requirements check

| Requirement | What was built | Where | Test that proves it | Result |
|---|---|---|---|---|
| FR-002 | Sign-up with ID and selfie. No jobs until an Admin approves | `supabase/migrations/0008_specialist_functions.sql`, `apps/mobile/src/app/(specialist)/join.tsx` | `010_register_specialist`, `011_unapproved_hidden`, `012_approval` | Pass |
| FR-003 | One account per ID (spaces and dashes ignored) | `keyed_id_hash` and `register_specialist` in 0008 | `010_register_specialist` (tests 7, 9) | Pass |
| FR-004 (ID part) | A banned ID cannot sign up | `register_specialist` in 0008 | `010_register_specialist` (test 10) | Pass |
| FR-008 | Status Available, Busy or Offline, set only after approval | `set_availability` in 0008, `(tabs)/profile.tsx` | `011_unapproved_hidden`, `012_approval` | Pass |
| FR-039 | Onboarding page with the five reasons to join | `apps/mobile/src/app/(specialist)/welcome.tsx` | Seen on the emulator | Pass (wording still a draft for the founders) |
| FR-041 | "Verified" mark after approval | `(tabs)/profile.tsx` | Seen on the emulator | Pass |

---

## 3. Tasks

| Task | Done | Notes |
|---|:---:|---|
| T026 to T028 | Yes | 26 database assertions |
| T029 | Yes | Secret read from Vault, not written in the file |
| T030 | Yes | Rules tested; the function itself was called live on the local stack |
| T031 | Yes | Photo shrinking, 5 tests |
| T032 | Yes | Join and Waiting screens |
| T033 | Yes | Profile screen |
| T034 | Yes | Welcome screen |
| T138 | Yes | 10 tests of who may upload where. Runs on Node here; the same file also runs on Deno, which is not installed on this laptop |

---

## 4. Test results

| Layer | Command | Result |
|---|---|---|
| Database rules | `npx supabase test db` | 43 passed, 0 failed (also after a clean `db reset`) |
| App logic | `npx jest` (in `apps/mobile`) | 34 passed, 0 failed |
| Upload rules | `node --experimental-strip-types --test supabase/functions/signed-upload/index.test.ts` | 10 passed, 0 failed |
| Website | `npm test` (in `apps/web`) | Not run this time; nothing in the website changed |
| Types and lint | `npx tsc --noEmit` and `npx expo lint` | 0 errors, 0 warnings |

---

## 5. Quickstart rows checked by hand

| Row | What I did | What I saw | Result |
|---|---|---|---|
| Welcome first | Signed in as the fake Specialist | Welcome page with 5 reasons, not the form | Pass (after fixing the start screen) |
| Join | ID number, ID photo, selfie by camera, area, Send | "Waiting for approval" | Pass |
| Stored data | Looked in the database | Row is `waiting`; ID is a 64-character scrambled code; 2 photo files of about 13 KB each | Pass |
| Approve | Approved as the fake Admin, pressed "Check again" | App opened Jobs, Wallet, Profile, Account | Pass |
| Profile | Pressed Available, typed 500 for Aircon, Save | Database: `available` and 50000 centavos | Pass |
| Upload function | Called it as Specialist, Client, bad bucket, no login | 200, 403, 403, 401 | Pass |

Checked on: Android emulator (a fake camera scene was used for the photos).

---

## 6. Constitution check

| Rule | Held? | Note |
|---|:---:|---|
| Simple code | Yes | |
| Every piece tested | Yes | One gap: the "rejected, send again" screen was tested in the database but not tapped through in the app |
| No keys in git | Yes | The ID-scrambling secret lives in Vault; the local one in `seed.sql` is fake |
| Plain words on screen | Yes | |
| Less is more | Yes | |
| Private by default | Yes | ID photos are in a private bucket; the ID number is never stored in plain form |
| Works on a weak connection | Partly | Photos are shrunk before sending. Not tried on a slow connection |

---

## 7. Open problems

- **Staging and production are not ready for this yet.** Each needs the `id_hash_key` secret and the `signed-upload` function deployed (steps in `docs/environments.md`). Until then, Specialist sign-up there says "Sign-up is not ready yet".
- Deploying the function is not in the GitHub workflow yet.
- Not tried on a real iPhone, a real front camera, or a slow connection.
- The "rejected, send again" screen was not tapped through by hand.
- The Admin approval screens come in module 03. Until then, approval is done by database function.
- Found and fixed while checking: the photo upload first saved 14-byte files (wrong way of reading the photo file). Recorded in the SOP.

---
*Back to [Modules](../README.md)*
