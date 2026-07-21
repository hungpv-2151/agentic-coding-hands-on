# System Architecture

**Stack:** Next.js 16.2.10 (App Router) · React 19.2.4 · Tailwind CSS v4 · Supabase (`@supabase/ssr` + `@supabase/supabase-js`)

This doc focuses on the auth flow shipped on `feat/login-page-supabase`, plus the pre-launch
countdown gate layered on top of it. For the feature-level write-up (routes, env setup, local run
steps) see `docs/features/login.md`.

## Next.js 16 note: `proxy.ts`, not `middleware.ts`

Next 16 renamed the root middleware file to `proxy.ts` (default export `proxy(req)`, runs on the
Node.js runtime by default — no `runtime` export needed, and Next 16 throws if one is set). This
repo's root `proxy.ts` is the session-refresh + route-guard layer for every request except static
assets and `/auth/callback`. It now enforces two gates in sequence: an auth gate (unchanged in
spirit, default-deny model — see below) and a launch gate driven by `NEXT_PUBLIC_LAUNCH_AT`.

## Components

| Layer | File | Responsibility |
|---|---|---|
| Route guard | `proxy.ts` | Refreshes the Supabase session cookie on every navigation; gates by auth state (signed-out → only `/login` reachable) and, for signed-in users, by launch status via `lib/launch.ts` (pre-launch → confined to `/prelaunch`; post-launch → `/prelaunch`/`/login` redirect to `/todo`). |
| Browser client | `utils/supabase/client.ts` | `createBrowserClient` for Client Components. |
| Server client | `utils/supabase/server.ts` | `createServerClient` for Server Components / Server Actions / Route Handlers, backed by `await cookies()` (Next 16 async API). |
| OAuth callback | `app/auth/callback/route.ts` | Exchanges Google's `code` for a session via `exchangeCodeForSession`, then redirects to `next` (validated, defaults to `/todo`). |
| Server actions | `app/login/actions.ts` | `signInWithGoogle` (starts OAuth, the only sign-in method), `setLocale` (writes `NEXT_LOCALE` cookie). |
| Protected page | `app/todo/page.tsx` + `app/todo/actions.ts` | Re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`) and exposes `logout`. |
| Launch gate helpers | `lib/launch.ts` | Pure `getLaunchStatus()` / `getLaunchAt()` — resolves `"unset" \| "before" \| "after"` from `NEXT_PUBLIC_LAUNCH_AT` (ISO-8601 instant). Shared by `proxy.ts` and `app/prelaunch/page.tsx`; no shared mutable state. |
| Countdown page | `app/prelaunch/page.tsx` + `app/prelaunch/countdown.tsx` | Server component requires a session (redirects to `/login` if none) and redirects to `/todo` once launch status is `"after"`; renders a plain 403 fallback when `"unset"`, otherwise renders the client `Countdown`, which ticks every second (zero-padded DAYS/HOURS/MINUTES) and `router.replace("/todo")` once the instant passes. |
| i18n | `lib/i18n/login-dictionary.ts`, `lib/i18n/prelaunch-dictionary.ts` | VN/EN string dictionaries keyed by the `NEXT_LOCALE` cookie; same pattern for the login screen and the countdown screen respectively. |

## Session model

Sessions are cookie-based (Supabase's `@supabase/ssr` cookie adapter), not localStorage tokens.
`proxy.ts` and `utils/supabase/server.ts` both wire `getAll`/`setAll` against the request/response
(or `next/headers` `cookies()`) cookie jars so a refreshed access token set during `getUser()` is
carried forward correctly:

- In `proxy.ts`, `setAll` writes to both the incoming `request` (so downstream Server Components
  see the refreshed cookies in the same request) and a freshly-built `NextResponse`.
- In `utils/supabase/server.ts`, `setAll` is wrapped in try/catch — Server Components can't write
  cookies (Next.js restriction), so the write is a no-op there; `proxy.ts` is what actually
  persists the refresh to the browser.

## Auth flow (login → callback → session → /todo)

```
Browser              proxy.ts                  Server Action /            Supabase Auth      /auth/callback
  |                (every request)             app/login/actions.ts                          (Route Handler)
  |                     |                            |                        |                    |
  |-- GET /login ------>|                            |                        |                    |
  |   (no session)      |-- getUser() [no cookie] -->|                        |                    |
  |<-- render /login ---|                            |                        |                    |
  |                                                   |                        |                    |
  |-- click "Login With Google" -------------------->|                        |                    |
  |                                    signInWithGoogle()                     |                    |
  |                                                   |-- signInWithOAuth --->|                    |
  |                                                   |<-- { url } -----------|                    |
  |<---------------------------- redirect(url) ------|                        |                    |
  |                                                                            |                    |
  |-- browser -> Google consent -> Google redirects to redirectTo ----------->|                    |
  |                                                                            |-- 302 w/ ?code --->|
  |                                                                            |                    |
  |                                                                    exchangeCodeForSession(code) |
  |                                                                            |<-------------------|
  |<----------------------------- redirect(next, default /todo) --------------------------------- -|
  |                                                                                                 |
  |-- GET /todo -------->|                                                                          |
  |   (session cookie)   |-- getUser() [valid] --> user                                             |
  |<-- render /todo ------ (also re-checked in app/todo/page.tsx as defense in depth) --------------|
```

Mermaid version (for renderers that support it):

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as proxy.ts
    participant A as login/actions.ts
    participant S as Supabase Auth
    participant C as /auth/callback

    B->>P: GET /login (no session)
    P->>P: getUser() -> null
    P-->>B: render /login

    B->>A: signInWithGoogle()
    A->>S: signInWithOAuth({ provider: google, redirectTo })
    S-->>A: { url }
    A-->>B: redirect(url)

    B->>S: consent screen
    S->>C: redirect with ?code
    C->>S: exchangeCodeForSession(code)
    S-->>C: session cookies
    C-->>B: redirect to next (default /todo)

    B->>P: GET /todo (session cookie)
    P->>P: getUser() -> user
    P-->>B: render /todo (re-checked again in page.tsx)
```

## Route guard details (`proxy.ts`)

Routes are matched with a segment-safe helper (`pathname === r || pathname.startsWith(r + "/")`)
so a future sibling route (e.g. `/todos`) isn't misclassified. `AUTH_ROUTES = ["/login"]`;
`/prelaunch` is matched the same way for the launch gate below.

**Auth gate (default-deny):**

- Signed out → `/login` is the only reachable route; every other route redirects there. (This is a
  default-deny model, not an allowlist of protected routes — there is no separate
  `PROTECTED_ROUTES` list.)
- Signed in + auth route (`/login`) → the launch gate below decides the destination (`/todo` once
  live, `/prelaunch` before).
- If `supabase.auth.getUser()` throws (e.g. Supabase unreachable), the catch treats the user as
  unauthenticated — this **fails closed** (redirects to `/login`, since signed-out now applies to
  every route). The error is logged via `console.error`.

**Launch gate (signed-in users only, `getLaunchStatus()` from `lib/launch.ts`):**

- `"after"` (event live) → `/prelaunch` and `/login` redirect to `/todo`; every other route renders
  normally.
- `"before"` (event not started) or `"unset"` (missing/unparseable `NEXT_PUBLIC_LAUNCH_AT`) → every
  route except `/prelaunch` redirects to `/prelaunch`. `/prelaunch` itself renders — the countdown
  for `"before"`, a plain 403 fallback for `"unset"` (rendered by the page, not the proxy).

**Shared:**

- `matcher` excludes `_next/static`, `_next/image`, `favicon.ico`, static asset extensions, and
  `/auth/callback` (the callback sets cookies and redirects on its own; running the guard on it
  would be redundant).
- Cookies picked up during the token refresh are relayed onto redirect responses too
  (`redirectPreservingCookies`), so a refresh that happens right before a redirect isn't lost.

## OAuth callback hardening (`app/auth/callback/route.ts`)

- The `next` query param (post-login destination) is validated before use: it must start with a
  single `/` and must not match `/[/\\]` (i.e. no `//evil.com` or `/\evil.com`), otherwise it falls
  back to `/todo`. This closes an open-redirect path (CWE-601) — a raw `${origin}${next}` string
  build is exploitable via authority-confusion payloads (e.g. `next="@evil.com"`) if left
  unvalidated.
- `?error=` from Supabase (user cancelled, provider error) redirects to `/login?error=oauth`.

## i18n (VN/EN)

- No i18n framework — a small dictionary (`lib/i18n/login-dictionary.ts`) keyed by `Locale = "vi" | "en"`.
- Active locale is read from the `NEXT_LOCALE` cookie server-side (`getLocale()`), defaulting to
  `"vi"` if absent or unrecognized.
- `setLocale` (a Server Action in `app/login/actions.ts`) writes the cookie
  (`path: "/", maxAge: 1 year, sameSite: "lax"`); the client-side `LocaleSwitcher` calls it inside
  a transition and then `router.refresh()` so server-rendered strings pick up the change.
- Scope is intentionally limited to the login screen's own strings — this is not a full app-wide
  i18n solution. `lib/i18n/prelaunch-dictionary.ts` follows the same pattern for the `/prelaunch`
  screen's strings (countdown title/labels, 403 fallback title/body).

## Pre-launch countdown gate (`lib/launch.ts`, `app/prelaunch/*`)

- Single source of truth: `NEXT_PUBLIC_LAUNCH_AT`, an absolute ISO-8601 instant (e.g.
  `2026-07-25T09:00:00+07:00`), documented in `.env.example`. Exposed as `NEXT_PUBLIC_*` because
  the client-side countdown needs it too.
- `lib/launch.ts` is pure and has no shared mutable state, so it's safe to call from both
  `proxy.ts` (server-side gating on every request) and `app/prelaunch/page.tsx` (rendering
  decision) without coordination:
  - `getLaunchAt()` → `Date | null`; `null` when the env var is missing or fails `Date` parsing.
  - `getLaunchStatus(now = new Date())` → `"unset" | "before" | "after"`.
- `app/prelaunch/page.tsx` is a server component: requires a session (redirects to `/login`
  otherwise, mirroring `/todo`'s own defense-in-depth check), redirects to `/todo` when status is
  `"after"`, renders a plain `ForbiddenFallback` (403 copy, no bespoke design) when `"unset"`,
  otherwise renders the client `Countdown` with the launch instant in epoch ms.
- `app/prelaunch/countdown.tsx` (client): ticks every second, converts remaining ms into
  zero-padded `days`/`hours`/`minutes` strings (`padMin2`, days are never truncated even past 99),
  and calls `router.replace("/todo")` exactly once when remaining time reaches zero. Falls back to
  all-zero digits (no redirect) if `launchAtMs` isn't finite.
- The route guard side of this (which routes get gated and when) is covered above under
  "Route guard details (`proxy.ts`)" → **Launch gate**.

## Related docs

- `docs/features/login.md` — routes, env vars, local setup, Google-only auth design.
- `docs/project-changelog.md` — dated changelog entries for this feature.
