# Feature: Login (SAA 2025)

**Branch shipped on:** `feat/login-page-supabase` · **Status:** implemented, reviewed, hardened
(see `docs/project-changelog.md` → 2026-07-20 entry; domain restriction added 2026-07-30, see that
entry)

## Purpose

A Google-OAuth-only login screen for the SAA 2025 app, backed by Supabase Auth, **restricted to
`@sun-asterisk.com` accounts since 2026-07-30** (see "Sign-in domain restriction" below). On success
the user lands on the homepage `/` (as of the 2026-07-22 homepage/gate change; previously `/todo`).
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

## Sign-in domain restriction (added 2026-07-30)

Only Google accounts on the `@sun-asterisk.com` domain may hold a session. The rule is enforced in
three layers, shared with the rest of the auth stack via `utils/auth/sunner-domain.ts`
(`isSunnerEmail`, `SUNNER_EMAIL_DOMAIN`, `AUTH_ERROR_PARAM`, `AUTH_ERROR_DOMAIN`):

1. **`signInWithGoogle()`** (`app/login/actions.ts`) passes `queryParams: { hd:
   "sun-asterisk.com", prompt: "select_account" }` to `signInWithOAuth`. Google's own account picker
   then offers only Sun* accounts, and `select_account` stops Google from silently reusing a
   previously-picked personal session. **This is a UI hint only** — `hd` is a courtesy Google's
   picker honors, not something that blocks a request built without it.
2. **`app/auth/callback/route.ts`** re-checks `isSunnerEmail(data.user.email)` after the code
   exchange — **this is the layer that actually holds.** By the time the callback runs, Supabase has
   already created the `auth.users` row as part of the exchange, so a non-Sunner cannot be kept from
   arriving; they are turned around immediately: the session is signed out, the just-created
   `auth.users` row is deleted via a service-role client (`utils/supabase/admin.ts`), and the browser
   is redirected to `/?auth_error=domain`.
3. **`public.is_allowed_sunner_email()`** backs a `profiles_email_is_sunner` CHECK constraint on
   `public.profiles.email` in the database — the layer that holds even if application code is
   bypassed entirely. See `docs/system-architecture.md` → "Data layer" → "Login domain restriction"
   for the SQL predicate and the one divergence from the TypeScript check that was found and fixed.

**What a rejected user sees:** they land back on the public homepage (`/`), signed out, with a red,
`role="alert"` toast reading "Chỉ tài khoản email @sun-asterisk.com mới được đăng nhập." (VN) /
its English counterpart — `components/toast.tsx` + `app/(home)/components/auth-error-toast.tsx`,
copy under `authError` in `locales/{vi,en}/home.json`. The toast auto-dismisses after 8 seconds
(paused on hover/focus) or can be closed immediately; the `?auth_error=domain` query param is
stripped from the address bar on mount so refreshing or sharing the URL doesn't resurrect it.

**`SUPABASE_SECRET_KEY` dependency:** account deletion in step 2 needs a service-role client
(`utils/supabase/admin.ts` → `createAdminClient()`), which requires `SUPABASE_SECRET_KEY` (already
declared in `.env.example`, previously unused anywhere in the codebase). **The code degrades
gracefully when it's absent** — `deleteAuthUser()` logs a warning and leaves the orphaned
`auth.users` row rather than failing the rejection itself; the row still has no `public.profiles`
entry, so it can't appear in Kudo recipient search or `@`-mentions regardless. Set the var to keep
rejected sign-in attempts from accumulating junk `auth.users` rows.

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
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | reserved for server-only use | Declared in `.env.example` but not currently imported anywhere in `app/`, `utils/`, or `proxy.ts` — no accidental exposure today. |
| `SUPABASE_SECRET_KEY` | `utils/supabase/admin.ts` (service-role client, `server-only`-guarded) | Used to delete the `auth.users` row created for a rejected (non-`@sun-asterisk.com`) sign-in — see "Sign-in domain restriction" above. Optional in the sense that its absence doesn't break login (the code logs and leaves the orphaned row), but set it in any real deployment to avoid junk accounts accumulating. |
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
  guard details, OAuth callback hardening, session/cookie model, and (2026-07-30) the roster
  identity model and the full login domain restriction write-up under "Data layer".
- `docs/project-changelog.md` — 2026-07-20 entry for this feature; 2026-07-21 entry for the
  dev email/password fallback removal; 2026-07-30 (later) entry for the domain restriction and
  the roster identity fix.
- `docs/features/kudos.md` — the Kudo recipient-search bug this domain restriction shipped
  alongside, and why the two are documented as one fix.
- `plans/260720-1759-login-page-supabase/clarifications.md` — original design decisions.
- `plans/reports/tester-260720-1823-login.md`, `plans/reports/reviewer-260720-1823-login.md` — test and review reports.
