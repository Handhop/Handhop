# Handhop

Handhop is a Davao City app where Clients book home-service Specialists. Clients pay cash. We earn a flat fee per job, taken from the Specialist's wallet.

## What is in this folder

```text
apps/
  mobile/     Phone app for Clients and Specialists (Expo, iOS and Android)
  web/        Landing page and Admin dashboard (Next.js)
supabase/     Database, rules and server functions shared by both apps
specs/        Brief, spec, plan, tasks and diagrams (specs/001-handhop-mvp)
docs/         Working notes, and docs/modules (what is built and tested)
BRIEF.md      The business brief
```

Each app has its own `package.json` and its own install. Run commands from inside the app folder.

## See progress

Open `docs/modules/progress.html` in a browser. After ticking tasks, run `node scripts/progress.mjs` to refresh it.

## Where to start

1. Read `BRIEF.md`, then `specs/001-handhop-mvp/spec.md`.
2. The build plan is `specs/001-handhop-mvp/plan.md` and the steps are in `tasks.md`.
3. How to run everything is in `specs/001-handhop-mvp/quickstart.md`.
4. The project rules are in `.specify/memory/constitution.md`.

## Rules in one line each

- Simple code, and a test for every piece.
- Keys never go on GitHub (real values live in `.env` files that git ignores).
- Plain words on every screen.
