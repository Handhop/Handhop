# Quickstart: check that Handhop works

A run-and-check guide. It does not hold code. Details live in [data-model.md](./data-model.md) and [contracts/](./contracts/).

## What you need

- Node.js and npm
- Docker Desktop (runs Supabase on your computer)
- The Supabase CLI (`npx supabase` works)
- An Android phone or emulator, or an iPhone. The pin map uses react-native-maps, which works in Expo Go. We chose it over MapLibre (needs a development build and a MapTiler key). Switch later if we want cheaper tiles. The map is kept inside `PinPicker.tsx`. On Android it needs a Google Maps key before the tiles show (the emulator shows a blank grey map without one)
- Free accounts later: MapTiler (map tiles), PayMongo (test keys), an SMS provider

## Keys and files

1. In `apps/mobile/` and in `apps/web/`, copy `.env.example` to `.env.local` (the real file is ignored by git).
2. Fill in:
   - `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (safe to ship in the app)
   - `EXPO_PUBLIC_MAPTILER_KEY` (a public key limited to the app's name in the MapTiler dashboard)
   - Server-only values for Edge Functions and the Admin website: `SUPABASE_SERVICE_ROLE_KEY`, `PAYMONGO_SECRET_KEY` (test), `PAYMONGO_WEBHOOK_SECRET`, SMS provider key. These go in Supabase's own settings and in the Admin website's host settings, never in the app.

## Start everything locally

1. `npx supabase start` (database, auth, storage on your computer)
2. `npx supabase db reset` (builds all tables, rules, seed categories and areas)
3. `npx supabase functions serve` (Edge Functions)
4. In `apps/mobile/`: `npx @expo/agent-cli dev --android` or `--ios` (the app)
5. In `apps/web/`: `npm run dev` (the landing page, and the Admin dashboard at `/admin`, on a local address)

Local login codes are not sent. Test numbers use a fixed code from the Supabase local settings.

## Run the tests

| What | Command | Should show |
|---|---|---|
| Database rules | `npx supabase test db` | All tests pass |
| App logic | `npm test` inside `apps/mobile/` | All tests pass |
| Types and lint | `npx @expo/agent-cli typecheck` and `npx @expo/agent-cli lint` inside `apps/mobile/` | No errors |
| Website and Admin | `npm test` inside `apps/web/` | All tests pass |

## Walk-through checks (one per user story)

Use three local accounts: one Client, one Specialist, one Admin.

| # | Story | Do this | You should see |
|---|---|---|---|
| 1 | Specialist joins (US2) | Sign up as Specialist with a test ID and selfie | "Waiting for approval". No requests can arrive |
| 2 | Admin approves (US10) | On the Admin website, open the waiting Specialist and approve | Verified mark. Specialist can set a profile |
| 3 | Wallet (US7) | As the Specialist, top up with a PayMongo test payment | Balance goes up after "Waiting for payment" clears |
| 4 | Search (US3) | As the Client, pick a category and 3 km | Only nearby Specialists, nearest first |
| 5 | Book (US1) | Pick a time and a pin, tap Send request | "Waiting for the Specialist to accept" |
| 6 | Accept | As the Specialist, tap Accept | Fee leaves the wallet. Exact address and chat appear |
| 7 | Low wallet | Drain the wallet below one fee, send another request | "A Client picked you. Top up to see the job" |
| 8 | Quote (US4) | Tap On the Way, send a quote, approve it as the Client | Status changes to In Progress |
| 9 | Finish | Tap Completed with an after photo. As the Client, confirm the amount | Booking Completed |
| 10 | Cancel (US5) | Make a booking and cancel it 1 hour before the time | A late cancel. Fee returned. One strike |
| 11 | Block | Repeat three late cancels | Client is blocked for 24 hours with a plain message |
| 12 | Chat (US6) | Send a phone number in chat | Message refused with a plain reason |
| 13 | Report (US8) | Report a problem with 3 photos | Booking Disputed. Admin sees all photos on one page |
| 14 | Review (US9) | Review a Completed job | Review appears. Cannot review an unfinished job |
| 15 | Settings | In Admin, change the flat fee | The next accept uses the new fee |
| 16 | One open request | As a Client, send a request, then try a second one | Refused: "You already have a request waiting" |
| 17 | Specialist cancels | As the Specialist, cancel an Accepted booking | Fee returned, Client told. A cancel under 2 hours ahead adds a strike |

## Before you ship (not code)

Legal checks (Terms, Privacy Policy, independent-worker status, BSP wallet rules, accountant, Data Privacy Act for stored IDs), a live payment gateway, an SMS provider, and the final launch area. These are listed in `BRIEF.md`.
