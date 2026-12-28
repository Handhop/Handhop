# Data Model: Handhop MVP (Phase 1)

Database: Postgres on Supabase with PostGIS. Money is stored as whole centavos (integer). Times are `timestamptz`. Every table has row-level security on. Ids are `uuid`.

## Entity map

```mermaid
erDiagram
  PROFILE ||--o| SPECIALIST : "is a"
  PROFILE ||--o{ CLIENT_ADDRESS : saves
  CATEGORY ||--o{ SPECIALIST_CATEGORY : offers
  SPECIALIST ||--o{ SPECIALIST_CATEGORY : lists
  PROFILE ||--o{ BOOKING : "books as client"
  SPECIALIST ||--o{ BOOKING : "takes"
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

## Tables

### `profiles`
One row per person who signs in (Client, Specialist or Admin).

| Column | Type | Notes |
|---|---|---|
| id | uuid | Same as the Supabase auth user id |
| role | enum `client`, `specialist`, `admin` | Set at sign-up. Only an Admin can make an Admin |
| full_name | text | |
| phone | text | Unique. E.164 format |
| email | text | Optional for Clients, required for Admins |
| account_state | enum `active`, `suspended`, `banned` | Admin controlled |
| blocked_until | timestamptz | Null when not blocked. Set by block rules |
| created_at | timestamptz | |

### `client_addresses`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| client_id | uuid | to `profiles` |
| label | text | "Home", "Condo" |
| line_text | text | Street, building, notes |
| area_label | text | One of the launch areas |
| location | geography(Point) | The map pin |
| is_default | bool | |

Rule: `location` must be inside a launch area (see `launch_areas`). Outside is refused with a plain message.

### `launch_areas`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| name | text | "Poblacion and Agdao", "Buhangin, Lanang and Sasa" |
| boundary | geography(Polygon) | |
| is_open | bool | Admin can open or close an area |

### `specialists`
| Column | Type | Notes |
|---|---|---|
| profile_id | uuid | Primary key, to `profiles` |
| id_number_hash | text | Unique. Keyed hash (HMAC-SHA256 with a secret stored on the server, never in the app) of the normalised ID number. One account per ID. A plain hash is not allowed because ID numbers are easy to guess |
| id_photo_path | text | Private storage path |
| selfie_path | text | Private storage path |
| approval_state | enum `waiting`, `approved`, `rejected` | |
| rejected_reason | text | Plain words shown to the Specialist |
| approved_by, approved_at | uuid, timestamptz | |
| availability | enum `available`, `busy`, `offline` | No times |
| service_area_label | text | Shown to Clients and Specialists-before-accept |
| location | geography(Point) | Base location for distance search. GiST index |
| bio | text | Short |
| rating_avg, rating_count | numeric, int | Kept up to date by a trigger |
| block_count_6m | int | Number of 10-day blocks in the last 6 months (for the ban rule) |

### `categories`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| name | text | "Plumbing" |
| pricing_style | enum `quote`, `day_rate` | Petty jobs use `day_rate` |
| is_active | bool | Admin adds and removes |
| sort_order | int | |

Seed: aircon cleaning and repair, plumbing, electrical, house cleaning (quote). Petty jobs: queue or errand runner, event helper, house day (day_rate).

### `specialist_categories`
| Column | Type | Notes |
|---|---|---|
| specialist_id | uuid | |
| category_id | uuid | |
| starts_at_centavos | int | "Starts at" price. For day-rate categories this is the day rate |

Primary key is (specialist_id, category_id).

### `bookings`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| client_id | uuid | |
| specialist_id | uuid | |
| category_id | uuid | |
| status | enum | See state rules below |
| scheduled_at | timestamptz | Date and time the Client wants |
| wait_minutes | int | 5, 10 or 60. Request expires after this |
| expires_at | timestamptz | `created_at + wait_minutes` |
| area_label | text | What the Specialist sees before accept |
| approx_location | geography(Point) | Pin rounded to about 500 m |
| fee_centavos | int | The flat fee at the moment of accept (so later changes do not alter old jobs) |
| approved_quote_id | uuid | Null until the Client approves |
| arrived_at | timestamptz | When the Specialist tapped "I'm here" |
| completed_at | timestamptz | When the Specialist tapped Completed |
| client_confirmed_at | timestamptz | |
| client_paid_centavos | int | Amount the Client says they paid |
| price_matches | bool | Answer to the price check. Null until answered |
| auto_completed | bool | True when the 24 hour rule closed it |
| cancel_kind | enum `free`, `late`, `specialist_cancel`, `specialist_no_show`, `client_no_show`, `declined`, `expired` | Null unless Cancelled |
| created_at, updated_at | timestamptz | |

Status values: `pending`, `accepted`, `on_the_way`, `in_progress`, `completed`, `cancelled`, `disputed`. (`paused` is Phase 2 and is not in the list.)

### `booking_addresses`
| Column | Type | Notes |
|---|---|---|
| booking_id | uuid | Primary key, to `bookings` |
| line_text | text | Exact address |
| location | geography(Point) | Exact pin |

Row-level security: the Client and Admins always. The Specialist only when the booking status is `accepted`, `on_the_way`, `in_progress`, `completed` or `disputed`, and only if they are the booking's Specialist.

### `quotes`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| booking_id | uuid | |
| labor_centavos | int | |
| travel_centavos | int | Optional, default 0 |
| parts_centavos | int | Optional, default 0 |
| parts_bought_by | enum `specialist`, `client`, `none` | |
| total_centavos | int | Generated: labor + travel + parts |
| state | enum `sent`, `approved`, `declined`, `replaced` | |
| created_at | timestamptz | |

Only one quote per booking can be `approved`. A new quote marks the old one `replaced`. For day-rate categories the quote is the agreed day rate.

### `booking_photos`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| booking_id | uuid | |
| kind | enum `before`, `after` | |
| storage_path | text | Private bucket |
| uploaded_by | uuid | |

### `wallet_entries` (append only)
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| specialist_id | uuid | |
| kind | enum `top_up`, `fee`, `refund`, `fix` | |
| amount_centavos | int | Positive adds, negative takes |
| booking_id | uuid | For `fee` and `refund` |
| payment_ref | text | PayMongo payment id for `top_up`. Unique |
| note | text | Required for `fix` |
| created_by | uuid | Admin for `fix`. Null for system |
| created_at | timestamptz | |

Rules: no updates or deletes (a trigger refuses them). Balance = sum of `amount_centavos`. A check keeps the sum from going below zero. A unique index on (`booking_id`, `kind`) for `fee` and `refund` makes charges and refunds happen once. View `wallet_balances` gives the sum per Specialist.

### `chat_messages`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| booking_id | uuid | |
| sender_id | uuid | |
| body | text | Text only. A check refuses phone numbers |
| created_at | timestamptz | |

Allowed only when the booking status is `accepted` or later and not `cancelled`.

### `reports`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| kind | enum `job_problem`, `person`, `message`, `client_no_show` | |
| booking_id | uuid | |
| reporter_id | uuid | |
| about_id | uuid | The person reported |
| message_id | uuid | Set when kind is `message` |
| text | text | |
| wants_free_fix | bool | |
| reply_text | text | Specialist's reply |
| reply_due_at | timestamptz | 48 hours after the report |
| reply_at | timestamptz | |
| state | enum `open`, `closed` | |
| admin_action | enum `none`, `warned`, `suspended`, `banned` | |
| free_fix_used | bool | One return visit |

### `report_photos`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| report_id | uuid | |
| side | enum `client`, `specialist` | |
| storage_path | text | Up to 3 per side (a check) |

### `reviews`
| Column | Type | Notes |
|---|---|---|
| booking_id | uuid | Primary key. One review per booking |
| rating | int | 1 to 5 |
| text | text | |
| reply_text | text | Specialist reply |
| is_removed | bool | Admin can remove abusive ones |

Allowed only when the booking is `completed`.

### `strikes`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| subject_id | uuid | Client or Specialist |
| kind | enum `late_cancel`, `client_no_show`, `specialist_no_show`, `back_job`, `negative_review` | |
| booking_id | uuid | |
| created_at | timestamptz | |

"In a row" for Specialists is read from the last jobs, with a good job (3 stars or more, no problem) resetting the count. Client strikes count in a 30 day window.

### `blocks`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| subject_id | uuid | |
| starts_at, ends_at | timestamptz | |
| reason | text | Plain words |
| sequence_no | int | 1st, 2nd, 3rd block |
| needs_admin_review | bool | True for a Client's 3rd block, or a Specialist's 3rd within 6 months (then banned) |

### `bans`
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| phone_hash, email_hash, id_hash | text | Same keyed hash (HMAC-SHA256) as `specialists.id_number_hash`. Any one match blocks sign-up |
| reason | text | |
| created_by | uuid | |

### `settings`
Admin-editable numbers. One row per key.

| Key | Seed value | Meaning |
|---|---|---|
| `flat_fee_centavos` | 3000 (placeholder, set from the test) | Fee per accepted job |
| `auto_complete_hours` | 24 | |
| `client_block_first_hours` | 24 | |
| `client_block_repeat_days` | 10 | |
| `client_strikes_to_block` | 3 | In `client_strike_window_days` |
| `client_strike_window_days` | 30 | |
| `specialist_in_a_row` | 3 | No-shows, back jobs, negative reviews |
| `specialist_block_days` | 10 | |
| `specialist_blocks_to_ban` | 3 | Within `specialist_ban_window_months` |
| `specialist_ban_window_months` | 6 | |
| `client_no_show_wait_minutes` | 15 | Specialist waits this long after "I'm here" before reporting |
| `late_grace_minutes` | 15 | A Specialist is late if no "I'm here" this long after the booked time |
| `specialist_no_show_wait_minutes` | 30 | A Client can report a Specialist no-show this long after the booked time |
| `free_cancel_hours` | 2 | Also the cut-off for a Specialist's late cancel strike |
| `sms_alerts_on` | true | |

Only Admins can write. The app reads a safe subset.

### Supporting tables
- `push_tokens` (profile_id, token, platform).
- `topup_attempts` (id, specialist_id, amount_centavos, provider_ref, state `created`, `paid`, `failed`). The webhook marks `paid` and adds the wallet entry in one transaction.
- `audit_log` (id, actor_id, action, target, details json, created_at). Written by every Admin action and every money change.

## Status changes (the only allowed moves)

```mermaid
stateDiagram-v2
  direction TB
  state "On the Way" as on_the_way
  state "In Progress" as in_progress
  [*] --> pending
  pending --> accepted: accept_booking
  pending --> cancelled: decline, expire, cancel
  accepted --> on_the_way: mark_on_the_way
  accepted --> cancelled: Client or Specialist cancels, or no-show
  on_the_way --> in_progress: approve_quote
  on_the_way --> cancelled: decline_quote or no-show
  in_progress --> completed: mark_completed then confirm_done
  completed --> disputed: report_problem
```

Each arrow is one database function. Any other move is refused.

## Views

- `wallet_balances`: sum of `wallet_entries.amount_centavos` per Specialist.
- `flagged_specialists`: Specialists with 3 or more bookings where `price_matches` is false in the last 30 days (FR-017). The Admin flags page reads it.

## Indexes (needed for speed)

- `bookings` unique partial index on (`client_id`) where `status` is `pending`: a Client can have only one open request at a time (FR-010).
- `specialists` GiST on `location`. B-tree on (`approval_state`, `availability`).
- `bookings` on (`client_id`, `created_at` desc), (`specialist_id`, `status`), and (`status`, `expires_at`) for the scheduled jobs.
- `wallet_entries` on (`specialist_id`, `created_at`). Unique partial indexes noted above.
- `chat_messages` on (`booking_id`, `created_at`).
- `strikes` on (`subject_id`, `created_at`).
- `reports` on (`state`, `reply_due_at`).

## Row-level access (summary)

| Table | Client | Specialist | Admin |
|---|---|---|---|
| profiles | Own row | Own row, plus name and rating of people on shared bookings | All |
| specialists | Public fields of approved Specialists | Own row | All, incl. ID photos |
| bookings | Own | Own | All |
| booking_addresses | Own | Own, only after accept | All |
| quotes | On own bookings | On own bookings | All |
| wallet_entries | None | Own, read only | All, can add `fix` |
| chat_messages | On own accepted bookings | Same | Only via a report |
| reports | Own | About them, and replies | All |
| settings | Safe subset, read | Safe subset, read | Read and write |

No table allows the app to write directly except `client_addresses`, `specialist_categories`, availability and profile text. Everything else changes only through the functions in `contracts/database-functions.md`.
