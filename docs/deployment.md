# Deployment

## Platform: Vercel

Next.js 16 App Router with Supabase. Vercel detects the framework on its own — see
"Do NOT add vercel.json" below.

## URL

Deployed 2026-07-31 from `main` at `dcbec33`. Project `agentic-coding-hands-on`
under scope `hungpv-2151s-projects`.

- **Production (stable alias):** https://agentic-coding-hands-on-tau.vercel.app
  - also aliased: `agentic-coding-hands-on-hungpv-2151s-projects.vercel.app`
- Latest production deployment: `agentic-coding-hands-kjcs79gn7-…` (`READY`)
- Preview: Vercel mints one per branch/PR automatically

Prefer the stable alias for anything you share or configure — the
`…-kjcs79gn7-…` form is per-commit and changes on every deploy, which is also why it is
the wrong thing to paste into an OAuth allowlist.

## ⚠️ Deployment Protection is ON — the board is NOT publicly readable

An anonymous request to any route currently gets `302 → vercel.com/sso-api`, so a visitor
must log into Vercel before they see anything.

That defeats a deliberate design decision. The board is public-read by intent (MoMorph test
case `71b3ef43`), and an entire migration —
`20260731105000_grant_public_kudos_board_reads.sql` — exists to grant `anon` the reads that
make it work. With protection on, none of that is reachable.

Turn it off at: Vercel → Project → Settings → Deployment Protection → Vercel Authentication
→ **Disabled** (for Production; consider leaving it on for Preview).

Before doing so, be clear about what becomes world-readable: every Kudo's text, its
recipient's name, department and avatar, and the whole Sunner roster's display fields. What
stays protected is the anonymity of anonymous senders (proven by 13 assertions in
`plans/260730-1211-kudos-live-board/evidence/verify-anon-read-masking.sql`) and every
address and auth link — `profiles.email` and `profiles.user_id` are withheld by column
privilege.

It is a legitimate choice to leave protection ON until the event opens. Just know the board
is invisible to Sunners until it comes off.

## Deploy Command

```bash
npm i -g vercel        # once
vercel login           # once, opens a browser
vercel                 # preview deploy
vercel --prod          # production deploy
```

After linking once, every push to `main` deploys production automatically and every PR gets
its own preview URL. The CLI is only needed for the initial link and for manual deploys.

## Prerequisite: a HOSTED Supabase project

This is the part that is easy to miss. `supabase/config.toml` configures the **local**
stack only — `site_url = "http://localhost:3000"` and the `additional_redirect_urls` in it
have no effect on a hosted project. Production needs its own Supabase project, and its auth
settings are configured in the dashboard, not in that file.

```bash
# 1. Create a project at https://supabase.com/dashboard (note the project ref)
# 2. Link this repo to it
npx supabase link --project-ref <your-project-ref>

# 3. Apply all 9 migrations AND the official hashtag catalog
npx supabase db push --include-seed
```

**`--include-seed` is not optional.** `db push` alone applies migrations only, and the 13
official hashtags live in `supabase/seeds/common/hashtags.sql`, not in a migration. Without
them the "Hashtag" filter on the Live Board is empty and the compose modal's picker offers
nothing (a Kudo requires 1–5 hashtags, so senders would be forced to invent their own).

The `departments` catalog is safe either way — its 50 rows are inserted *inside*
`20260731104700_create_departments_catalog.sql`, because the FK on `profiles.department`
is validated at migration time and could not depend on a seed that runs afterwards.

`--include-seed` reads `config.toml` → `db.seed.sql_paths`, which lists only
`./seeds/common/*.sql`. The demo roster and demo Kudos sit in `./seeds/dev/` behind the
`SUPABASE_EXTRA_SEEDS` env var, so they are **not** pushed to production. That split is
deliberate — do not widen it.

## Environment Variables

Set these in Vercel → Project → Settings → Environment Variables. Apply to
Production **and** Preview, otherwise preview deploys break.

| Variable | Exposed to browser | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | the publishable/anon key |
| `SUPABASE_SECRET_KEY` | **NO** | service-role key. Never prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_LAUNCH_AT` | yes | ISO-8601. See the gate warning below |
| `NEXT_PUBLIC_EVENT_AT` | yes | ISO-8601. Homepage ceremony countdown |

`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are **not** needed on Vercel — they are consumed
by `supabase/config.toml` for the local stack. On a hosted project, Google credentials go
into the Supabase dashboard instead.

### `SUPABASE_SECRET_KEY` — what it is for, and what breaks without it

It is the service-role key and it **bypasses RLS entirely**. Exactly two things use it:
deleting the `auth.users` row of a rejected non-Sun address, and minting signed URLs for
Kudo attachments (`utils/kudos/signed-image-urls.ts`).

If it is absent the app degrades rather than crashing — `createAdminClient()` returns `null`,
and Kudo cards render without their image thumbnails. So a board with no attachment images
is the symptom of a missing key, not of broken storage.

### ⚠️ `NEXT_PUBLIC_LAUNCH_AT` gates the ENTIRE site

If this instant is in the future, `proxy.ts` redirects **every** route to `/prelaunch` for
everyone, signed in or not. A first deploy that shows nothing but a countdown is almost
always this variable, not a broken build. If it is missing or unparseable, `/prelaunch`
serves a 403 instead.

Set it to a past instant to open the site immediately:

```
NEXT_PUBLIC_LAUNCH_AT=2026-07-25T09:00:00+07:00
```

## Google OAuth after deploying

The app derives its redirect from the request's `origin` header
(`app/login/actions.ts`), so it adapts to whatever domain Vercel gives you — no
`NEXT_PUBLIC_SITE_URL` to maintain. But two allowlists still need the new domain:

1. **Supabase dashboard** → Authentication → URL Configuration
   - Site URL: `https://<your-domain>`
   - Redirect URLs: add `https://<your-domain>/auth/callback`
   - Add each preview domain you actually intend to sign in on, or use Vercel's
     stable branch alias rather than the per-commit URL.
2. **Google Cloud Console** → APIs & Services → Credentials → your OAuth client
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - This points at **Supabase**, not at Vercel. Supabase completes the exchange and then
     redirects to `/auth/callback` on your domain.

Only `@sun-asterisk.com` addresses can hold an account. That is enforced in three places —
the Google `hd` hint, the `/auth/callback` check, and the `profiles_email_is_sunner` CHECK
constraint — so a stray address is refused at the database even if the first two are bypassed.

## Do NOT add vercel.json

Vercel detects Next.js and configures the build correctly on its own. The generic SPA
template (`outputDirectory: "dist"` plus a catch-all rewrite to `/index.html`) would
**break** this app: it has no `dist` directory, and a catch-all rewrite would swallow the
App Router's server routes and the `proxy.ts` middleware.

Add a `vercel.json` only for something Vercel genuinely cannot infer (cron jobs, region
pinning, custom headers).

## Rollback

```bash
vercel rollback                     # interactive, pick a previous deployment
vercel rollback <deployment-url>    # direct
```

Vercel rollback reverts the **application** only. It does not undo a database migration —
`supabase db push` is forward-only. If a migration has to come back out, write a new
migration that reverses it; do not edit an applied one.

## Pre-deploy checklist

Verified on 2026-07-31 against `main` at `dcbec33`:

- [x] `npm run build` succeeds (Next.js 16.2.10, Turbopack, ~4s compile)
- [x] `npm run lint` — 0 errors, 0 warnings
- [x] `npx tsc --noEmit` — clean
- [x] `npm test` — 584 tests / 37 files passing
- [x] `.gitignore` covers `.env*` with `!.env.example`, so no secret is tracked
- [x] Hosted Supabase project created and linked (`supabase migration list` shows all 9
      migrations present on remote)
- [x] Seeds applied — the 13 official hashtags render in the deployed filter, confirming
      `--include-seed` ran. The `departments` catalog arrives via its migration.
- [x] All 5 env vars set in Vercel for **Production and Preview**
- [x] `NEXT_PUBLIC_LAUNCH_AT` is in the past — the deployed `/kudos` serves the board, not
      the `/prelaunch` countdown
- [x] Preview deploy verified before promoting to production
- [x] Production deploy `READY`; `/` and `/kudos` both 200 (with a protection bypass token)
- [ ] **Deployment Protection disabled** — see the warning above; the board is currently
      behind Vercel SSO
- [ ] Supabase Site URL + Redirect URLs set to the production alias
- [ ] Google authorized redirect URI points at the Supabase project
- [ ] Sign-in verified end to end on the deployed domain

### What the deployed board actually rendered

Fetched `/kudos` on both preview and production (38,504 bytes, identical): all five sections
present — hero, HIGHLIGHT KUDOS with both filter dropdowns, SPOTLIGHT BOARD, ALL KUDOS,
sidebar. The feed shows its empty state, "Hiện tại chưa có Kudos nào.", which is **correct**:
the demo roster and 22 demo Kudos live in `seeds/dev/` behind `SUPABASE_EXTRA_SEEDS` and are
deliberately not pushed to production. The filters are populated (official hashtags and
department codes both present), so the board is wired to real data and simply has none yet.

## Licensing note

Vercel's Hobby (free) tier is **personal, non-commercial use only**. This is an internal
Sun* company system, which puts it outside Hobby terms — a Pro seat ($20/user/mo) is the
compliant option. Worth settling before pointing a company domain at it.

## Route rendering

Every route is `ƒ` (dynamic, server-rendered on demand) — expected, not a misconfiguration.
`proxy.ts` reads cookies on every request for the launch gate and the Supabase session, and
`/kudos` additionally reads `searchParams` and mints TTL-bounded signed URLs. Nothing here
should be statically cached; see the comment at the top of `app/kudos/page.tsx`.
