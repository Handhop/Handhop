# apps/web

The Handhop website. One Next.js app with two parts:

| Part | Address | Status |
|---|---|---|
| Landing page for Clients and Specialists | `/` | Placeholder. Built in module 12 |
| Admin dashboard (founders only) | `/admin` | Sign-in shell only. Built in module 03 |

## Run it

1. Open a terminal in this folder (`apps/web`).
2. Copy `.env.example` to `.env.local` and fill in the values.
3. `npm install`, then `npm run dev`.
4. Open http://localhost:3000 and http://localhost:3000/admin.

## Check it

```
npm test        website tests (Vitest)
npm run lint
npm run build
```

Never put the service role key in a name that starts with `NEXT_PUBLIC_`. It is a server secret.
