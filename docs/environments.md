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
