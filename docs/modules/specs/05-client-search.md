# Module 05: Client finds a Specialist nearby

*Made by `node scripts/progress.mjs`. Do not edit by hand. Words come from `modules.json` and the task lines from `tasks.md`.*

**Status:** Built and tested | **Built:** 8/8 | **Tested:** 2/2 | **Where:** Database, Phone app

## What this module is

Distance search, categories, price, rating, status, saved addresses, map pin.

**When it is done you can:** Sign in as a Client, pick a category, and see approved Specialists nearby on a list and map.

**Needs first:** Modules 01 to 03.

## Where to read more

- Story and requirements: US3 in [spec.md](../../specs/001-handhop-mvp/spec.md) (FR-001, FR-006, FR-007, FR-008, FR-040)
- Tables: [data-model.md](../../specs/001-handhop-mvp/data-model.md)
- Functions: [contracts/](../../specs/001-handhop-mvp/contracts/)
- How to check by hand: [quickstart.md](../../specs/001-handhop-mvp/quickstart.md)

## Build tasks (8/8)

**Database**

- [x] T056 Functions `search_specialists`, `list_categories`, `save_address` in `supabase/migrations/0011_search_functions.sql`

**Phone app**

- [x] T058 Map pin picker component (drag a pin, MapLibre with MapTiler tiles) in `apps/mobile/src/components/PinPicker.tsx`; keep the map library inside this one component so it can be swapped
- [x] T059 Client home: category list, distance chips (1, 3, 5, 10 km), rating filter, results list with price, rating, status, distance, Verified in `apps/mobile/src/app/(client)/index.tsx` and `apps/mobile/src/features/search/`
- [x] T060 Saved addresses screen in `apps/mobile/src/app/(client)/addresses.tsx`
- [x] T061 Empty state with a "Widen distance" button in `apps/mobile/src/features/search/EmptyResults.tsx`
- [x] T062 Cache last search results on the phone and show them first in `apps/mobile/src/features/search/cache.ts` with tests in `apps/mobile/tests/search-cache.test.ts`
- [x] T063 Client onboarding screens with the convenience and trust copy (FR-040) in `apps/mobile/src/app/(client)/welcome.tsx`

**Other**

- [x] T057 Install check first: run `npx @expo/agent-cli status`, install the map library, and set up the development build for MapLibre (document in `quickstart.md`). If it does not support this SDK, choose `react-native-maps` ...

## Test tasks (2/2)

**Database**

- [x] T054 pgTAP: `search_specialists` returns only approved, not blocked Specialists inside the radius, nearest first, for 1, 3, 5 and 10 km, in `supabase/tests/040_search.test.sql`
- [x] T055 pgTAP: `save_address` refuses a pin outside open launch areas, in `supabase/tests/041_address_area.test.sql`

## Verification

Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to `verifications/05-client-search-verification.md`.

---
*Back to [Modules](../README.md)*
