# Feature Specification: Handhop MVP (Phase 1)

**Feature Branch**: `001-handhop-mvp`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "A Davao City app where Clients book home-service Specialists, pay cash, and we earn a flat fee per job taken from the Specialist's wallet. Source: BRIEF.md (Phase 1 only)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Client books a Specialist (Priority: P1)

A Client finds a nearby Specialist, picks a date, time and place, and sends a request. The Specialist accepts, comes, sends a quote, the Client approves it, the job is done, and the Client pays cash.

**Why this priority**: This is the whole product. Without a completed booking there is nothing to earn from.

**Independent Test**: With one approved Specialist and one Client, run one booking from request to Completed. The flat fee leaves the Specialist's wallet on accept.

**Acceptance Scenarios**:

1. **Given** a Client with a saved address, **When** they pick a Specialist, a time, and tap Send request, **Then** the booking is Pending and says "Waiting for the Specialist to accept".
2. **Given** a Pending booking, **When** the Specialist accepts, **Then** the flat fee is taken from their wallet, the exact address shows, and chat opens.
3. **Given** an Accepted booking, **When** the Specialist taps On the Way, then sends a quote, **Then** the Client sees the quote and a button to approve it.
4. **Given** an approved quote, **When** the Specialist taps Completed and adds after photos, **Then** the Client is asked to confirm the job is done and the amount paid.
5. **Given** a Pending booking that nobody answers, **When** the Client's chosen wait time ends, **Then** the request expires and no fee is taken.

---

### User Story 2 - Specialist joins and is approved (Priority: P1)

A Specialist signs up with an ID and a selfie. An Admin checks them and approves. The Specialist tops up the wallet and can then receive requests.

**Why this priority**: No Specialists means no bookings. Approval keeps Clients safe.

**Independent Test**: Sign up a Specialist, approve them as Admin, top up the wallet to the minimum, and confirm they appear in Client search.

**Acceptance Scenarios**:

1. **Given** a new Specialist, **When** they upload an ID and selfie, **Then** their account is Waiting for approval and they cannot take jobs.
2. **Given** an ID already used by another account, **When** a second account uses it, **Then** sign-up is blocked.
3. **Given** an approved Specialist with less than one flat fee in the wallet, **When** a Client picks them, **Then** they get an alert that they were picked and a low balance notice, but cannot see the job details or accept until they top up.
4. **Given** an Admin, **When** they approve a Specialist, **Then** the Specialist can set a profile, an area, "starts at" prices and a status.

---

### User Story 3 - Client finds a Specialist nearby (Priority: P1)

A Client browses a category and sees only Specialists inside a chosen distance, nearest first, with price, rating and status.

**Why this priority**: Far-away Specialists may not come, so distance search decides whether a booking works.

**Independent Test**: Create Specialists at known spots. Search from a saved address at 1, 3, 5 and 10 km and check who shows.

**Acceptance Scenarios**:

1. **Given** a saved address and a 3 km radius, **When** the Client searches a category, **Then** only Specialists within 3 km show, nearest first.
2. **Given** a Specialist who is Offline, **When** the Client views the list, **Then** the Specialist shows as Offline.
3. **Given** no Specialists in range, **When** the search ends, **Then** the Client sees a plain message and a button to widen the distance.

---

### User Story 4 - Quote and price check (Priority: P2)

After seeing the job, the Specialist sends a quote (labor, optional travel charge, parts, who buys parts). The Client approves it. If the price changes, a new quote is needed. At the end the Client confirms the amount paid.

**Why this priority**: Cash payment hides the real price, so the quote and the paid-amount question protect Clients.

**Independent Test**: Send a quote, approve it, then answer "No" to the paid-amount question three times in 30 days and check the Specialist is flagged.

**Acceptance Scenarios**:

1. **Given** a sent quote, **When** the Client has not approved it, **Then** work cannot start.
2. **Given** an approved quote, **When** the price must change, **Then** the Specialist sends a new quote and the Client approves it before more work.
3. **Given** a Completed job, **When** the Client answers "No" to the amount paid, **Then** it counts toward a flag. Three in 30 days flags the Specialist for Admin review.
4. **Given** a Client who does not confirm, **When** the auto-complete time passes, **Then** the job completes by itself.

---

### User Story 5 - Cancelling and strikes (Priority: P2)

A Client cancels a booking. Free cancels cost nothing. Late cancels and no-shows count as strikes.

**Why this priority**: Protects Specialists' time and keeps the fee fair.

**Independent Test**: Cancel in each case (before accept, more than 2 hours ahead, Specialist late, other) and check strikes and the fee refund. Add three strikes in 30 days and check the 24-hour block.

**Acceptance Scenarios**:

1. **Given** a Pending booking, **When** the Client cancels, **Then** it is free and no fee was taken.
2. **Given** an Accepted booking more than 2 hours away, **When** the Client cancels, **Then** it is free and the fee is returned.
3. **Given** a booking less than 2 hours away, **When** the Client cancels and the Specialist is not late, **Then** it is a late cancel strike and the fee is returned.
4. **Given** three strikes in 30 days, **When** the Client tries to book, **Then** they are blocked for 24 hours with a plain message. They can still see their history and chat on existing bookings.
5. **Given** an Accepted booking, **When** the Specialist cancels, **Then** the fee is returned and the Client is told. If it is less than 2 hours before the booked time, the Specialist also gets a late cancel strike.

---

### User Story 6 - Chat (Priority: P2)

After a booking is accepted, the Client and Specialist chat in text. Phone numbers are blocked. Either side can report a message.

**Why this priority**: Needed to agree on details, and the number block keeps deals on the app.

**Independent Test**: Try to chat on a Pending booking (blocked), then on an Accepted one (works), then send a phone number (blocked).

**Acceptance Scenarios**:

1. **Given** a Pending booking, **When** either person opens chat, **Then** chat is not available.
2. **Given** an Accepted booking, **When** someone sends text with a phone number, **Then** the message is blocked with a plain reason.
3. **Given** any message, **When** the Report button is tapped, **Then** it goes to the Admins.

---

### User Story 7 - Wallet (Priority: P2)

A Specialist tops up with GCash, Maya or card. The wallet pays fees only and cannot be withdrawn. The fee is taken on accept and returned on a Client cancel.

**Why this priority**: This is how we earn.

**Independent Test**: Top up with a test payment, accept a job, check the entry and balance, cancel as the Client, check the refund entry.

**Acceptance Scenarios**:

1. **Given** a Specialist at or above the minimum balance, **When** they accept a request, **Then** the flat fee leaves the wallet and a history entry is added.
2. **Given** a Client cancel, **When** the cancel is processed, **Then** the fee is returned with a history entry.
3. **Given** a top-up mistake, **When** an Admin fixes it, **Then** the fix is a new history entry, not an overwrite.

---

### User Story 8 - Problems after the job (Priority: P3)

Within 24 hours the Client can report a problem with up to 3 photos. Within 7 days they can ask for a free fix. The Specialist replies in 48 hours with text and up to 3 photos. Admins review everything on one page.

**Why this priority**: Builds trust, but only matters after jobs complete.

**Independent Test**: Complete a job, report it, reply as the Specialist, then open the Admin report page and check all photos show.

**Acceptance Scenarios**:

1. **Given** a Completed job under 24 hours old, **When** the Client reports, **Then** the booking becomes Disputed.
2. **Given** a report, **When** the Specialist has not replied in 48 hours, **Then** the Admins see that it is overdue.
3. **Given** a report, **When** an Admin opens it, **Then** the Client photos, Specialist reply photos, and before and after photos show together.

---

### User Story 9 - Reviews (Priority: P3)

After a Completed job, the Client rates and reviews. The Specialist can reply. Admins can remove abusive reviews.

**Why this priority**: Helps Clients choose, but not needed for the first booking.

**Independent Test**: Try to review an unfinished job (blocked), then a Completed one (works).

**Acceptance Scenarios**:

1. **Given** a booking that is not Completed, **When** the Client tries to review, **Then** it is not allowed.
2. **Given** a review, **When** the Specialist replies, **Then** the reply shows under the review.

---

### User Story 10 - Admin runs the platform (Priority: P1)

On a website dashboard (not in the phone app), Admins approve Specialists, handle reports (warn, suspend, ban), set the flat fee and block numbers, fix wallets, and manage categories.

**Why this priority**: The platform cannot open or stay safe without it.

**Independent Test**: As an Admin, change the flat fee and check the next accept uses it. Ban an account and check the same phone, email and ID cannot sign up again.

**Acceptance Scenarios**:

1. **Given** an Admin changes the flat fee, **When** the next Specialist accepts, **Then** the new fee is used with no app update.
2. **Given** a banned account, **When** someone signs up with the same phone, email or ID number, **Then** sign-up is blocked.
3. **Given** an Admin adds a category, **When** Clients open search, **Then** the new category shows.

---

### Edge Cases

- A Specialist accepts but the wallet fell below the fee between request and accept: accept is refused with a plain message.
- Two Specialists cannot take the same request, because a Client sends to one Specialist at a time.
- A Client declines the quote after the Specialist's visit: the fee is returned, since the Specialist made the visit and earned nothing (decided 2026-12-28).
- A no-show: see FR-044.
- A Specialist in a weak-signal area: gets a push alert plus an SMS (FR-046).
- An address pin outside the launch area: the app blocks it for now, with a plain message that Handhop is not there yet (decided 2026-12-28).
- A Client with a 24-hour block opens the app: they can still view history and chat on existing bookings, but cannot send a new request.
- A typhoon, brownout, flood or fire: normal cancel rules apply (Emergency Reschedule is Phase 2).

## Requirements *(mandatory)*

### Functional Requirements

**Accounts and trust**
- **FR-001**: Clients MUST be able to sign up, save addresses, and see booking history.
- **FR-002**: Specialists MUST sign up with an ID and a selfie, and MUST NOT take jobs until an Admin approves.
- **FR-003**: The system MUST allow only one account per ID.
- **FR-004**: Admins MUST be able to warn, suspend or ban, and bans MUST apply by phone, email and ID number.
- **FR-005**: Login codes by SMS MUST be limited to 3 per phone per hour.

**Search and booking**
- **FR-006**: Clients MUST be able to browse categories and filter by location and rating.
- **FR-007**: Clients MUST be able to search by distance (1, 3, 5 or 10 km) from a saved address, nearest first.
- **FR-008**: Each Specialist MUST show a "starts at" price, a rating, and one status: Available, Busy or Offline (no times).
- **FR-009**: Clients MUST book with a date, time and map pin, and choose how long to wait (5 minutes, 10 minutes or 1 hour).
- **FR-010**: A Client MUST send a request to one Specialist at a time. A Client MUST NOT be able to send a new request while another request of theirs is still Pending.
- **FR-011**: Specialists MUST see only the area before accepting. The exact address MUST show only after accept.
- **FR-012**: Every booking MUST be in exactly one status: Pending, Accepted, On the Way, In Progress, Completed, Cancelled or Disputed. (Paused is Phase 2.)
- **FR-013**: A request MUST expire when the Client's chosen wait time ends, with no fee taken.

**Quote and price check**
- **FR-014**: Specialists MUST send a quote with labor, an optional travel charge, parts, and who buys the parts.
- **FR-015**: Work MUST NOT start until the Client approves the quote. A price change MUST need a new approved quote.
- **FR-016**: A Specialist MUST NOT charge above the approved quote. Because the Client pays cash, the app cannot block this. It MUST catch it through the amount-paid question (FR-017), and a Specialist flagged that way goes to Admin review.
- **FR-017**: The Client MUST confirm the job is done and the amount paid. Three "No" answers in 30 days MUST flag the Specialist.
- **FR-018**: A job MUST complete by itself 24 hours after the Specialist taps Completed, if the Client has not confirmed (decided 2026-12-28; Admin setting).
- **FR-019**: Specialists MUST be able to mark On the Way and Completed, and add before and after photos. The booking moves to In Progress by itself when the Client approves the quote.

**Cancelling**
- **FR-020**: A cancel MUST be free before accept, more than 2 hours before the time, or when the Specialist is late. A Specialist is late when they have not tapped "I'm here" 15 minutes after the booked time (Admin setting). Other cancels MUST count as a late cancel.
- **FR-021**: Three late cancels or no-shows in 30 days MUST block the Client from booking. The first block is 24 hours, repeat blocks are 10 days, and a 3rd block goes to Admin review (decided 2026-12-28).

**Wallet**
- **FR-022**: Only Specialists MUST have a wallet. It pays fees only, with no withdrawals and no free starter credit.
- **FR-023**: Specialists MUST be able to top up with GCash, Maya or card, and see balance and history.
- **FR-024**: The flat fee MUST be taken on accept and returned if the Client cancels. Amount: [NEEDS CLARIFICATION: flat fee amount; the manual test decides it]. Until then the database holds a placeholder of ₱30 so the app can be built and tested.
- **FR-025**: A Specialist MUST have at least one flat fee in the wallet to accept a job, and the balance MUST never go below zero (decided 2026-12-28). The minimum balance is therefore one flat fee and follows the fee setting. A Specialist below it MUST still be told when a Client picks them, but MUST NOT see the job details until they top up. A low balance alert MUST show.
- **FR-026**: Every wallet change MUST be a history entry. Admins MUST be able to fix wallets by hand.
- **FR-027**: The flat fee, auto-complete time, late grace time, no-show wait times and block numbers MUST be Admin settings, changeable without a new app version.

**Chat**
- **FR-028**: Chat MUST open only after accept, text only, with phone numbers blocked and a Report button on each message.

**After the job**
- **FR-029**: Clients MUST be able to report a problem within 24 hours (up to 3 photos) and ask for a free fix within 7 days.
- **FR-030**: Specialists MUST be able to reply within 48 hours with text and up to 3 photos. One free return visit applies.
- **FR-031**: Admins MUST see all photos on one report page.
- **FR-032**: Clients MUST be able to review only Completed jobs. Specialists MUST be able to reply. Admins MUST be able to remove abusive reviews.
- **FR-033**: Specialists MUST be able to report a Client, and Clients MUST be able to report a Specialist.

**Admin**
- **FR-034**: Admins MUST be able to see all bookings, approve Specialists, and add and remove categories.
- **FR-034a**: All Admin tools (approvals, reports, wallet fixes, categories and settings) MUST live on a protected website dashboard, not in the phone app. Only Admin accounts MUST be able to log in. The phone app has only Client and Specialist screens.

**Quality**
- **FR-035**: All screen text MUST use the plain words and button names in the constitution.
- **FR-036**: A repeat Client with a saved address SHOULD book in 4 taps or fewer.
- **FR-037**: Screens MUST stay light and usable on a weak connection: search results show in under 2 seconds on a normal mobile connection, the last results show first from the phone while fresh ones load, and photos are shrunk to under 400 KB before upload.

**Language and onboarding (decided 2026-12-28)**
- **FR-038**: All screens, for Clients, Specialists and Admins, MUST be in plain English.
- **FR-039**: Specialist onboarding MUST show why to join, in plain English: Clients are verified by phone, you set your own price in your quote, you pay the flat fee only when you accept a job, your ratings build your name, and you choose when you are Available. Draft wording, to be checked with the founders.
- **FR-040**: Client onboarding MUST show why to use the app, in English: find a worker near you in a few taps, every Specialist is checked with an ID and selfie (unlike a Facebook group), see price, rating and status before you book, and chat only after the Specialist accepts.
- **FR-041**: Specialists MUST show a "Verified" mark once an Admin approves them.

**Petty jobs and blocks**
- **FR-042**: For petty jobs (queue or errand runner, event helper, house day), the Specialist MUST set a day rate. The Client sees it and agrees to the price before work starts. The agreed price is recorded as the approved quote.
- **FR-043**: A Specialist MUST be blocked for 10 days when any one of these happens (decided 2026-12-28):
  - 3 no-shows in a row.
  - 3 back jobs in a row (the Client reports a problem and asks for a free fix each time).
  - 3 negative reviews in a row (1 or 2 stars).
  - One very serious case that an Admin decides is a block after a report.

  "In a row" means the Specialist's last jobs, with no good job in between. Any job with no problem and a rating of 3 stars or more resets the count. While blocked, the Specialist gets no new requests but can finish jobs already accepted.
- **FR-043a**: A Specialist MUST be banned on the 3rd block within 6 months. An Admin MAY ban sooner for a serious case. The "3 in a row", "10 days" and "3 blocks in 6 months" numbers MUST be Admin settings.
- **FR-044**: If a Specialist does not show up, the Client MUST pay nothing, the fee MUST be returned, the booking MUST become Cancelled, and the Specialist MUST get a strike that counts toward the block rule. If the Client is not there, the Specialist MUST be able to tap "I'm here" and, after 15 minutes, report a Client no-show. The fee is then NOT returned, the booking becomes Cancelled, and the Client gets a strike (decided 2026-12-28).
- **FR-045**: In the Stage 1 manual test, a cash job counts as done only when both sides confirm: the Specialist posts "done" and the Client replies "confirmed" with the amount paid (decided 2026-12-28).
- **FR-046**: When a Client picks a Specialist, the system MUST send a push alert and an SMS ("New request, open Handhop"), so Specialists with weak signal still get it (decided 2026-12-28).
- **FR-047**: A Specialist MUST be able to cancel an Accepted booking before tapping On the Way. The fee MUST be returned and the Client told. If it is less than 2 hours before the booked time, the Specialist MUST get a late cancel strike (decided 2026-12-28).
- **FR-048**: A public landing page at handhop.app MUST explain Handhop in plain English to Clients and to Specialists (with a way to start joining as a Specialist), and MUST link to Terms and Privacy pages. Store links appear only when the apps are live (decided 2026-12-28).

### Key Entities

- **Client**: a person who books. Has saved addresses, booking history, and strikes.
- **Specialist**: a worker. Has an ID, a selfie, an approval state, a profile, an area, "starts at" prices, a status, and a wallet.
- **Admin**: a founder who approves, reviews reports, and sets rules.
- **Category**: a type of service. Starts with aircon, plumbing, electrical, house cleaning.
- **Booking**: one job request from a Client to a Specialist. Has a status, date, time, pin, and wait time.
- **Quote**: the Specialist's price for a booking. Has labor, travel charge, parts, who buys parts, and an approval.
- **Wallet entry**: one line in a Specialist's wallet history (top-up, fee, refund, fix).
- **Chat message**: text between a Client and Specialist on an accepted booking.
- **Report**: a complaint about a job, person or message, with photos, a reply, and an Admin result.
- **Review**: a rating and text on a Completed booking, with an optional reply.
- **Strike**: a mark for a late cancel or no-show, with a date.
- **Setting**: an Admin-controlled number such as the flat fee or the auto-complete time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A repeat Client with a saved address books in 4 taps or fewer. (guess, tested in the soft launch)
- **SC-002**: About 30 jobs are completed in the manual test before the build. (guess)
- **SC-003**: About 1 in 3 Clients book again. (guess)
- **SC-004**: Most Specialists pay the flat fee without complaint.
- **SC-005**: Fewer than 15 jobs in 4 weeks means we stop and change the plan before building more.
- **SC-006**: Every booking is in exactly one valid status at all times.
- **SC-007**: No Client sees a Specialist's exact address, or the reverse, before accept.
- **SC-008**: Admin settings (fee, timers, block numbers) change with no new app version.
- **SC-009**: Search results show in under 2 seconds on a normal mobile connection, and a photo upload is under 400 KB.

## Assumptions

- Launch is Davao City in 2 areas (decided 2026-12-28): Poblacion and Agdao, and Buhangin, Lanang and Sasa.
- Starting categories: aircon cleaning and repair, plumbing, electrical, house cleaning, plus petty jobs (queue or errand runner, event helper, house day).
- Recruiting: the founders recruit Specialists with a presentation. The 50-80 Specialist target is recruited after the 10-Specialist manual test.
- Clients pay cash. The app holds no Client money in Phase 1.
- Two Admins (the founders) run the platform from a website dashboard that shares the same database as the phone app.
- About 10 Specialists and 20 Clients move from the manual test into the app.
- App language (decided 2026-12-28): everything is in English, for Clients, Specialists and Admins.
- Colours, logo and fonts wait for the final name check. Name is Handhop, domain handhop.app.
- Legal checks (Terms, Privacy Policy, independent-worker status, BSP wallet rules, accountant, Data Privacy Act, electrician licence rules) finish before launch.
- A payment gateway (PayMongo) and an SMS provider are needed for wallet top-ups and login codes.
- Out of scope for Phase 1: online payments for jobs, late-cancel fee, Paused jobs, Emergency Reschedule, photos in chat, Specialists rating Clients, extra ID checks, promo codes, boosted listings.
