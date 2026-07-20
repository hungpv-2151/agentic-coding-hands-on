# Feature: Login (SAA 2025)

**Branch shipped on:** `feat/login-page-supabase` · **Status:** implemented, reviewed, hardened
(see `docs/project-changelog.md` → 2026-07-20 entry)

## Purpose

A Google-OAuth-only login screen for the SAA 2025 app, backed by Supabase Auth, gating a minimal
protected `/todo` page. Includes a VN/EN language switcher for the login screen's own copy and a
dev-only email/password fallback so the full auth loop is testable locally without Google
credentials.

## Routes

| Route | Type | Purpose |
|---|---|---|
| `/login` | Page (Server Component) | Renders the login screen; redirects here automatically if an authenticated user visits and their session expires, or after logout. |
| `/auth/callback` | Route Handler (`GET`) | Google/Supabase OAuth callback — exchanges the `code` for a session, then redirects to `next` (default `/todo`). Excluded from the `proxy.ts` matcher. |
| `/todo` | Page (Server Component) | Minimal protected page — shows the signed-in user's email and a logout button. Guarded by `proxy.ts` and re-checks the session itself. |

Route guarding (redirect rules, session refresh) lives in root `proxy.ts` — see
`docs/system-architecture.md` for the full flow diagram.

## Auth methods

1. **Google OAuth (the shipped design)** — `signInWithGoogle()` in `app/login/actions.ts` calls
   `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: "<origin>/auth/callback?next=/todo" } })`
   and redirects the browser to the URL Supabase returns. This is the only sign-in method rendered
   in production.
2. **Dev-only email/password fallback** — `signInWithEmail()` in the same file. Rendered by
   `<DevEmailSignIn />` only when `process.env.NODE_ENV !== "production"` (see
   `app/login/page.tsx`), and the action itself returns an error immediately if
   `NODE_ENV === "production"` — so it is unreachable in production even if someone were to invoke
   the Server Action directly. On first use against local Supabase (which has
   `auth.email.enable_confirmations = false`) it transparently signs the account up if it doesn't
   exist yet, then signs in. **This exists purely to make the login → session → redirect → logout
   loop testable locally without a Google OAuth app configured — the shipped design UI stays
   Google-only.**

## Language switcher (VN/EN)

- Default locale is Vietnamese (`vi`); the switcher in the top-right of the login header toggles
  to English (`en`).
- Backed by `lib/i18n/login-dictionary.ts` (a small hardcoded string map) and a `NEXT_LOCALE`
  cookie set by the `setLocale` Server Action (1-year expiry, `sameSite: "lax"`).
- Scope is limited to the login screen's own copy (title, subtitle, tagline, button label, error
  message, footer) — this is not an app-wide i18n system.

## Environment setup

Copy `.env.example` to `.env.local` and fill in:

| Variable | Required for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server Supabase clients | Local default: `http://127.0.0.1:54321` (from `supabase start`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server Supabase clients | From `supabase status` for local, or your hosted project's publishable key. |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | reserved for server-only use | Declared in `.env.example` but not currently imported anywhere in `app/`, `utils/`, `lib/`, or `proxy.ts` — no accidental secret-key exposure today. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth | From the Google Cloud Console; consumed by `supabase/config.toml` → `[auth.external.google]`. Authorized redirect URI for local dev: `http://127.0.0.1:54321/auth/v1/callback`. |

## Run locally

```bash
supabase start                 # boots local Supabase (API on :54321)
# copy the printed API URL + publishable key into .env.local, alongside
# GOOGLE_CLIENT_ID/SECRET if you want to exercise real Google OAuth
npm run dev                    # Next.js dev server on :3000
```

- Without Google credentials configured, use the **dev sign-in** form (collapsed under "Dev
  sign-in" on the login screen, development-only) to exercise the full session/redirect/logout
  loop.
- `supabase/config.toml` currently has `auth.email.enable_signup = true` and
  `skip_nonce_check = true` — these are commented **LOCAL-DEV ONLY** in the file. If this repo's
  Supabase project is ever linked to a hosted project, confirm no `supabase db push` /
  `config push` runs against it with these flags, or they'd relax production auth posture.

## Design intent: Google-only vs. dev fallback

The shipped UI is intentionally Google-only — the dev email/password form is a testing aid, not a
second supported sign-in method, and is both UI-hidden and server-gated out of production (see
`docs/system-architecture.md` → "Server Action security note" for why the server-side gate matters
even though the UI already hides the form).

## Related docs

- `docs/system-architecture.md` — full auth flow (login → callback → session → /todo), proxy.ts
  guard details, OAuth callback hardening, session/cookie model.
- `docs/project-changelog.md` — 2026-07-20 entry for this feature, including post-review fixes.
- `plans/260720-1759-login-page-supabase/clarifications.md` — original design decisions.
- `plans/reports/tester-260720-1823-login.md`, `plans/reports/reviewer-260720-1823-login.md` — test and review reports.
