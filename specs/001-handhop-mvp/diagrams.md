# Handhop MVP: Diagrams

Source of truth: `spec.md` and `BRIEF.md`. These are Mermaid diagrams. GitHub shows them as pictures. In VS Code, install "Markdown Preview Mermaid Support" and press `Ctrl+Shift+V`.

Items marked "to confirm" are still open in the spec.

In the diagrams added on 2027-01-01 (sections 12 to 16), **grey dashed boxes are planned, not built yet**. Solid boxes are built and tested. Small dots are junctions, where several lines meet or loop back.

## 1. How a booking moves

Every booking is in exactly one status. Paused comes in Phase 2.

```mermaid
stateDiagram-v2
  direction TB
  state "On the Way" as OnTheWay
  state "In Progress" as InProgress
  [*] --> Pending: Client sends request
  Pending --> Accepted: Specialist accepts and fee is taken
  Pending --> Cancelled: Declined, expired, or Client cancels
  Accepted --> OnTheWay: Specialist leaves
  Accepted --> Cancelled: Client or Specialist cancels and fee is returned
  OnTheWay --> InProgress: Client approves the quote
  OnTheWay --> Cancelled: Quote declined
  InProgress --> Completed: Specialist taps Completed and Client confirms
  Completed --> Disputed: Client reports within 24 hours
  Completed --> [*]
  Disputed --> [*]
  Cancelled --> [*]
```

## 2. Client books a job

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Open the app"] --> B["Pick a category and distance"]
  B --> C["See Specialists: starts at price, rating, status"]
  C --> D["Pick date, time, map pin and how long to wait"]
  D --> E["Send request to one Specialist"]
  E --> F{"Specialist answers in time?"}
  F -- "No or declines" --> C
  F -- "Accepts" --> G["Exact address shown and chat opens"]
  G --> H["Specialist is on the way and sends a quote"]
  H --> I{"Client approves quote?"}
  I -- "No" --> X["Booking cancelled"]
  I -- "Yes" --> J["Work in progress"]
  J --> K["Specialist taps Completed with after photos"]
  K --> L["Client confirms job done and amount paid in cash"]
  L --> M["Client leaves a review"]
  M --> N{"Problem?"}
  N -- "Within 24 hours" --> O["Report with up to 3 photos"]
  N -- "Within 7 days" --> P["Ask for one free fix"]
  N -- "No" --> Z["Done"]
```

## 3. Specialist joins and starts working

Sign-up details (name, email, phone) come first. See section 13. The steps below start after the Specialist is signed in.

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Join form: ID number, ID photo, selfie, area"] --> B{"ID already used or banned?"}
  B -- "Yes" --> X["Sign-up blocked"]
  B -- "No" --> C["Waiting for approval"]
  C --> D{"Admin checks ID and selfie"}
  D -- "Rejected" --> Y["Told why. Can try again"]
  Y --> J1(( ))
  J1 --> A
  D -- "Approved" --> E["Verified mark shown"]
  E --> F["Top up the wallet (see section 15)"]
  F --> G["Set profile, area, starts at prices"]
  G --> H["Set status: Available, Busy or Offline"]
  H --> I["Receive requests"]
  classDef junction fill:#5b6370,stroke:#5b6370,color:#5b6370
  class J1 junction
```

## 4. Wallet and the flat fee

The balance never goes below zero. The fee amount is still open (to confirm). Top-ups work by hand at first and by PayMongo later (section 15).

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  T["Specialist tops up (section 15)"] --> JW(( ))
  JW --> W[("Wallet balance")]
  R["A Client picks the Specialist"] --> Q{"Wallet has at least one fee?"}
  W --> Q
  Q -- "No" --> N["Told they were picked. Job details hidden. Top up to see them"]
  N --> T
  Q -- "Yes" --> A["Specialist accepts"]
  A --> F["Flat fee taken from the wallet"]
  F --> JW
  F --> C{"Client cancels?"}
  C -- "Yes" --> RF["Fee returned to the wallet"]
  RF --> JW
  C -- "No" --> J["Job goes ahead"]
  classDef junction fill:#5b6370,stroke:#5b6370,color:#5b6370
  class JW junction
```

## 5. Strikes, blocks and bans

Client blocks: the first is 24 hours, repeats are 10 days, and a 3rd goes to Admin review.

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart LR
  subgraph Client
    C1["Late cancel or no-show"] --> C2["1 strike"]
    C2 --> C3{"3 strikes in 30 days?"}
    C3 -- "Yes" --> C4["Blocked from new requests: 24 hours first, then 10 days, 3rd block to Admin review"]
    C3 -- "No" --> C5["Can keep booking"]
  end
  subgraph Specialist
    S1["3 no-shows in a row, or 3 back jobs in a row, or 3 negative reviews in a row, or a serious case"] --> S2["10 day block"]
    S2 --> S3{"3rd block in 6 months?"}
    S3 -- "Yes" --> S4["Banned"]
    S3 -- "No" --> S5["Back to work after 10 days"]
    S6["A job with no problem and 3 stars or more"] --> S7["Count in a row resets"]
  end
```

## 6. A problem after the job

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Job Completed"] --> B["Client reports within 24 hours with up to 3 photos"]
  A --> C["Client asks for a free fix within 7 days"]
  B --> D["Booking becomes Disputed"]
  D --> E["Specialist replies within 48 hours with text and up to 3 photos"]
  E --> F["Admin sees all photos on one page"]
  C --> G["Specialist replies within 48 hours"]
  G --> H["One free return visit"]
  F --> I{"Admin decides"}
  I --> J["Close the case"]
  I --> K["Warn"]
  I --> L["Suspend"]
  I --> M["Ban by phone, email and ID number"]
```

## 7. What the system is made of

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TB
  subgraph Phone["Phone app: Expo and React Native"]
    P1["Client screens"]
    P2["Specialist screens"]
  end
  subgraph Web["Website: apps/web"]
    L1["Landing page"]
    A1["Admin dashboard: approvals, reports, wallet fixes, categories, settings"]
  end
  subgraph Supabase["Supabase"]
    D1[("Database with PostGIS")]
    D2["Photo storage"]
    D3["Login"]
    E1["Edge Functions: top-ups, alerts, uploads"]
    CR["Scheduled jobs"]
  end
  P1 --> D1
  P2 --> D1
  P2 --> D2
  A1 --> D1
  A1 --> D2
  P1 --> D3
  P2 --> D3
  P1 -. "map tiles" .-> M["MapLibre with MapTiler"]
  P2 -. "map tiles" .-> M
  P2 -- "wallet top-up" --> E1
  E1 -- "create payment" --> PM["PayMongo"]
  PM -- "payment webhook" --> E1
  E1 -- "adds wallet entry" --> D1
  D3 -- "login codes" --> SMS["SMS provider"]
  D1 -- "new request alert" --> E1
  E1 -- "SMS" --> SMS
  CR -- "expire, auto-complete, blocks" --> D1
```

## 8. When someone does not show up

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Booked time arrives"] --> B{"Who is missing?"}
  B -- "Specialist" --> C["Client pays nothing"]
  C --> D["Fee returned to the wallet"]
  D --> E["Booking Cancelled. Specialist gets a strike"]
  B -- "Client" --> F["Specialist taps I'm here and waits 15 minutes"]
  F --> G["Specialist reports the no-show"]
  G --> H["Booking Cancelled. Fee not returned. Client gets a strike"]
```

## 9. The data, in one picture

Full fields are in `data-model.md`. Money is stored in centavos. The wallet is a history, never an overwritten balance.

```mermaid
erDiagram
  PROFILE ||--o| SPECIALIST : "is a"
  PROFILE ||--o{ CLIENT_ADDRESS : saves
  CATEGORY ||--o{ SPECIALIST_CATEGORY : offers
  SPECIALIST ||--o{ SPECIALIST_CATEGORY : lists
  PROFILE ||--o{ BOOKING : "books as client"
  SPECIALIST ||--o{ BOOKING : takes
  BOOKING ||--|| BOOKING_ADDRESS : "exact address"
  BOOKING ||--o{ QUOTE : has
  BOOKING ||--o{ BOOKING_PHOTO : has
  BOOKING ||--o{ CHAT_MESSAGE : has
  BOOKING ||--o| REVIEW : gets
  BOOKING ||--o{ REPORT : "may have"
  REPORT ||--o{ REPORT_PHOTO : has
  SPECIALIST ||--o{ WALLET_ENTRY : "wallet history"
  BOOKING ||--o{ WALLET_ENTRY : "fee and refund"
  PROFILE ||--o{ STRIKE : gets
  PROFILE ||--o{ BLOCK : gets
```

## 10. Build order

Each step ends with something you can try. Green boxes are built and tested on the laptop (updated 2027-01-01).

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart LR
  A["Setup"] --> B["Foundation: tables, security, settings, login"]
  B --> C["Specialist joins and Admin approves"]
  C --> AD["Admin website"]
  C --> D["Wallet and top-up"]
  D --> E["Search nearby"]
  E --> F["Book, accept, quote, finish"]
  F --> G["Cancel, strikes, blocks"]
  F --> H["Chat"]
  F --> I["Reports and reviews"]
  G --> J["Polish and launch checks"]
  H --> J
  I --> J
  AD --> J
  classDef done fill:#d8f0e6,stroke:#1f6f5b,color:#14171a
  class A,B,C,AD done
```

## 11. Where the files live

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TB
  R["Handhop repo"] --> M["apps/mobile: phone app (iOS and Android)"]
  R --> W["apps/web: landing page and Admin dashboard"]
  R --> SB["supabase: tables, rules, Edge Functions, tests"]
  R --> SP["specs/001-handhop-mvp: brief, spec, plan, tasks, diagrams"]
  R --> D["docs: working notes"]
```

## 12. The whole journey, in one picture

Who does what, and where the three kinds of people meet. Grey dashed boxes are planned.

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart LR
  subgraph CL["Client (phone app)"]
    C1["Sign up"] --> C2["Search nearby"] --> C3["Pick a Specialist, send request"]
    C3 --> C4["Approve the quote"] --> C5["Confirm the job is done"] --> C6["Review, or report a problem"]
  end
  subgraph SP["Specialist (phone app)"]
    S1["Sign up and join with ID"] --> S2["Wait for approval"] --> S3["Top up the wallet"]
    S3 --> S4["Accept a request, flat fee taken"] --> S5["Send quote, do the job, tap Completed"]
  end
  subgraph AD["Admin (website)"]
    A1["Approve or reject Specialists"]
    A2["Confirm top-ups"]:::planned
    A3["Handle reports, ban"]
    A4["Settings, categories, areas"]
  end
  S1 --> A1 --> S2
  S3 -.-> A2 -.-> S3
  C3 --> S4
  S5 --> C5
  C6 --> A3
  A4 -.-> S4
  classDef planned fill:#f4f5f7,stroke:#8a909a,stroke-dasharray:4 3,color:#5b6370
```

## 13. Sign up and log in

Today the app uses a text code to the phone. Email and password sign-up is planned (grey).

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Open the app: green splash"] --> B{"Signed in already?"}
  B -- "Yes" --> JH(( ))
  B -- "No" --> L["Log in screen"]
  L --> L1["Phone number, then text code"] --> JH
  L --> L2["Email and password"]:::planned --> JH
  JH --> H["Home for their role"]
  L -- "New to Handhop" --> U["Sign up screen"]
  U --> U1["Choose: Book a Specialist or Work as a Specialist"]
  U1 --> U2["First name, last name, email, phone"]
  U2 --> U3["Choose a password"]:::planned
  U3 --> E{"Phone or email banned?"}
  E -- "Yes" --> X["We cannot sign you up"]
  E -- "No" --> JC(( ))
  JC --> C["Text code to the phone"]
  C --> K{"Code right?"}
  K -- "No" --> JC
  K -- "Yes" --> JH
  H --> R{"Role"}
  R -- "Client" --> CH["Find a Specialist"]
  R -- "Specialist" --> SH["Welcome page, then the join form (section 3)"]
  H --> ED["Account: edit name and email once every 30 days"]
  classDef planned fill:#f4f5f7,stroke:#8a909a,stroke-dasharray:4 3,color:#5b6370
  classDef junction fill:#5b6370,stroke:#5b6370,color:#5b6370
  class JC,JH junction
```

## 14. Admin website: sign in and daily work

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Open /admin"] --> B["Email and password"]
  B --> C{"Code app set up?"}
  C -- "No" --> D["Scan the QR picture with the code app"] --> E
  C -- "Yes" --> E["Type the 6-digit code"]
  E --> F{"Active Admin?"}
  F -- "No" --> X["Sent back to sign-in"]
  F -- "Yes" --> G["Admin pages"]
  G --> G1["Approvals: see ID and selfie, Approve or Reject with a reason"]
  G --> G2["People: search by name, email or phone, Ban"]
  G --> G3["Bookings: read only, filter by status"]
  G --> G4["Categories and areas: add, hide, open, close"]
  G --> G5["Settings: fee, timers, blocks, edit cooldown"]
  G --> G6["Progress: what is built and tested"]
  G1 --> JL(( ))
  G2 --> JL
  G4 --> JL
  G5 --> JL
  JL --> LOG[("Every change goes in the log")]
  classDef junction fill:#5b6370,stroke:#5b6370,color:#5b6370
  class JL junction
```

## 15. Wallet top-up: by hand first, PayMongo later

A top-up is a request that ends as Confirmed. Who confirms changes, not the steps. Grey dashed is planned.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Requested: Specialist taps Top up
  Requested --> Paid: Specialist pays by GCash, Maya or bank and sends the reference number
  Requested --> Cancelled: Specialist cancels or it expires
  Paid --> Confirmed: Admin checks the payment
  Paid --> Rejected: Admin cannot find the payment
  Requested --> Confirmed: PayMongo says paid (later)
  Confirmed --> [*]: Wallet is credited once
  Rejected --> [*]
  Cancelled --> [*]
```

## 16. From test mode to real money

The order is: test first, register before the first real peso. PayMongo's Individual account closes on January 29, 2027 unless the business type is upgraded.

```mermaid
%%{init: {"flowchart": {"curve": "linear"}}}%%
flowchart TD
  A["Now: build and test in test mode. No real money"] --> B{"Business registered?"}
  B -- "No" --> M["Pilot with manual top-up only, small and short"]
  B -- "Yes" --> JP(( ))
  M --> Q{"Demand looks real?"}
  Q -- "No" --> Z["Stop. Nothing to close"]
  Q -- "Yes" --> R
  R["Register: DTI name, barangay clearance, Mayor's permit, BIR"] --> JP
  JP --> P["Upgrade PayMongo business type"]
  P --> K["Get live keys, add them as secrets"]
  K --> L["Turn on PayMongo top-ups. Keep manual as backup"]
  classDef junction fill:#5b6370,stroke:#5b6370,color:#5b6370
  class JP junction
```

