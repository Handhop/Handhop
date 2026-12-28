# Handhop: Module NN Verification Report

**Module:** `NN-name` (Module title)\
**Date:** YYYY-MM-DD\
**Checked by:** name\
**Result:** PASSED or FAILED, and what comes next

---

## 1. Summary

Two or three plain sentences: what was built, what was checked, and the result.

Specs checked against:
- [`spec.md`](../../../specs/001-handhop-mvp/spec.md) (story and requirements)
- [`data-model.md`](../../../specs/001-handhop-mvp/data-model.md)
- [`contracts/`](../../../specs/001-handhop-mvp/contracts/)
- [`constitution.md`](../../../.specify/memory/constitution.md)

---

## 2. Requirements check

| Requirement | What was built | Where | Test that proves it | Result |
|---|---|---|---|---|
| FR-000 | One line | `path/to/file` | `supabase/tests/000_name.test.sql` | Pass or Fail |

---

## 3. Tasks

| Task | Done | Notes |
|---|:---:|---|
| T000 | Yes or No | |

---

## 4. Test results

| Layer | Command | Result |
|---|---|---|
| Database rules | `npx supabase test db` | X passed, 0 failed |
| App logic | `npm test` (in `apps/mobile`) | X passed, 0 failed |
| Website | `npm test` (in `apps/web`) | X passed, 0 failed |
| Types and lint | `npx @expo/agent-cli typecheck` and `lint` | 0 errors, 0 warnings |

---

## 5. Quickstart rows checked by hand

| Row | What I did | What I saw | Result |
|---|---|---|---|
| 0 | | | Pass or Fail |

Checked on: Android emulator, iPhone, browser (delete what does not apply).

---

## 6. Constitution check

| Rule | Held? | Note |
|---|:---:|---|
| Simple code | Yes or No | |
| Every piece tested | Yes or No | |
| No keys in git | Yes or No | |
| Plain words on screen | Yes or No | |
| Less is more | Yes or No | |
| Private by default | Yes or No | |
| Works on a weak connection | Yes or No | |

---

## 7. Open problems

- None, or a list of what is still wrong and who fixes it.

---
*Back to [Modules](../README.md)*
