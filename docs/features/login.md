# Feature: Login (SAA 2025)

**Branch shipped on:** `feat/login-page-supabase` · **Status:** implemented, reviewed, hardened
(see `docs/project-changelog.md` → 2026-07-20 entry)

## Purpose

A Google-OAuth-only login screen for the SAA 2025 app, backed by Supabase Auth. On success the
user lands on the homepage `/` (as of the 2026-07-22 homepage/gate change; previously `/todo`).
Includes a VN/EN language switcher for the login screen's own copy. Google is the only sign-in
method — there is no email/password fallback.

## Routes

| Route | Type | Purpose |
|---|---|---|
| `/login` | Page (Server Component) | Renders the login screen; redirects here automatically if an authenticated user visits and their session expires, or after logout. |
| `/auth/callback` | Route Handler (`GET`) | Google/Supabase OAuth callback — exchanges the `code` for a session, then redirects to `next` (default `/`, validated against open redirects). Excluded from the `proxy.ts` matcher. |
| `/todo` | Page (Server Component) | Minimal protected page — shows the signed-in user's email and a logout button. Guarded by `proxy.ts` and re-checks the session itself. |

Route guarding (redirect rules, session refresh) lives in root `proxy.ts` — see
`docs/system-architecture.md` for the full flow diagram.

## Auth methods

Google OAuth is the only sign-in method — `signInWithGoogle()` in `app/login/actions.ts` calls
`supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: "<origin>/auth/callback?next=/" } })`
and redirects the browser to the URL Supabase returns. There is no email/password fallback; a
dev-only email/password sign-in used during initial local testing was removed once Google OAuth
was verified end-to-end (see `docs/project-changelog.md` → 2026-07-21 entry).

## Language switcher (VN/EN)

- Default locale is Vietnamese (`vi`); the switcher in the top-right of the login header toggles
  to English (`en`).
- Backed by `locales/{vi,en}/login.json` (a small hardcoded string map, loaded via
  `utils/i18n.ts`) and a `NEXT_LOCALE` cookie set by the `setLocale` Server Action
  (`utils/locale-actions.ts`, 1-year expiry, `sameSite: "lax"`).
- Scope is limited to the login screen's own copy (title, subtitle, tagline, button label, error
  message, footer) — this is not an app-wide i18n system.

## Environment setup

Copy `.env.example` to `.env.local` and fill in:

| Variable | Required for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server Supabase clients | Local default: `http://127.0.0.1:54321` (from `supabase start`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server Supabase clients | From `supabase status` for local, or your hosted project's publishable key. |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | reserved for server-only use | Declared in `.env.example` but not currently imported anywhere in `app/`, `utils/`, or `proxy.ts` — no accidental secret-key exposure today. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth | From the Google Cloud Console; consumed by `supabase/config.toml` → `[auth.external.google]`. Authorized redirect URI for local dev: `http://127.0.0.1:54321/auth/v1/callback`. |

## Run locally

```bash
supabase start                 # boots local Supabase (API on :54321)
# in .env.local set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# (from `supabase status`), and GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
npm run dev                    # Next.js dev server on :3000
```

- Register `http://127.0.0.1:54321/auth/v1/callback` as an authorized redirect URI on the Google
  OAuth client, then sign in with Google — there is no other local testing path.
- `supabase/config.toml` → `[auth.email] enable_signup = false` (email/password sign-up stays
  disabled); `[auth.external.google] skip_nonce_check = true` remains, commented
  **LOCAL-DEV ONLY** in the file — required for local sign-in with Google, but must not be pushed
  to a hosted/prod Supabase project.

## Related docs

- `docs/system-architecture.md` — full auth flow (login → callback → session → /), proxy.ts
  guard details, OAuth callback hardening, session/cookie model.
- `docs/project-changelog.md` — 2026-07-20 entry for this feature; 2026-07-21 entry for the
  dev email/password fallback removal.
- `plans/260720-1759-login-page-supabase/clarifications.md` — original design decisions.
- `plans/reports/tester-260720-1823-login.md`, `plans/reports/reviewer-260720-1823-login.md` — test and review reports.
