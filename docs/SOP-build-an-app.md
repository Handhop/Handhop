# SOP: How we build an app from scratch to finish

How we built Handhop, written so you can repeat it for the next app. Short steps. Replace "Handhop" with your app's name.

**The big idea:** plan in words first, then build one small module at a time. Each module is built, tested, then ticked off.

```
 IDEA ──> PLAN ──> SET UP ──> BUILD (one module at a time) ──> CHECK ──> LAUNCH
 words    files     tools      database -> screens -> tests     on a phone   stores
```

---

## Stage 1. Write the idea down

| Step | What you do | You get |
|---|---|---|
| 1 | Put the business plan in a PDF or notes | Your raw idea |
| 2 | Ask Claude: "turn this into a brief" | `BRIEF.md` (who, what, rules, money) |
| 3 | Answer Claude's open questions in plain words | No guessing later |

Rule: if something is unclear, write `[NEEDS CLARIFICATION]`. Never guess.

## Stage 2. Choose the tools (once)

| Part | Choice for Handhop | Why |
|---|---|---|
| Phone app (iPhone + Android) | Expo + React Native | One code for both |
| Website + Admin dashboard | Next.js | Landing page and `/admin` in one |
| Backend (database, login, files) | Supabase | Free to start, rules live in the database |
| Payments | PayMongo | GCash, Maya, card in the Philippines |
| Maps | MapLibre + MapTiler | Cheap, customizable |

One Git repo, two apps (a **monorepo**):

```
apps/mobile   phone app          specs/   the written plan
apps/web      website + admin    docs/    notes, progress, this SOP
supabase/     database + tests   scripts/ small helper tools
```

## Stage 3. Write the plan (Spec Kit)

Spec Kit makes Claude write the plan in files before any code. Run these in order in Claude Code:

| Order | Command | Result |
|---|---|---|
| 1 | `/speckit-constitution` | `constitution.md`: the rules we never break |
| 2 | `/speckit-specify` | `spec.md`: user stories, requirements |
| 3 | `/speckit-plan` | `plan.md`, data model, contracts, quickstart |
| 4 | `/speckit-tasks` | `tasks.md`: every build step with a number (T001...) |
| 5 | `/speckit-analyze` | Finds gaps. Fix them all before building |

Also made: `diagrams.md` (Mermaid pictures). Check diagrams with a Mermaid parser before sharing them.

**Do not start building until analyze shows no big problems.**

## Stage 4. Make the progress tracker

Group the tasks into modules in build order (backend and login first, website and polish last).

1. `docs/modules/modules.json`: which tasks belong to which module.
2. `scripts/progress.mjs`: reads the ticks in `tasks.md` and writes the matrix, one page per module, and a picture page.
3. To update: tick `- [x]` in `tasks.md`, then run `node scripts/progress.mjs`.

## Stage 5. Set up your computer (once)

| Tool | Notes |
|---|---|
| Node.js 22 | Runs everything |
| Docker Desktop (choose **WSL 2**) | Runs a copy of Supabase on your laptop |
| Android Studio SDK + emulator | Tests Android. iPhone: use Expo Go on your real phone |
| Git + GitHub | Saves history |

**Keep your PC fast.** Create `C:\Users\<you>\.wslconfig`:

```
[wsl2]
memory=3GB
processors=4
swap=2GB

[experimental]
autoMemoryReclaim=gradual
```

Then run `wsl --shutdown` and reopen Docker Desktop. Start only the Supabase parts you need:

```
npx supabase start -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
```

Stop it when done: `npx supabase stop`. Close the emulator when not testing.

## Stage 6. Create accounts (use ONE business Google account)

| When | Account |
|---|---|
| Now | Google (business email, 2-step sign-in on), GitHub, Supabase (2 projects: staging and production, both in Singapore) |
| Website deploy | Vercel |
| Payments | PayMongo |
| Maps | MapTiler |
| Before launch | Apple Developer ($99), Google Play ($25), a real SMS provider |

Secrets (passwords, keys) go in `.env` files that Git ignores, and in GitHub Actions secrets. **Never in the repo.**

## Stage 7. Build, one module at a time

The loop for every module:

```
1. Open docs/modules/specs/NN-name.md        (the checklist)
2. Write the TEST first and watch it fail
3. Write the database change (migration)     -> run the database tests
4. Write the screen                          -> run app tests
5. Run it on the emulator and click through
6. Tick the tasks in tasks.md                -> node scripts/progress.mjs
7. Write the verification report when 100%   (docs/modules/verifications/)
```

Build order that worked: **01 backend + login, 02 Specialist, 03 Admin website, 04 wallet, 05 search, 06 booking**, then the rest, then the landing page and polish.

**Build plain first, make it beautiful later.** Keep colors and sizes in one file (`theme.ts`) so a redesign is a one-file change.

## Stage 8. The checks before every "done"

| Check | Command | Run from |
|---|---|---|
| Database tests | `npx supabase test db` | repo root |
| App tests | `npm test` | `apps/mobile` |
| App types | `npx @expo/agent-cli typecheck` | `apps/mobile` |
| Website tests | `npm test` | `apps/web` |
| Website build | `npm run build` | `apps/web` |
| Reset database | `npx supabase db reset` | repo root |

Only tick a task after its test passes.

## Stage 9. Run the app on the Android emulator

1. Start Docker Desktop, then Supabase (command in Stage 5).
2. Make `apps/mobile/.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable key that supabase start prints>
   ```
   (`10.0.2.2` is how the emulator reaches your laptop.)
3. Start the emulator, then in `apps/mobile`: `npx @expo/agent-cli dev --android --device emulator-5554 --detach --wait-ready`
4. Sign in with a fake test number. Local test numbers and the code `123456` are in `supabase/seed.sql` and `supabase/config.jsonc`.
5. Stop the server when done: `npx @expo/agent-cli dev:stop`.

**On a real iPhone:** install Expo Go, and the laptop and phone must be on the same Wi-Fi. (A dev build later needs the $99 Apple account.)

## Stage 10. Save your work

Commit and push only when you decide. Do not commit `.env` files or the business-plan PDF if the repo is public.

A new database change goes in a new file in `supabase/migrations/`. GitHub then updates staging first, and production second (`db-deploy.yml`).

### Push the database to the cloud (staging first)

```
npx supabase link --project-ref <staging ref>
npx supabase db push --remote --dry-run     # preview: which files will go
npx supabase db push --remote --yes         # do it
```

Check it worked with a read-only query: `npx supabase db query --remote --read-only "select ..."`. Never push to production by hand. Let the GitHub workflow do it after staging works.

## Stage 11. Launch checklist (module 13)

Tap count, weak-signal test, security pass, plain-words pass, real theme, store builds, legal pages, real SMS provider, real payment keys.

---

## Mistakes we made (so you do not repeat them)

| Problem | Fix |
|---|---|
| `docker` not found in the terminal | Add `%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin` to PATH, or reopen the terminal |
| PC lagging | Use `.wslconfig` and the slim `supabase start` above |
| Emulator out of space | Create a second emulator. Do not wipe one that has other apps |
| Test users cannot sign in ("Database error finding user") | In `seed.sql`, set the token columns to empty text `''`, not null |
| Phone login says "Unsupported phone provider" locally | Turn on the fake Twilio block in `supabase/config.jsonc` |
| App opened the wrong screen first | Pin `unstable_settings = { anchor: 'sign-in' }` in that group's layout (`initialRouteName` is deprecated) |
| `npm install` fights over versions | Use `npx @expo/agent-cli install <package>`. For test tools match the React version |
| TypeScript 6 cannot see Jest words | Add `"types": ["jest"]` to `tsconfig.json` |
| Typing into the emulator drops letters | Type one character at a time, and turn off stylus handwriting |
| Photo upload from the phone saved a 14-byte file | `fetch(photo address).arrayBuffer()` does not return the real bytes on a phone. Read the file with `new File(uri).arrayBuffer()` from `expo-file-system`. **Always check the size of the stored file**, not just "it worked" |
| Changed the app but the emulator still shows the old behaviour | Live reload can miss. Force-stop Expo Go and open the app again before judging a fix |
| Database tests failed after I tried the app by hand | Hand testing leaves rows behind. Each test starts by clearing its own tables, and counts only rows made inside the test |
| Edge functions do not run on the slim local stack | Start them with `npx supabase functions serve`. Stop that container afterwards |
| ID-scrambling secret missing in staging or production | `register_specialist` says "Sign-up is not ready yet" until a secret named `id_hash_key` exists in Vault (see `docs/environments.md`) |
| Supabase "Auto" region picked Europe or Sydney | Choose the region by hand: Southeast Asia (Singapore). A region cannot be changed later |
| `supabase login` from Claude says it cannot log in | Run `npx supabase login` yourself in PowerShell. The `!` shortcut only works in the Claude Code terminal, not here |
| `supabase db push` hits your laptop, not the cloud | This CLI version defaults to local. Add `--remote`, and preview first with `--dry-run` |
| Need the database password but must not paste it in chat | Put `SUPABASE_DB_PASSWORD=...` in `supabase/.env.staging` (git ignores `.env.*`). Load it into the terminal, never print it |
| A script emptied `tasks.md` | `git checkout -- specs/001-handhop-mvp/tasks.md`, then re-tick. Always check the folder you run from |
| Next.js 16 build says reading the session needs Suspense | With `cacheComponents`, anything that reads cookies must sit inside `<Suspense>`. Put the Admin check in a small component under a `<Suspense>` in the layout |
| Admin pages use `proxy.ts`, not `middleware.ts` | Next 16 renamed it. It only refreshes the sign-in; every page and action still checks the Admin itself |
| Code-app (TOTP) setup says "could not start" | TOTP is off. Turn it on in `supabase/config.jsonc` (local, then stop and start the stack) or in the dashboard (cloud) |
| "Saved." message vanished after saving | The form was re-created because its key included the saved value. Key forms by id only |
| Browser test needs a 6-digit code | Compute it from the setup key with a small script (HMAC-SHA1, 30-second steps) |
| Local database reset removes the Admin's code app | `supabase db reset` wipes it. Sign in again and set up a new one, then save the new setup key |
| Hand-testing breaks a database test | Tests must use their own unique names, emails and phone numbers, and never a number you also use by hand (local fake numbers: 0001 to 0004) |
| A new fake phone number on the local stack never gets a code | Add it to `test_otp` in `supabase/config.jsonc`, then stop and start the stack |
| Typing into the emulator lands in the wrong box | The keyboard moves the screen. Look at a screenshot before each tap, and use the Back key only when the keyboard is open |
| Sign-up details seemed "lost" after a search-and-replace in a test | Re-read the file after bulk replaces, especially upper-case text |
| Supabase cannot cap SMS codes per phone | Use the 60-second wait now, add a Send SMS hook before launch |

## Where things live

| I want to... | Open |
|---|---|
| See what is built and tested | `docs/modules/README.md` |
| See one module's checklist | `docs/modules/specs/NN-name.md` |
| Read the rules we never break | `.specify/memory/constitution.md` |
| Read what to build | `specs/001-handhop-mvp/spec.md` |
| See the build steps | `specs/001-handhop-mvp/tasks.md` |
| See the pictures | `specs/001-handhop-mvp/diagrams.md` |
| Know the accounts and secrets to set up | `docs/environments.md` |
