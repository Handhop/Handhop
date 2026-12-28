# Research: Handhop MVP (Phase 1)

Every choice below has: the decision, why, and what else was looked at. Nothing here is a leftover question. Items marked **check at install** depend on package versions that must be confirmed with `npx @expo/agent-cli` when the code is written (the app uses Expo SDK 58, newer than anything remembered).

## R1. Where the business rules live

- **Decision:** Rules that touch money, statuses, strikes or privacy run inside Postgres functions (called with `supabase.rpc`). The phone app and the Admin website only call them.
- **Why:** One place to test. A bug or a hacked app cannot skip a rule, because the database refuses. Fee-taking and refunds need an all-or-nothing transaction.
- **Alternatives:** Rules in the app (easy to bypass, bad for money). A separate API server (extra thing to run and pay for).

## R2. Backend and database

- **Decision:** Supabase: Postgres, Auth, Storage, Realtime, Edge Functions, `pg_cron`.
- **Why:** Skills already installed, free tier fits the manual test and soft launch, one login system for the app and the Admin website, row-level security built in.
- **Alternatives:** Firebase (weaker for relational rules and money), custom Node server (more to build and run).

## R3. Login

- **Decision:** Phone number with an SMS code (Supabase Auth phone login). Limit 3 codes per phone per hour (FR-005). Admins log in with email and password plus a code, on the website only.
- **Why:** Clients and Specialists in Davao use phones, not email. Bans work by phone number.
- **SMS provider:** Not chosen. **Decision:** pick one from the "before launch" checks; the plan only needs "an SMS provider that Supabase Auth supports". During build use Supabase's test OTP numbers so nothing is sent.

## R4. Distance search

- **Decision:** PostGIS `geography(Point)` on Specialists and a `search_specialists` function using `ST_DWithin` with a GiST index. Radius choices 1, 3, 5, 10 km. Results sorted by distance.
- **Why:** Runs in the database, free, no maps service needed.
- **Alternatives:** Distance in the app (loads everyone), a maps API (costs money).

## R5. Maps in the app

- **Decision:** MapLibre (`@maplibre/maplibre-react-native`) with MapTiler free tiles. Only a drag-a-pin picker and a small area map. Move to Protomaps on Cloudflare R2 later if needed.
- **Why:** Free, open source, fully styleable. No address search in Phase 1 (pin only).
- **Check at install:** that the library supports SDK 58 and React Native 0.88. It needs a development build, so it does not run in Expo Go. If it does not support this SDK, use `react-native-maps` with Apple Maps on iOS and the default on Android, and keep the pin picker behind one small component so the map library can be swapped.
- **Rule:** never use the public OpenStreetMap tile server.

## R6. Admin website

- **Decision:** Next.js app in `apps/web/` (the same project also holds the public landing page at `/`, with the Admin pages under `/admin`), hosted free (Vercel or Cloudflare), same Supabase project. Only users with the Admin role can sign in. It uses the Supabase service key only on the server, never in the browser.
- **Why:** Big screen for IDs and photos. No store review. Already known from the JAXIS StatLab work.
- **Alternatives:** Admin screens in the phone app (cramped), Expo web (weaker for tables and photo review).

## R7. Wallet and money

- **Decision:** An append-only `wallet_entries` table (top-up, fee, refund, fix). Balance is the sum. A Specialist needs at least one flat fee to accept, and the balance never goes below zero (a check inside the accept function, locked per Specialist so two accepts cannot race). Amounts are whole centavos (integers), never decimals.
- **Why:** The constitution forbids overwriting a balance. A history is auditable and easy to test.
- **Alternatives:** A single balance column (no history, easy to corrupt).

## R8. Wallet top-ups (payment)

- **Decision:** PayMongo Checkout or payment links for GCash, Maya and card. Flow: the app asks an Edge Function to create a payment, opens the PayMongo page in the browser, and a PayMongo webhook tells another Edge Function the payment succeeded. Only the webhook adds money. The webhook checks PayMongo's signature and ignores repeats (the payment id is unique).
- **Why:** The phone must never be trusted to say "I paid". Test keys until launch.
- **Check:** PayMongo's published docs for the exact webhook events and signature header. The MCP link given earlier did not resolve, so build against the normal REST API and webhooks, not MCP. Wallet rules from the BSP (central bank) are a legal check before launch; the design keeps the wallet fee-only with no withdrawals to stay simple.

## R9. Notifications

- **Decision:** Expo push notifications for every new request, plus an SMS for the same event (FR-046). Both sent by a database trigger that calls an Edge Function.
- **Why:** SMS works without mobile data, which covers weak signal.
- **SMS cost:** one SMS per new request. Keep the text short. Admin setting can turn SMS off.

## R10. Scheduled work

- **Decision:** `pg_cron` runs every minute: expire Pending requests, auto-complete jobs after 24 hours, end blocks, close the 15-minute Client no-show wait, flag overdue report replies.
- **Why:** In the database, so it needs no extra server.

## R11. Privacy rules

- **Exact address:** stored in `booking_addresses`, a separate table. Row-level security lets the Specialist read it only when the booking is Accepted or later. Before that the Specialist sees only `area_label` and a rounded location.
- **Phone numbers in chat:** blocked by a database check on insert (digit patterns such as 09xx, +639xx, and spaced or worded digits). Rule is tested with many examples.
- **IDs and selfies:** private storage bucket. Only the owner and Admins can read, through short-lived signed links. One account per ID by a unique keyed hash (HMAC-SHA256) of the ID number. The secret lives in Supabase Vault or Edge Function secrets, never in the app or the repository. A plain hash is not used, because ID numbers are easy to guess and a plain hash could be reversed.
- **Bans:** `bans` table of phone, email and ID number, all stored as the same keyed hash (HMAC-SHA256), checked at sign-up.

## R12. Testing

- **Decision:** Three layers.
  - Database rules: SQL tests (pgTAP via `supabase test db`) for every function, every status change, strikes, blocks, wallet, and row-level security.
  - App logic: Jest with `jest-expo` for pure code (formatting, validation, status helpers) and key screens.
  - Admin website: Vitest for logic, plus a few browser checks.
- **Why:** The constitution says every piece is tested and money gets the most. Most rules are in SQL, so most tests are SQL.

## R13. Language and copy

- **Decision:** English only. All screen text in one file (`apps/mobile/src/lib/copy.ts`), so wording stays plain and consistent. Buttons name the action.

## R14. Weak connection

- **Decision:** Cache the last results (search, bookings) with the app's local storage and show them first, then refresh. Shrink photos on the phone before upload (target under 400 KB). Retry uploads. Keep screens light.

## R15. Things not decided that do not block the build

| Item | How the plan handles it |
|---|---|
| Flat fee amount | A setting in the database. Seed value is a placeholder. The manual test sets it |
| SMS provider | Behind one Edge Function. Swap by changing that function |
| Colours, logo, fonts | Theme tokens in one file. Placeholder neutral theme until the name check ends |
| Legal checks | Listed as launch gates in `plan.md`, not build tasks |

## R16. Database changes and photo storage (decided 2026-12-28)

- **Decision:** All table and rule changes are migration files in `supabase/migrations/`, committed to git. A GitHub Action runs `supabase db push` when a change is merged to `main`, first against a separate staging project, then against the live project. No Prisma.
- **Why:** Most Handhop rules are SQL (functions, row-level security, PostGIS, `pg_cron`). Prisma does not cover those, so it would add a second tool without removing any work. It also cannot run inside the phone app.
- **Secrets:** the Supabase access token and database password live in GitHub Actions secrets, never in the repository.
- **Photos:** Supabase Storage with private buckets for now (row-level rules and signed links are built in, which suits ID photos). Every upload goes through the one `signed-upload` function, so moving photos to Cloudflare R2 later (cheaper at large size, no download fees) is a small change.
- **Alternatives:** Prisma Migrate (poor fit, see above). Supabase's own GitHub integration with preview branches (easier, but needs the paid Pro plan). Cloudflare R2 from day one (more code for private ID photos).
