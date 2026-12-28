# Handhop Constitution

Handhop is a Davao City app where Clients book home-service Specialists. These rules apply to every spec, plan, task and line of code.

## Core Principles

### I. Simple Code
Write the smallest code that does the job. No extra layers, no "just in case" features, no clever tricks. If a new teammate cannot read it in one pass, simplify it. Build only what the current phase in `BRIEF.md` asks for. Phase 2, 3 and 4 items are not built in Phase 1.

### II. Test Every Piece (NON-NEGOTIABLE)
Every piece of logic has a test: booking statuses, cancel rules, strikes, the 24-hour block, wallet fee and refund, quote limits, and distance search. Write the test, see it fail, then write the code. A task is not done until its tests pass. Anything that touches money gets the most tests.

### III. Keys Never On GitHub
No secrets in code, commits, docs, screenshots or chat logs. This covers Supabase service keys, PayMongo keys, MapTiler keys and SMS keys. Keys live in environment files that are ignored by git. Only public, safe values may ship inside the app. Use PayMongo test keys until launch. If a key leaks, replace it at once.

### IV. Plain Words On Screen
All text a user sees is short, everyday English. No jargon. Buttons name the action ("Send request", "Approve quote", "Confirm paid"), never "Submit" or "OK". Every screen says what happens next and who is waiting for whom. Use the words Client, Specialist, Admin, Wallet, Quote and Flat fee exactly as defined in `BRIEF.md`. No emojis.

### V. Less Is More
One job per screen and one main button per screen. Add a field, label or number only if the user will do something different because of it. Fewest taps from open to booked. Show things when they matter: the exact address only after accept, chat only after accept.

### VI. Private By Default
Treat IDs, selfies, addresses and phone numbers as private data (Data Privacy Act). Store the minimum, show it only to people who need it, and block phone numbers in chat. Row-level access rules in the database are required on every table.

### VII. Works On A Weak Connection
Screens load fast and stay light. Show saved data first, then refresh. Photos are shrunk before upload. Every action that can fail shows a plain message and a way to try again.

## Extra Rules

- **Stack:** Expo and React Native with TypeScript, Expo Router, Supabase (Postgres with PostGIS), MapLibre with MapTiler tiles, PayMongo for wallet top-ups. Admin tools are a protected website dashboard on the same database, not part of the phone app.
- **Money:** Phase 1 never holds or moves Client money (cash only). The Specialist wallet pays fees only, with no withdrawals. Wallet changes are written as a history of entries, never by overwriting a balance.
- **Settings in the database:** the flat fee, timers (auto-complete, late grace, no-show waits) and block numbers are settings an Admin can change without a new app version. They are not written into the code. The minimum balance is always one flat fee, so it is not a separate setting.
- **Cost:** pick free or near-free tools first. Avoid paid services that charge per map view.
- **Admin work:** runs by itself unless someone uses Report or a new Specialist needs approval.

## How We Work

- Order: constitution, specify, clarify, plan, tasks, implement. Specs come before code.
- Anything unclear is marked `[NEEDS CLARIFICATION]` in the spec. Do not guess.
- Small steps. One feature at a time, each one testable on its own.
- `BRIEF.md` is the source for what we build. If the spec and the brief disagree, ask.

## Governance

This constitution wins over any other habit or document. Changing a rule needs a written reason and a new version number. Every plan and review checks these rules first. Extra complexity must be justified in writing.

**Version**: 1.0.1 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-28 (settings wording: minimum balance equals one flat fee, accept time is chosen per booking)
