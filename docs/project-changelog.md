# Project Changelog

All notable changes to this project are recorded here, most recent first.

## 2026-07-21

### feat: pre-launch countdown gate

Branch: `main` (pending commit)

- New `/prelaunch` route: a countdown screen gated the same way as `/todo` (requires a signed-in
  session). Client component `app/prelaunch/countdown.tsx` renders LED-style DAYS/HOURS/MINUTES
  tiles (2-digit zero-padded, days never truncate), ticks every second, and auto-redirects to
  `/todo` once the configured instant passes.
- `lib/launch.ts` adds a pure `getLaunchStatus()` helper (`"unset" | "before" | "after"`) reading
  the single env var `NEXT_PUBLIC_LAUNCH_AT` (an absolute ISO-8601 instant) — shared by `proxy.ts`
  (server-side gating) and `app/prelaunch/page.tsx` (rendering decision).
- `proxy.ts` extended beyond its existing auth gating to add a launch gate:
  - Signed-out → only `/login` is reachable; every other route 307s to `/login` (this replaces the
    prior `/todo`-only protected-route allowlist with default-deny for all routes but `/login`).
  - Signed-in + before launch (or `NEXT_PUBLIC_LAUNCH_AT` unset/unparseable) → confined to
    `/prelaunch`; all other routes 307 to `/prelaunch`. On `"unset"`, `/prelaunch` itself renders a
    plain 403 fallback (no bespoke design exists for that state yet).
  - Signed-in + after launch → `/prelaunch` and `/login` bounce to `/todo`; the rest of the app
    resumes normal (pre-existing) auth-gate behavior.
- `.env.example` documents `NEXT_PUBLIC_LAUNCH_AT` with an example UTC+7 instant.
- VN/EN copy via a new `lib/i18n/prelaunch-dictionary.ts`, following the existing
  `login-dictionary.ts` pattern (no i18n framework, `NEXT_LOCALE` cookie).

**Impact:** behavior change to every route, not just `/todo` — `proxy.ts`'s signed-out gate went
from an allowlist of protected routes to default-deny (only `/login` reachable while signed out).
Existing `/todo` and `/login` auth-redirect behavior is unchanged once the launch gate resolves to
`"after"`.

**Verification:** `tsc --noEmit`, `eslint`, and `next build` all clean; signed-out gate verified at
runtime; code review found no Critical/High findings; a hydration-mismatch risk in the countdown
digits (server-seeded vs. client-seeded clock) was found and fixed with a targeted
`suppressHydrationWarning` plus an immediate mount-time correction tick.

### fix: language dropdown flags + z-index stacking

Branch: `feat/login-page-supabase`

- `app/login/components/language-selector.tsx` now shows a flag icon for both locale options
  (VN and EN) on the trigger and in the dropdown, matching the MoMorph design — EN previously
  rendered as text only (`public/login/en-flag.svg` added).
- `app/login/components/login-header.tsx` header raised from `z-10` to `z-30` so the dropdown
  (absolutely positioned inside the header's stacking context) paints above the hero `<main>`
  (`z-10`) instead of underneath it; the dropdown was previously unclickable.

### refactor: remove dev email/password login, Google-only auth

Branch: `feat/login-page-supabase`

- Deleted `app/login/dev-email-signin.tsx` and removed `signInWithEmail` / `EmailSignInState`
  from `app/login/actions.ts` — only `signInWithGoogle` and `setLocale` remain.
- Removed the dev form usage from `app/login/page.tsx`; Google is now the sole sign-in method,
  in both UI and code.
- `supabase/config.toml` → `[auth.email] enable_signup` reverted to `false` (was `true` to support
  the dev fallback's transparent sign-up-then-sign-in). `skip_nonce_check = true` stays under
  `[auth.external.google]` — still required for local Google sign-in.
- Docs updated: `docs/features/login.md` (auth methods, local run steps) and
  `docs/system-architecture.md` (component table, removed the now-stale "Server Action security
  note" about `signInWithEmail`'s prod gate).

## 2026-07-20

### feat: SAA 2025 login page with Supabase auth

Branch: `feat/login-page-supabase`

**Shipped:**

- Pixel-faithful `/login` screen (SAA 2025 design) with VN/EN copy driven by a lightweight
  dictionary (`lib/i18n/login-dictionary.ts`) and a `NEXT_LOCALE` cookie — no i18n framework.
- Google OAuth sign-in via Supabase (`@supabase/ssr`): `signInWithGoogle` server action →
  `app/auth/callback/route.ts` exchanges the code for a session → redirect to `/todo`.
- Dev-only email/password fallback (`signInWithEmail`) so the full
  login → session → redirect → logout loop is testable locally without Google credentials. Hidden
  from the UI outside development and rejected server-side in production.
- Minimal protected `/todo` page: shows the signed-in user's email and a logout button; re-checks
  the session server-side independent of the route guard (defense in depth).
- `proxy.ts` (Next.js 16 renamed `middleware.ts` → `proxy.ts`) refreshes the Supabase session
  cookie on every request and redirects unauthenticated users off `/todo`, authenticated users off
  `/login`.
- Supabase local config (`supabase/config.toml` `[auth.external.google]`) and `.env.example`
  documenting the required `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

**Post-review security hardening** (adversarial review, see
`plans/reports/reviewer-260720-1823-login.md`):

- **Open-redirect fix (CWE-601):** `app/auth/callback/route.ts` now validates the `next` query
  param — must start with a single `/` and not match `/[/\\]` — before redirecting, closing an
  authority-confusion payload (e.g. `next="@evil.com"`) that could send users off-origin after a
  valid OAuth code exchange.
- **Prod-gated dev action:** `signInWithEmail` (`app/login/actions.ts`) now returns an error
  immediately when `NODE_ENV === "production"`, instead of relying solely on the UI hiding the
  form. Server Actions are directly invokable regardless of what renders, so the gate had to move
  server-side.
- Fixed a login/signup fall-through bug where a failed `signInWithPassword` call unconditionally
  attempted `signUp`, which could redirect on signup calls that returned no session; the action now
  only redirects when a session actually comes back.
- Route matching in `proxy.ts` made segment-safe (`pathname === r || pathname.startsWith(r + "/")`)
  so future sibling routes (e.g. `/todoist`) aren't misclassified as protected/auth routes.
- Corrected a misleading comment in `proxy.ts` (guard fails *closed* for protected routes, not
  "open" as previously commented) and added `console.error` logging when `getUser()` fails.

**Verification:** `npm run build`, `tsc --noEmit`, and `eslint` all clean; manual UI/Playwright
smoke test passed (VN/EN switching, protected-route redirect, dev sign-in form). See
`plans/reports/tester-260720-1823-login.md` and `plans/reports/reviewer-260720-1823-login.md`.

**Known limitations:** real Google OAuth and real Supabase session flows were not exercised
end-to-end in review (no live Supabase instance / OAuth credentials in the test environment).
