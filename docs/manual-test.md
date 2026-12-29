# Stage 1 manual test

Before we build the booking features, we prove people will really book and pay through Handhop. We run the first jobs by hand: a Messenger group, a form and a sheet. This test also decides the **flat fee** (FR-024).

## The sheet

One row per job.

| Date | Service | Price | Booked again | Fee paid |
|---|---|---|---|---|
| | | | Yes / No | Yes / No |

## When does a job count?

A job counts **only** when both of these happen (FR-045):

1. The Specialist posts **"done"**.
2. The Client replies **"confirmed"** and says the **amount paid**.

If one of them is missing, it does not count, even if the work was done.

## What we are looking for

- Do Clients book the same Specialist again?
- Do Specialists pay the fee without being chased?
- What fee do Specialists accept without leaving?

Write the answers at the end of the test. The flat fee is then set in the Admin dashboard (module 03). Until then the app uses a placeholder of ₱30.
