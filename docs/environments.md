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
