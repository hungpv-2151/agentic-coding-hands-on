# System Architecture

**Stack:** Next.js 16.2.10 (App Router) · React 19.2.4 · Tailwind CSS v4 · Supabase (`@supabase/ssr` + `@supabase/supabase-js`)

This doc focuses on the auth flow shipped on `feat/login-page-supabase`, the pre-launch countdown
gate layered on top of it, and the public SAA 2025 homepage (`feat/homepage-saa`) that the gate now
opens onto. For the feature-level write-up of the login screen (routes, env setup, local run
steps) see `docs/features/login.md`.

## Next.js 16 note: `proxy.ts`, not `middleware.ts`

Next 16 renamed the root middleware file to `proxy.ts` (default export `proxy(req)`, runs on the
Node.js runtime by default — no `runtime` export needed, and Next 16 throws if one is set). This
repo's root `proxy.ts` is the session-refresh + route-guard layer for every request except static
assets and `/auth/callback`. It enforces a single site-open gate driven by `NEXT_PUBLIC_LAUNCH_AT`
first, then (once the site is open) a per-route auth gate — see "Route guard details" below.

## Components

| Layer | File | Responsibility |
|---|---|---|
| Route guard | `proxy.ts` | Refreshes the Supabase session cookie on every navigation. Before `NEXT_PUBLIC_LAUNCH_AT`, confines every request (signed in or not) to `/prelaunch`. After it, `/prelaunch` redirects to `/` and gates by route: `/`, `/awards`, `/kudos` are public; `/login` is reachable by anyone signed out; everything else requires a session (→ `/login` otherwise). |
| Browser client | `utils/supabase/client.ts` | `createBrowserClient` for Client Components. |
| Server client | `utils/supabase/server.ts` | `createServerClient` for Server Components / Server Actions / Route Handlers, backed by `await cookies()` (Next 16 async API). |
| OAuth callback | `app/auth/callback/route.ts` | Exchanges Google's `code` for a session via `exchangeCodeForSession`, then redirects to `next` (validated, defaults to `/`). |
| Server actions | `app/login/actions.ts` | `signInWithGoogle` (starts OAuth, the only sign-in method; `redirectTo` now carries `next=/`), `setLocale` (writes `NEXT_LOCALE` cookie). |
| Homepage | `app/(home)/page.tsx` + `app/(home)/components/*` | Public SAA 2025 homepage (Figma "Homepage SAA"): header (logo/nav/bell/locale/account menu), hero with a ticking ceremony countdown, "Root Further" content, award cards, Sun* Kudos block, footer, floating action button. Vietnamese-only this iteration — see `lib/i18n/home-dictionary.ts`. |
| Ceremony countdown | `app/(home)/hero-countdown.tsx` | Client component; ticks every second toward `NEXT_PUBLIC_EVENT_AT` (epoch ms passed from the server); holds at `00:00:00` and hides once passed. |
| Public stubs | `app/awards/page.tsx`, `app/kudos/page.tsx` | "Coming soon" placeholders (`app/coming-soon.tsx`) linked from the homepage nav/CTAs/cards. Public routes, no auth check. |
| Auth-guarded stub | `app/profile/page.tsx` | "Coming soon" placeholder opened from the account menu. Re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`), redirects to `/login` if no session. |
| Protected page | `app/todo/page.tsx` + `app/todo/actions.ts` | Re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`) and exposes `logout`. No longer the post-login destination (see Route guard details), but still reachable directly by a signed-in user. |
| Launch gate helpers | `lib/launch.ts` | Pure `getLaunchStatus()` / `getLaunchAt()` — resolves `"unset" \| "before" \| "after"` from `NEXT_PUBLIC_LAUNCH_AT` (site-open instant). `getEventAt()` resolves the separate `NEXT_PUBLIC_EVENT_AT` (homepage ceremony instant) — see "Site-open gate vs. homepage ceremony countdown" below. `POST_LAUNCH_PATH` (where the gate sends everyone once open) is now `"/"`. Shared by `proxy.ts`, `app/prelaunch/page.tsx`, and `app/(home)/page.tsx`; no shared mutable state. |
| Countdown page | `app/prelaunch/page.tsx` + `app/prelaunch/countdown.tsx` | Server component renders for everyone — no session required (the site-open gate blocks the whole site pre-launch, not just protected routes). Redirects to `/` once launch status is `"after"`; renders a plain 403 fallback when `"unset"`, otherwise renders the client `Countdown`, which ticks every second (zero-padded DAYS/HOURS/MINUTES) and `router.replace("/")` once the instant passes. |
| i18n | `lib/i18n/login-dictionary.ts`, `lib/i18n/prelaunch-dictionary.ts`, `lib/i18n/home-dictionary.ts` | VN/EN string dictionaries keyed by the `NEXT_LOCALE` cookie for the login, countdown, and homepage screens respectively. The homepage currently pins to `vi` regardless of the cookie (see Homepage section below). |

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

## Auth flow (login → callback → session → /)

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
  |<----------------------------- redirect(next, default /) ------------------------------------ -|
  |                                                                                                 |
  |-- GET / ----------->|                                                                           |
  |   (session cookie)   |-- getUser() [valid] --> user                                             |
  |<-- render / --------- (public homepage; user's session drives header/account-menu state) -------|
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
    C-->>B: redirect to next (default /)

    B->>P: GET / (session cookie)
    P->>P: getUser() -> user
    P-->>B: render / (public homepage, session-aware header)
```

`/todo` still exists as a protected page (unchanged itself) but is no longer where login or the
gate send anyone — it's reachable only by a signed-in user navigating there directly.

## Route guard details (`proxy.ts`)

Routes are matched with a segment-safe helper (`pathname === r || pathname.startsWith(r + "/")`)
so a future sibling route (e.g. `/todos`) isn't misclassified. `AUTH_ROUTES = ["/login"]`,
`PUBLIC_ROUTES = ["/", "/awards", "/kudos"]`; `/prelaunch` (`LAUNCH_PATH`) is matched the same way.
The guard checks the site-open gate first, then per-route auth — there is no longer a separate
"signed-in users only" launch gate.

**Site-open gate (`getLaunchStatus()` from `lib/launch.ts`, applies to everyone):**

- `"before"` (event not started) or `"unset"` (missing/unparseable `NEXT_PUBLIC_LAUNCH_AT`) — every
  route except `/prelaunch` redirects to `/prelaunch`. `/prelaunch` itself renders — the countdown
  for `"before"`, a plain 403 fallback for `"unset"` (rendered by the page, not the proxy). This
  blocks the whole site, including `/login` — there is no way to sign in before launch.
- `"after"` (site open) — `/prelaunch` retires and redirects to `/`.

**Per-route auth gate (site open only):**

- Signed in + `/login` → redirects to `/` (no reason to sit on the login screen).
- `/`, `/awards`, `/kudos` (`PUBLIC_ROUTES`) and `/login` render for everyone, signed in or not.
- Everything else is protected, default-deny: no session → redirects to `/login`. (Not an allowlist
  of protected routes — there is no separate `PROTECTED_ROUTES` list.)
- If `supabase.auth.getUser()` throws (e.g. Supabase unreachable), the catch treats the user as
  unauthenticated — public routes still render, protected routes **fail closed** (redirect to
  `/login`). The error is logged via `console.error`.

**Shared:**

- `matcher` excludes `_next/static`, `_next/image`, `favicon.ico`, static asset extensions, and
  `/auth/callback` (the callback sets cookies and redirects on its own; running the guard on it
  would be redundant).
- Cookies picked up during the token refresh are relayed onto redirect responses too
  (`redirectPreservingCookies`), so a refresh that happens right before a redirect isn't lost.

## OAuth callback hardening (`app/auth/callback/route.ts`)

- The `next` query param (post-login destination) is validated before use: it must start with a
  single `/` and must not match `/[/\\]` (i.e. no `//evil.com` or `/\evil.com`), otherwise it falls
  back to `/` (changed from `/todo` — the homepage is now the default post-login landing page).
  This closes an open-redirect path (CWE-601) — a raw `${origin}${next}` string build is
  exploitable via authority-confusion payloads (e.g. `next="@evil.com"`) if left unvalidated.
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
  screen's strings (countdown title/labels, 403 fallback title/body); `lib/i18n/home-dictionary.ts`
  follows it for the homepage's strings (nav, hero, account menu, footer).
- The homepage itself pins to `vi` unconditionally (`app/(home)/page.tsx` uses
  `homeMessages.vi` directly, not `getHomeMessages()`) — some editorial content (award titles baked
  into images, the "Root Further" copy) has no EN translation yet, so honoring the `NEXT_LOCALE`
  cookie would produce a mixed-language page. Full bilingual support is deferred.

## Site-open gate vs. homepage ceremony countdown (two separate instants)

Two unrelated env-var-driven countdowns exist; don't conflate them:

| | `NEXT_PUBLIC_LAUNCH_AT` (site-open gate) | `NEXT_PUBLIC_EVENT_AT` (ceremony countdown) |
|---|---|---|
| Read by | `getLaunchAt()` / `getLaunchStatus()` in `lib/launch.ts` | `getEventAt()` in `lib/launch.ts` |
| Consumed by | `proxy.ts` (route guard) + `app/prelaunch/page.tsx` | `app/(home)/page.tsx` → `app/(home)/hero-countdown.tsx` |
| Meaning | When the whole site unlocks (pre-launch → public) | When the SAA awards ceremony itself starts — shown as a countdown in the homepage hero, purely presentational |
| Missing/unparseable | `/prelaunch` renders a 403 fallback (`"unset"`) | Hero countdown shows `00:00:00`, no crash |
| Past | n/a (gate has already opened by definition once past) | Hero holds `00:00:00` and hides the "Coming soon" label |

They are independent: the site can be open (`LAUNCH_AT` passed) while the ceremony countdown on the
homepage is still ticking down to a later `EVENT_AT`.

## Pre-launch site-open gate (`lib/launch.ts`, `app/prelaunch/*`)

- Single source of truth: `NEXT_PUBLIC_LAUNCH_AT`, an absolute ISO-8601 instant (e.g.
  `2026-07-25T09:00:00+07:00`), documented in `.env.example`. Exposed as `NEXT_PUBLIC_*` because
  the client-side countdown needs it too.
- `lib/launch.ts` is pure and has no shared mutable state, so it's safe to call from `proxy.ts`
  (server-side gating on every request), `app/prelaunch/page.tsx` (rendering decision), and
  `app/(home)/page.tsx` (ceremony countdown, via the separate `getEventAt()`) without coordination:
  - `getLaunchAt()` → `Date | null`; `null` when the env var is missing or fails `Date` parsing.
  - `getLaunchStatus(now = new Date())` → `"unset" | "before" | "after"`.
- `app/prelaunch/page.tsx` is a server component that renders for **everyone, no session required**
  — the site-open gate blocks the entire site pre-launch, not just protected routes, so `/login`
  itself is unreachable until the site opens. Redirects to `/` (`POST_LAUNCH_PATH`) when status is
  `"after"`, renders a plain `ForbiddenFallback` (403 copy, no bespoke design) when `"unset"`,
  otherwise renders the client `Countdown` with the launch instant in epoch ms.
- `app/prelaunch/countdown.tsx` (client): ticks every second, converts remaining ms into
  zero-padded `days`/`hours`/`minutes` strings (`padMin2`, days are never truncated even past 99),
  and calls `router.replace("/")` exactly once when remaining time reaches zero. Falls back to
  all-zero digits (no redirect) if `launchAtMs` isn't finite.
- The route guard side of this (which routes get gated and when) is covered above under
  "Route guard details (`proxy.ts`)" → **Site-open gate**.

## Homepage (`app/(home)/*`)

- Public route (`/`) once the site is open — Figma "Homepage SAA" (node `2167:9026`), Vietnamese
  only this iteration. Composed of a server shell (`page.tsx`) around presentational components
  under `app/(home)/components/`: `site-header.tsx` (logo/nav/notification bell/locale/account
  menu), `hero-section.tsx` (ROOT FURTHER hero + `hero-countdown.tsx` ceremony countdown + CTAs),
  `root-further-content.tsx`, `awards-section.tsx` (6 award cards via `award-card.tsx`),
  `kudos-section.tsx`, `site-footer.tsx`, and `floating-action-button.tsx`.
- `page.tsx` re-checks `auth.getUser()` server-side to drive session-aware UI (notification bell,
  `account-menu.tsx` sign-in/profile/logout state) — the homepage itself needs no auth check to
  render, since it's a public route.
- `app/awards/page.tsx` and `app/kudos/page.tsx` are public "coming soon" stubs (shared
  `app/coming-soon.tsx`) linked from the homepage's nav, CTAs, and award/kudos sections.
  `app/profile/page.tsx` is the same stub but auth-guarded (redirects to `/login` if signed out),
  opened from the account menu.

## Related docs

- `docs/features/login.md` — routes, env vars, local setup, Google-only auth design (login screen
  only). Note: as of this homepage change, that doc still describes `/todo` as the default
  post-login destination — this doc's "Auth flow" and "Route guard details" sections above are the
  current source of truth for post-login routing; `docs/features/login.md` needs a follow-up pass.
- `docs/project-changelog.md` — dated changelog entries for this feature.
