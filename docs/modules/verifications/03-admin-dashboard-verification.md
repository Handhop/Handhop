# Handhop: Module 03 Verification Report

**Module:** `03-admin-dashboard` (Admin website)\
**Date:** 2026-12-30\
**Checked by:** Claude, driving a real browser against the local database\
**Result:** PASSED on the laptop. Not yet live in staging or production (see section 7).

---

## 1. Summary

An Admin can sign in on the website with email, password and a 6-digit code from a phone app. They can approve or reject waiting Specialists (looking at the ID photo and selfie), change settings, manage categories and areas, read all bookings, and see build progress. Every page and every action checks the Admin again, so a signed-out person or a non-Admin gets nothing. The website uses **no secret keys**: the Admin's own login does the work and the database rules decide what they can see.

Specs checked against: [`spec.md`](../../../specs/001-handhop-mvp/spec.md), [`contracts/`](../../../specs/001-handhop-mvp/contracts/), [`constitution.md`](../../../.specify/memory/constitution.md).

---

## 2. Requirements check

| Requirement | What was built | Where | Test that proves it | Result |
|---|---|---|---|---|
| FR-004 | A ban scrambles the phone, email and ID number. Sign-up with any of them is refused | `0009_admin_functions.sql` | `021_bans` (13 assertions) | Pass |
| FR-027 | Admin changes settings; each change is range-checked and logged | `admin_set_setting` in 0009, Settings page | `020_admin_settings` (17 assertions), seen in browser | Pass |
| FR-034 | Admin approves or rejects with a reason after seeing ID and selfie | Approvals page | Seen in browser (photos loaded, approve worked) | Pass |
| FR-034a | Admin sign-in needs a password and a 6-digit code | `AdminSignInForm`, `/admin/security`, `src/lib/auth.ts` | `access.test.ts`, `admin-sign-in.test.tsx`, seen in browser | Pass |

---

## 3. Tasks

| Task | Done | Notes |
|---|:---:|---|
| T035, T036 | Yes | 30 new database assertions |
| T037 | Yes | 7 access tests plus 2 error-sentence tests |
| T038 | Yes | Also: `admin_ban_user`, a keyed-hash sign-up block |
| T039 | Yes | **Different place from the task text.** The guard is `apps/web/src/app/admin/(protected)/layout.tsx` plus `src/lib/auth.ts`, because the sign-in page lives under `/admin` too |
| T040 to T043, T152 | Yes | Pages are under `app/admin/(protected)/` |

---

## 4. Test results

| Layer | Command | Result |
|---|---|---|
| Database rules | `npx supabase test db` | 73 passed, 0 failed |
| Website tests | `npm test` (in `apps/web`) | 14 passed, 0 failed |
| Types, lint, build | `npx tsc --noEmit`, `npm run lint`, `npm run build` | 0 errors, 0 warnings |

---

## 5. Checked by hand in a browser

| What I did | What I saw | Result |
|---|---|---|
| Opened `/admin/approvals` signed out | Sent to the sign-in page, no data shown | Pass |
| Signed in (fake Admin) with no code app yet | Sent to "Set up your code app" | Pass |
| Scanned setup, typed the computed code | Landed on Approvals | Pass |
| Approvals | Waiting Specialist with ID photo and selfie (both loaded) | Pass |
| Approve | Specialist no longer waiting | Pass |
| Settings: fee 45, then 5000, then 30 | "Saved.", then a plain error sentence, then "Saved." | Pass |
| Categories and areas, Bookings, Progress | All load; empty list says "No bookings yet." | Pass |
| Cleared cookies, signed in again | Asked for the 6-digit code; right code opened Approvals | Pass |

Not tried: Reject with a reason in the browser (the database function is tested), ban from a page (there is no ban screen yet; the function exists), a phone-sized screen.

---

## 6. Constitution check

| Rule | Held? | Note |
|---|:---:|---|
| No keys in git | Yes | The website has only the public URL and public key |
| Private by default | Yes | ID photos open by 10-minute links, only for an Admin |
| Plain words on screen | Yes | |
| Every piece tested | Partly | The Reject button and the wrong-code message were not clicked in the browser |

---

## 7. Open problems

- **Staging and production need two things before the website can work there:** TOTP turned on (Supabase dashboard, Authentication, Sign In / Providers, Multi-Factor, "Authenticator app") and an Admin account (steps in `docs/environments.md`).
- The website is not on Vercel yet, so there is no live address.
- Anyone who has the password but no code still gets nowhere on the website, but the database function `is_admin()` does not itself require the code. Later hardening: make `is_admin()` require the code step.
- No ban screen yet; `admin_ban_user` can be called but nothing in the website calls it.
- Progress page reads `docs/modules/progress.json`; on Vercel this needs "Include files outside the root directory".

## 8. Added the same day: sign-up details, edit with cooldown, People page

Barth asked for a sign-up like Upwork's, and for the Admin side to follow.

| What | Where | Test |
|---|---|---|
| Sign-up collects first name, last name and email as well as phone. Log in is a separate phone-only screen | `apps/mobile/src/app/(auth)/sign-up.tsx`, `sign-in.tsx`, `src/lib/signup.ts` | `tests/signup.test.ts`, seen on the emulator |
| Database saves the name and email, refuses a bad or banned email | `0010_signup_details.sql` (`handle_new_user`) | `022_signup_details` |
| A person edits their own name and email, once every 30 days (an Admin setting) | `update_my_profile` in 0010, Account screen | `022_signup_details`, seen on the emulator ("You can change your details again on Jan 29, 2027.") |
| Name and email can no longer be changed directly, only through that function | `protect_profile_columns` in 0010 | `022_signup_details` |
| Admin: email on the Approvals cards, a People page with search and Ban, the cooldown on Settings | `apps/web/src/app/admin/(protected)/people/page.tsx`, `BanForm.tsx` | Seen in the browser: search "maria", Ban, database shows `banned` and 64-character codes |

Results: database 90 passed, phone app 38 passed, website 14 passed, lint and types clean.

Decisions:
- **No password and no Google or Apple sign-in for now.** The phone code is the login. Apple requires "Sign in with Apple" once Google is offered, and that needs a paid Apple account.
- **No "I agree to the Terms" tick yet.** There is no Terms page to link to. It comes with module 12 (landing page).
- Email is saved but **not verified** yet.
- Log in now refuses a number with no account ("Sign up first"), instead of quietly making an empty one.

Not tried: the Specialist path through the new sign-up on the emulator, a real iPhone, a slow connection, and unbanning (there is no unban yet).

---
*Back to [Modules](../README.md)*
