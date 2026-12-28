# Contract: database functions

The phone app and the Admin website call these with `supabase.rpc("name", args)`. Each one checks who is calling, checks the rule, and changes data in one transaction. If a rule fails it raises an error with a short code and a plain sentence the app can show as is.

**Callers:** C = Client, S = Specialist, A = Admin, SYS = scheduled job.

## Error format

Every error returns `{ code, message }`. `message` is plain English meant for the screen.

| Code | Message (draft) |
|---|---|
| `not_allowed` | You can't do that. |
| `blocked` | You can't book right now. You can book again on {date}. |
| `wallet_low` | Top up your wallet to see this job. |
| `outside_area` | Handhop isn't in this area yet. |
| `bad_status` | This booking has already moved on. Refresh and try again. |
| `phone_in_chat` | Phone numbers can't be shared in chat. |
| `too_many_photos` | You can add up to 3 photos. |
| `window_closed` | The time to do this has passed. |
| `open_request_exists` | You already have a request waiting. Wait for an answer or cancel it first. |

## Accounts and approval

| Function | Who | Input | Does | Spec |
|---|---|---|---|---|
| `register_specialist` | S | id_number, id_photo_path, selfie_path, area | Creates the Specialist as `waiting`. Computes the keyed hash (HMAC-SHA256, secret kept on the server) of the ID number and refuses if it already exists or matches a ban | FR-002, FR-003, FR-004 |
| `approve_specialist` | A | specialist_id | Sets `approved`, shows Verified | FR-002, FR-041 |
| `reject_specialist` | A | specialist_id, reason | Sets `rejected` with a plain reason | FR-002 |
| `set_availability` | S | `available`, `busy` or `offline` | Updates status | FR-008 |
| `save_address` | C | label, line_text, pin | Refuses a pin outside open launch areas | FR-001, edge case |

## Search

| Function | Who | Input | Returns |
|---|---|---|---|
| `search_specialists` | C | category_id, center pin, radius_km (1, 3, 5, 10), min_rating (optional) | List: name, photo, starts_at price, rating, availability, distance_km, Verified. Only `approved` and not blocked. Nearest first. Page size 20 | 
| `list_categories` | C, S | none | Active categories |

Specs: FR-006, FR-007, FR-008.

## Booking

| Function | Who | Input | Does |
|---|---|---|---|
| `create_booking` | C | specialist_id, category_id, scheduled_at, wait_minutes (5, 10, 60), address_id | Refuses if the Client is blocked, if the Client already has a Pending request (`open_request_exists`), or if the Specialist is blocked, offline or not approved. Creates `pending` with exact address in `booking_addresses` and a rounded pin on the booking. Sends alerts (push and SMS) |
| `accept_booking` | S | booking_id | Locks the Specialist's wallet, checks balance is at least one fee, writes a `fee` entry, sets `accepted`, stores `fee_centavos`. All or nothing. Refuses if expired |
| `decline_booking` | S | booking_id | `pending` to `cancelled` (`declined`). No fee |
| `cancel_booking` | C | booking_id | Applies the cancel rules (free before accept, more than `free_cancel_hours` ahead, or Specialist late, meaning no `arrived_at` within `late_grace_minutes` after the booked time). Late cancels add a strike. Writes a `refund` entry if a fee was taken |
| `specialist_cancel_booking` | S | booking_id | Only while `accepted` (before On the Way). Cancels with `specialist_cancel`, refunds the fee, tells the Client. Less than `free_cancel_hours` before the booked time adds a `late_cancel` strike |
| `mark_on_the_way` | S | booking_id | `accepted` to `on_the_way` |
| `mark_arrived` | S | booking_id | Sets `arrived_at` (the "I'm here" button) |
| `report_client_no_show` | S | booking_id | Only 15 minutes after `arrived_at`. Cancels with `client_no_show`, fee kept, Client strike |
| `report_specialist_no_show` | C | booking_id | Only after the booked time plus `specialist_no_show_wait_minutes` (setting, 30). Cancels with `specialist_no_show`, refunds the fee, Specialist strike |
| `mark_completed` | S | booking_id, after_photo_paths | `in_progress` to `completed` (Completed button). Starts the 24 hour timer |
| `confirm_done` | C | booking_id, paid_centavos, price_matches | Records the answer. Three "No" in 30 days flags the Specialist |
| `get_booking` | C, S | booking_id | Booking, quote, photos. Address included only when allowed |

Specs: FR-009 to FR-013, FR-019 to FR-021, FR-024, FR-044.

## Quotes

| Function | Who | Input | Does |
|---|---|---|---|
| `send_quote` | S | booking_id, labor, travel, parts, parts_bought_by | Allowed at `on_the_way` or `in_progress` (a new quote replaces the old one). Day-rate categories use the day rate |
| `approve_quote` | C | quote_id | Marks `approved`. If the booking was `on_the_way`, moves to `in_progress` |
| `decline_quote` | C | quote_id | Booking `cancelled` (`declined`). Refunds the fee |

Specs: FR-014 to FR-016, FR-042. The app cannot stop a Specialist charging more cash than the approved quote. It records the Client's answer in `confirm_done` and flags the Specialist through the `flagged_specialists` view (3 "No" answers in 30 days).

## Wallet

| Function | Who | Input | Does |
|---|---|---|---|
| `get_wallet` | S | none | Balance, `can_accept` (at least one fee), last 50 entries |
| `admin_fix_wallet` | A | specialist_id, amount, note | Adds a `fix` entry. Note required. Written to `audit_log` |

Top-ups are not a function. They happen only through the webhook in `edge-functions.md`.

Specs: FR-022 to FR-027.

## Chat

| Function | Who | Input | Does |
|---|---|---|---|
| `send_message` | C, S | booking_id, body | Only on `accepted` or later, not `cancelled`. Refuses phone numbers |
| `report_message` | C, S | message_id, text | Creates a `message` report |

Reading messages uses the normal table query with row-level security, plus Realtime for new messages. Spec: FR-028.

## After the job

| Function | Who | Input | Does |
|---|---|---|---|
| `report_problem` | C | booking_id, text, photo_paths (max 3), wants_free_fix | Within 24 hours of completion. Booking becomes `disputed`. Sets `reply_due_at` (48 hours) |
| `reply_to_report` | S | report_id, text, photo_paths (max 3) | Within the reply window |
| `request_free_fix` | C | booking_id | Within 7 days. One return visit only |
| `submit_review` | C | booking_id, rating, text | Only when `completed`. One per booking. A rating of 1 or 2 adds a `negative_review` strike |
| `reply_to_review` | S | booking_id, text | |
| `remove_review` | A | booking_id | Marks removed. Audit logged |
| `report_person` | C, S | about_id, booking_id, text | Creates a `person` report. A Client reports a Specialist, or a Specialist reports a Client |

Specs: FR-029 to FR-033.

## Admin

| Function | Who | Input | Does |
|---|---|---|---|
| `admin_decide_report` | A | report_id, action (`close`, `warn`, `suspend`, `ban`), note | Applies the action. A ban writes hashed phone, email and ID number to `bans` |
| `admin_set_setting` | A | key, value | Changes a setting. Validates range. Audit logged |
| `admin_upsert_category` | A | name, pricing_style, is_active | Adds or edits a category |
| `admin_set_area_open` | A | area_id, is_open | |
| `admin_list_pending_specialists` | A | page | Waiting Specialists with short-lived signed links to ID and selfie |
| `admin_get_report` | A | report_id | Report, reply, and all photos together (Client, Specialist reply, before and after) |

Specs: FR-004, FR-027, FR-031, FR-034, FR-034a.

## Scheduled jobs (`pg_cron`, SYS)

| Job | Every | Does |
|---|---|---|
| `expire_requests` | 1 min | `pending` past `expires_at` becomes `cancelled` (`expired`). No fee |
| `auto_complete` | 5 min | `completed` with no Client confirmation after `auto_complete_hours` gets `auto_completed = true` |
| `apply_blocks` | 5 min | Looks at new strikes. Creates blocks. Bans a Specialist on the 3rd block in 6 months. Flags a Client's 3rd block for Admin review |
| `end_blocks` | 5 min | Clears `blocked_until` when a block ends |
| `flag_overdue_replies` | 1 hour | Marks reports whose Specialist reply is overdue |

Specs: FR-013, FR-018, FR-021, FR-030, FR-043.
