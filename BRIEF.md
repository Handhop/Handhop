# Handhop: Brief

Source: `Handhop Platform.pdf` (Dec 2026). Anything marked **(guess)** is an untested estimate. Anything marked **TBD** is not decided.

> The PDF has no "Open items" tab in its text (the other tabs point to it). Items below marked TBD come from the other tabs. Check the original doc for the Open items list and add it here.

## 1. What it is

A Davao City marketplace for home services. A **Client** books a **Specialist** in the app. The two founders run it as **Admins**. We earn a **flat fee per job**, taken from the Specialist's wallet.

- **Where:** Davao City, 2-3 areas, 3-4 categories (not the whole city).
- **Payment at the start:** Client pays the Specialist **cash**. The app never handles Client money in Phase 1.
- **Order of work:** run it by hand first (Messenger group, form, sheet). Build the app only if the test works.
- **Name:** Handhop. Domain: handhop.app.

## 2. Words (use these exact words everywhere)

| Word | Meaning |
|---|---|
| Client | Person who books a service |
| Specialist | Worker. Signs up with ID and selfie, Admin approves |
| Admin | One of the two founders |
| Wallet | Specialist's prepaid balance. Pays our fees only. No withdrawals. Top up with GCash, Maya or card |
| Flat fee | Fixed amount per job, taken from the wallet when the Specialist accepts, returned if the Client cancels. Amount TBD |
| Minimum balance | Least wallet amount to accept a job. Equals one flat fee |
| "Starts at" price | Lowest price on a Specialist's profile. A guide only |
| Quote | Real price the Specialist sends after seeing the job. Client must approve |
| Strike | Mark for a no-show or late cancel |
| Report | Button that sends a person or message to Admins |

## 3. Phase 1 (MVP) scope

### Client
- Sign up, save addresses, see booking history.
- Search and browse categories. Filter by location and rating.
- Search nearby by radius (1, 3, 5, 10 km) around a saved address. Nearest first.
- See each Specialist's "starts at" price, rating and status (Available, Busy, Offline; no times).
- Book with date, time and map pin. Choose how long to wait for an answer (5 min, 10 min, 1 hour).
- Approve the quote before work starts. Approve again if the price changes.
- Confirm the job is done and the amount paid (our price check).
- Report a problem within 24 hours. Ask for a free fix within 7 days. Up to 3 photos on a report.
- Rate and review (completed jobs only). Report a Specialist.
- Pay cash. The app does not touch the money.

### Specialist
- Sign up with ID and selfie. One account per ID. Admin approves by hand.
- Profile, area, "starts at" prices.
- Set Available, Busy or Offline.
- Accept or decline requests. Sees the area first, exact address only after accepting.
- Mark On the Way, In Progress, Completed. Upload before and after photos.
- Send a quote: labor, optional travel charge, parts, who buys the parts.
- Top up wallet. See balance and history. Low balance alert.
- Report a Client. Reply to a report within 48 hours (text and up to 3 photos).

### Chat
- Opens only after the booking is accepted. Text only (no photos).
- Phone numbers are blocked.
- Report button on messages.

### Admin (website dashboard, not in the phone app)
- Approve Specialists (check ID and selfie).
- See all bookings. Handle reports: warn, suspend, ban (by phone, email and ID number).
- One report page shows all photos: Client's, Specialist's reply, job before and after.
- Set the flat fee and minimum balance without a new app version.
- Fix wallets by hand. Manage categories.

## 4. Rules already agreed

**Booking**
- One request at a time, to one Specialist.
- Statuses (exactly one at a time): Pending, Accepted, On the Way, In Progress, Paused (Phase 2), Completed, Cancelled, Disputed.
- Quote is a step, not a status.

**Cancelling**
- Free: before accept, more than 2 hours before the time, or if the Specialist is late.
- Other cancels are late cancels. 3 late cancels or no-shows in 30 days = Client blocked from booking for 24 hours.
- Fee returned if the Client cancels. No fee if the request expires or is declined.

**Money**
- Fee is taken when the Specialist accepts.
- Wallet: Specialists only. Fees only. No withdrawals. No free starter credit.
- No checking fee for the first visit.
- Price check: 3 "No" answers in 30 days flags the Specialist.
- A Specialist cannot charge above the approved quote.

**After the job**
- 24 hours to report. 7 days to ask for a free fix. Specialist replies in 48 hours. One free return visit.

**Trust**
- Exact address shown only after accept. Chat only after accept.
- Reviews: completed jobs only. Specialist can reply. Abusive reviews can be removed.
- SMS codes: 3 per phone per hour.
- Terms: no charging above the quote, no taking Clients off the app.
- Admin work runs by itself unless someone uses Report.

## 5. Main flow (Phase 1)

```
Client finds Specialist -> picks date, time, place -> Send request (Pending)
  -> Specialist accepts (fee taken, address shown, chat opens)  [or request expires]
  -> Specialist taps On the Way -> sees job -> sends quote
  -> Client approves quote -> In Progress
  -> Specialist taps Completed (+ after photos)
  -> Client confirms done + amount paid (auto-completes after a set time, 24h is the idea)
  -> Client reviews -> 24h to report, 7 days for a free fix
```

**Exceptions**
- Client declines the quote after the visit: TBD. Assumed fee is returned.
- No-show: TBD.
- Typhoon, brownout, flood, fire: Phase 2 (Emergency Reschedule). Until then normal cancel rules.

## 6. Screen text (draft, not final)

| Step | Client sees | Specialist sees |
|---|---|---|
| Pending | Waiting for the Specialist to accept | New request. Accept or Decline |
| Accepted | Accepted. You can now chat | Go to the address. Tap On the Way when you leave |
| On the Way | The Specialist is on the way | Look at the job, then send your quote |
| Quote sent | Approve the quote to start the work | Waiting for the Client to approve your quote |
| In Progress | Work is in progress | Tap Completed when the job is done, and add after photos |
| Completed | Confirm the job is done and the amount paid, then leave a review | Waiting for the Client to confirm |

## 7. Design principles

1. Less is more. One job per screen.
2. Add information only if it helps the user do something.
3. Clean: lots of space, few colors, one main button per screen (guess).
4. Fewest taps from open to booked. Goal: repeat Client with a saved address books in 4 taps or fewer (guess).
5. Show things when they matter.
6. Plain, short words.
7. Works on a weak connection (guess).

**Flow rules:** start from what we know; ask only what the next step needs; buttons name the action ("Send request", "Approve quote", "Confirm paid", never "Submit" or "OK"); every screen says what happens next; no dead ends; confirm only steps that cost money or cannot be undone.

Not decided: colors, logo, fonts, app language (English, Tagalog, Bisaya or mix), screen sketches (search, booking, quote, job status, wallet).

## 8. Categories

- **Start (4):** aircon cleaning and repair, plumbing, electrical, house cleaning.
- **Next:** appliance repair, handyman, painting, carpentry, pest control.
- **Proposed, stage TBD:** tutors and coaches, petty jobs, beauty and grooming, food and small business, events.
- **Later:** masonry and tile, roofing, welding, water pump, gardening, moving, CCTV and WiFi, computer and phone repair, locksmith.
- Admins add and remove categories in the app.
- Electrical may need a licence check. Ask the lawyer.

## 9. Not in Phase 1 (do not build)

- **Phase 2:** online payments, pay Specialist on Client confirm, late-cancel fee, change requests and Paused, Emergency Reschedule, photos in chat, saved Specialists.
- **Phase 3:** NBI or barangay clearance, auto ID check, Specialists rate Clients, guarantee and redo flow, safety tools, referral codes, badges.
- **Phase 4:** one request to many Specialists, fixed price tiers, weekly repeat bookings, promo codes, boosted listings.

## 9b. Decisions from the team notes (2026-12-28)

- **Start areas (2):** Poblacion and Agdao; Buhangin, Lanang and Sasa.
- **Petty jobs at start:** queue or errand runner, event helper, house day. The Specialist sets a day rate and the Client agrees to the price.
- **Blocks:** a 10-day block also applies to Specialists for very poor work, consecutive negative feedback, consecutive back jobs or consecutive no-shows.
- **Wallet (decided 2026-12-28):** a Specialist needs at least one flat fee in the wallet to accept a job. The balance never goes below zero. Below one fee, they are told a Client picked them, but cannot see job details until they top up. The minimum balance equals one flat fee.
- **Recruiting:** use a presentation to convince Specialists to join. Recruit the 50-80 after the 10-Specialist test.
- **Language:** everything is in English, for Clients, Specialists and Admins.
- **Client blocks:** first block 24 hours, repeat blocks 10 days, a 3rd block goes to Admin review.
- **Specialist no-show:** Client pays nothing, fee returned, Specialist gets a strike.
- **Client no-show:** Specialist taps "I'm here", waits 15 minutes, then reports. Fee is not returned and the Client gets a strike.
- **Declined quote after the visit:** the fee is returned.
- **Auto-complete:** 24 hours after the Specialist taps Completed.
- **Stage 1 cash check:** both confirm. The Specialist posts "done", the Client replies "confirmed" with the amount paid.
- **Weak signal:** push alert plus an SMS for each new request.
- **Pin outside the launch area:** blocked for now.
- **Late Specialist:** no "I'm here" 15 minutes after the booked time. A Client can report a Specialist no-show 30 minutes after the booked time. Both are Admin settings.
- **Specialist cancels an Accepted booking** (before On the Way): fee returned, Client told. Less than 2 hours before the booked time adds a late cancel strike.
- **One open request:** a Client can have only one Pending request at a time.
- **Private IDs:** ID, phone and email numbers are stored only as keyed hashes (a secret kept on the server), never as plain values or plain hashes.
- **Onboarding message:** Specialists hear about benefits (own price, pay the fee only on accept, ratings build their name). Clients hear about convenience and trust (every Specialist is verified, unlike Facebook).

## 10. Still to decide

**Numbers:** the flat fee amount. The Stage 1 manual test decides it.

**Before launch (9 checks):** lawyer (Terms, Privacy Policy, independent-worker status), BSP rules for the wallet, accountant, Data Privacy Act for stored IDs, payment gateway, SMS provider, launch area, full category list, plus the name check.

**Unsure:** nothing open. Re-check the no-show and weak-signal rules after the manual test.

## 11. Launch plan

| Stage | What | Length (guess) |
|---|---|---|
| 1. Manual test | Messenger group + form + sheet, cash, 10 Specialists, 20 Clients | Weeks 1-4 |
| 2. Build MVP | Phase 1 features plus legal and setup checks | 8-12 weeks |
| 3. Soft launch | Same 10 + 20 people move into the app | About 4 weeks |
| 4. Grow | Specialists first, then Clients, then categories and areas | No set length |

- **Go to Stage 2 if:** about 30 jobs done, about 1 in 3 Clients book again, most Specialists pay the fee.
- **Stop rule:** fewer than 15 jobs in 4 weeks means change the plan before building.
- **Areas (Wilmer's idea):** 1) Poblacion, Ajada, Agdao; 2) Buhangin, Lanang, Sasa; 3) Toril, Matina, Ulas. Start with the first two.
- **Find Specialists:** TESDA centers, trade schools, Facebook groups. Rivals: Facebook groups and GoodWork.
- **New Client discount:** big first-booking discount, paid from our fee. Amount TBD.

## 12. Tech (already in this folder)

Expo + React Native app (Expo Router, TypeScript) in `src/app`.

| Part | Choice | Why |
|---|---|---|
| Backend and database | Supabase (Postgres) | Skills already installed |
| Website | One Next.js project in `apps/web`: the public landing page at `/` and the Admin dashboard at `/admin`. Same Supabase database. Free hosting | Big screen for IDs, photos and settings. No store review. Only the two founders log in to `/admin` |
| Folder layout | One repo with `apps/mobile` (Expo), `apps/web` (Next.js), `supabase/`, `specs/`, `docs/` | Each app has its own install. Both share one database |
| Map in the app | MapLibre (`@maplibre/maplibre-react-native`) | Free, open source, fully customizable |
| Map tiles | MapTiler free plan first. Move to Protomaps on Cloudflare R2 when we grow | Free at our size. Switching later is a one-line change |
| "Nearby within X km" | PostGIS in Supabase | Runs in the database, no maps service needed |
| Pick a place | Drag a pin on the map | Matches the brief. No address search for now |
| Payments (wallet top-up) | PayMongo (GCash, Maya, card). MCP link not confirmed yet. Test keys first | Needed in Phase 1 for wallet top-ups |

**Notes**
- MapLibre needs an Expo development build. It does not run in Expo Go.
- Do not use the public OpenStreetMap tile server. Its rules ban app traffic.
- API keys (MapTiler, PayMongo, Supabase) stay in env files and never go to GitHub.
