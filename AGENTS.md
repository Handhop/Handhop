# Handhop: agent rules

This is a monorepo. Read these first:

1. `.specify/memory/constitution.md`: the project rules. They win over any habit.
2. `BRIEF.md`: what we are building.
3. `specs/001-handhop-mvp/`: `spec.md`, `plan.md`, `tasks.md`, `data-model.md`, `contracts/`, `quickstart.md`, `diagrams.md`.

## Folders

- `apps/mobile/`: Expo and React Native phone app. Its own rules, including how to install packages and check docs, are in `apps/mobile/AGENTS.md`. Run Expo commands from this folder.
- `apps/web/`: Next.js website. The landing page is the public site. The Admin dashboard is under `/admin`, behind login.
- `supabase/`: migrations, Edge Functions and database tests shared by both apps.
- `specs/`, `docs/`: written plans and notes. `docs/modules/` shows what is built and tested. After finishing tasks, tick them in `tasks.md` and run `node scripts/progress.mjs`.

## Working rules

- Specs come before code. Mark anything unclear as `[NEEDS CLARIFICATION]` and do not guess.
- Tests come first. Money rules get the most tests.
- Never put secrets in the repo. Use `.env` files (ignored by git) and GitHub Actions secrets.
- All screen text is plain English. Buttons name the action ("Send request", never "Submit").
- Commit and push only when the user asks.
