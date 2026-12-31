# Environments

Two Supabase projects, both in Singapore (`ap-southeast-1`). No passwords or keys in this file. Those live in GitHub Actions secrets and in ignored `.env` files.

| Environment | Supabase project | Project ref (not a secret) | Used for |
|---|---|---|---|
| Local | none (runs on your laptop with `npx supabase start`, needs Docker) | | Building and tests |
| Staging | Handhop's Staging | `tfvmtzpziwmjiodakeai` | Trying each database change first |
| Production | Handhop's Production | `yzdgvksxpjfjtetutlis` | Real users |

Both projects were made with "Grant API access to new tables" and "Enable RLS on new tables" ticked, the same as the local setup.

## GitHub secrets (you add these)

In GitHub, open the repo, then Settings, then Secrets and variables, then Actions, then **New repository secret**:

| Secret name | Value |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | supabase.com, Account, Access Tokens, Generate new token |
| `STAGING_PROJECT_REF` | `tfvmtzpziwmjiodakeai` |
| `STAGING_DB_PASSWORD` | The staging database password you saved |
| `PRODUCTION_PROJECT_REF` | `yzdgvksxpjfjtetutlis` |
| `PRODUCTION_DB_PASSWORD` | The production database password you saved |

Also create a GitHub **Environment** named `production` (Settings, Environments) and turn on "Required reviewers" with yourself. Then nothing reaches production until you approve it.

Then every merge to `main` pushes database changes to staging first, and to production after you approve.

## The Supabase access token (what worked)

Made at supabase.com, Account, Access Tokens, Generate new token. Name `github-action`. Resource access: **Project**, with Handhop's Staging and Handhop's Production. Permissions, everything else left on "No access":

| Section | Row | Level |
|---|---|---|
| Project | Project settings | Read only |
| Database | Migrations | Read and write |
| Database | Connection pooling | Read only |

If a deploy ever says "permission denied", add the one row it names (Read only), make a new token, and replace the `SUPABASE_ACCESS_TOKEN` secret. The token is set to never expire, so revoke it in Supabase if it ever leaks.

`supabase db push` needs `--remote` in the workflow, or it aims at a local database and fails.

## Before launch: things that wait on the business permit

| Thing | Build now with | Needs before real users |
|---|---|---|
| Money (PayMongo, module 04) | Test keys (no permit needed) | Business verification, then live keys. Usually DTI registration and a Mayor's permit first. |
| Texts (SMS login) | Fake numbers, code `123456` | A real SMS provider and the per-phone limit (T022) |

Backup if PayMongo is not live yet: Specialists send GCash or bank money to us, and an Admin adds it to their wallet by hand. Slower, but fine for a small first group.

## Setup that is not in a migration (do once per environment)

Migrations carry no secrets, so these two things are done by hand in staging and in production:

1. **The ID-scrambling secret.** Specialist sign-up scrambles ID numbers with a secret named `id_hash_key`. Without it, sign-up says "Sign-up is not ready yet". Make it in the Supabase SQL editor, using a **different long random value** for staging and for production (never reuse the local one, never put it in git):

   ```sql
   select vault.create_secret('PASTE-A-LONG-RANDOM-VALUE-HERE', 'id_hash_key');
   ```

   Keep a copy in your password manager. If it is lost, repeat-ID checks cannot match old sign-ups. Do not change it later.

2. **The photo upload function.** Deploy `signed-upload` to each project: `npx supabase functions deploy signed-upload --project-ref <ref>`. The database workflow does not do this yet. Adding it to the workflow is still to do.

## Admin website setup (do once per environment)

1. **Turn on the code app (TOTP).** Local is on in `supabase/config.jsonc`. In staging and production: Supabase dashboard, Authentication, Sign In / Providers, Multi-Factor, switch on "Authenticator app (TOTP)" for enroll and verify.
2. **Make an Admin.** Dashboard, Authentication, Users, "Add user", email and a strong password, tick "Auto confirm". Then in the SQL editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'THE-ADMIN-EMAIL';
   ```

3. **First sign-in.** Open `/admin`, sign in, and the site walks you through the code app. Only the person who owns the phone should do this step.
4. **Website settings.** The website needs only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. **Never add the service key.**

## Online top-ups with PayMongo (done on Staging, 2027-01-01)

1. **Database.** Migrations 0011 and 0012 are on Staging.
2. **Server functions.** Deploy `signed-upload`, `create-topup` and `paymongo-webhook`. The webhook one needs `--no-verify-jwt`, because PayMongo is not a signed-in user: `npx supabase functions deploy paymongo-webhook --no-verify-jwt --remote=<ref> --yes`. It checks PayMongo's signature itself and refuses anything else.
3. **Secrets (names only).** `PAYMONGO_SECRET_KEY`, `PAYMONGO_PUBLIC_KEY`, `PAYMONGO_WEBHOOK_SECRET`. Optional: `TOPUP_RETURN_URL`.
4. **Webhook.** Registered once at PayMongo for the event `checkout_session.payment.paid`, pointing at `https://<ref>.supabase.co/functions/v1/paymongo-webhook`. PayMongo gives back a signing secret (starts `whsk_`). Set it as `PAYMONGO_WEBHOOK_SECRET` and never print it. Test mode and live mode have separate keys and separate webhooks.
5. **Checked on Staging.** A test Specialist paid P100 on PayMongo's test GCash page and the Wallet filled by itself. A fake "paid" message with no or a wrong signature gets 400.

**PayMongo deadline:** the Individual account must be upgraded by **29 January 2027**. Live money needs business registration first.


## Wallet safety (migration 0013)

- **Admin code step is checked in the database.** `is_admin()` needs a session that passed the 6-digit code (`aal2`). A leaked password alone can no longer add money or approve people.
- **"Payments that need a look"** shows at the top of Admin, Wallets when PayMongo took money we could not add (wrong amount, unknown top-up). Check PayMongo, fix the wallet by hand if needed, then tap "Mark as handled".
- **Catch-up job** (`reconcile-topups`). Every 5 minutes it asks PayMongo about online top-ups still waiting, adds the paid ones, and expires online ones nobody paid in 2 hours. If someone pays late, the money is still added.
  1. Set the secret (any long random text, never print it): `npx supabase secrets set CRON_SECRET=<random> --remote=<ref> --yes`
  2. Save the same text in the database vault under the name `cron_secret` (SQL editor: `select vault.create_secret('<random>', 'cron_secret');`).
  3. Turn on the `pg_net` extension (Dashboard, Database, Extensions), then schedule it in the SQL editor:

     ```sql
     select cron.schedule('reconcile-topups', '*/5 * * * *', $$
       select net.http_post(
         url := 'https://<ref>.supabase.co/functions/v1/reconcile-topups',
         headers := jsonb_build_object('x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'))
       );
     $$);
     ```
- **Server functions deploy by themselves** with the database (`db-deploy.yml`). The Supabase CLI is pinned to 3.8.0 in both workflows.
- **Before the first real launch:** turn on Production backups (Dashboard, Database, Backups).

## Still to do (needs a decision or an account)

| Item | Why it waits |
|---|---|
| Limit 3 SMS codes an hour per phone | Needs the SMS provider chosen first (a send-SMS hook sits in front of it) |
| Captcha on sign-in | Needs a free hCaptcha or Turnstile account |
| Crash reports from the phone app and website | Needs an error-reporting account (for example Sentry) |
