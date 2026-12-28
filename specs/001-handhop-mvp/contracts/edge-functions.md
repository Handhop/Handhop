# Contract: Edge Functions (server code)

Small server functions on Supabase. They hold the secrets (PayMongo, SMS) so the phone never sees them. Secrets come from Supabase environment settings, never from the repository.

## `create-topup`

Called by a Specialist's app to start a wallet top-up.

| | |
|---|---|
| Method | POST, needs a signed-in Specialist |
| Input | `{ "amount_centavos": 10000 }` (allowed range set in code: for example from 5000 to 100000) |
| Does | Creates a `topup_attempts` row (`created`). Asks PayMongo for a payment page for GCash, Maya or card. Returns the link |
| Output | `{ "checkout_url": "https://...", "attempt_id": "uuid" }` |
| Errors | `not_allowed`, `amount_out_of_range`, `payment_unavailable` |
| Spec | FR-023 |

The app opens `checkout_url` in the in-app browser. The screen then says "Waiting for payment" and refreshes the wallet when the webhook lands (Realtime).

## `paymongo-webhook`

Called by PayMongo, not by the app.

| | |
|---|---|
| Method | POST, public address, protected by PayMongo's signature |
| Checks | Signature header matches the webhook secret. Event type is a paid payment. Attempt exists and amount matches |
| Does | In one transaction: marks the attempt `paid` and adds a `top_up` wallet entry with the PayMongo payment id as `payment_ref` (unique, so a repeated webhook adds nothing) |
| Output | Always `200` after a valid, handled event. `400` for a bad signature |
| Spec | FR-023, FR-026 |

## `notify-new-request`

Called by a database trigger when a booking is created.

| | |
|---|---|
| Input | `{ "booking_id": "uuid" }` (service call only) |
| Does | Sends an Expo push to the Specialist. If `sms_alerts_on` is true, also sends one SMS: "New request, open Handhop" |
| Notes | The message shows the area and category only, never the exact address or the Client's phone number. The Specialist with a wallet below one fee still gets the alert, with the line "Top up to see the job" |
| Spec | FR-046, FR-025 |

**How it is triggered:** a database trigger on `bookings` insert calls this function through `pg_net` (an HTTP call from the database). The same trigger style calls `notify-event` for status changes. The trigger holds only the function address and a service secret kept in Supabase Vault.

## `notify-event`

Called by triggers for other events: Accepted, On the Way, quote sent, Completed, Cancelled, report reply due, block started. Push only (no SMS).

## `send-sms`

One small function that wraps the chosen SMS provider. Everything else calls this one. To change provider, change this file only. In local development it logs to the console and sends nothing.

## `signed-upload`

One function for all three buckets below (`ids`, `booking-photos`, `report-photos`). It decides by the `bucket` value who may upload.

| | |
|---|---|
| Method | POST, needs a signed-in user |
| Input | `{ "bucket": "ids" or "booking-photos" or "report-photos", "booking_id": "uuid?" }` |
| Does | Checks the user may upload there (for example only the booking's Specialist can add before and after photos, up to 3 report photos per side). Returns a short-lived upload link and the storage path |
| Spec | FR-002, FR-019, FR-029, FR-030 |

## Storage buckets (all private)

| Bucket | Who writes | Who reads |
|---|---|---|
| `ids` | The Specialist (own folder) | Owner and Admins, by signed link |
| `booking-photos` | The booking's Specialist | The booking's Client and Specialist, and Admins |
| `report-photos` | The reporter and the replying Specialist | The booking's two people and Admins |

## Admin website server routes

The Admin website calls the database functions in `database-functions.md` with the signed-in Admin's session. The service key is used only in server code for signed photo links. It is never sent to the browser.
