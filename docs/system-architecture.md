# System Architecture

**Stack:** Next.js 16.2.10 (App Router) · React 19.2.4 · Tailwind CSS v4 · Supabase (`@supabase/ssr` + `@supabase/supabase-js`)

This doc focuses on the auth flow shipped on `feat/login-page-supabase`, the pre-launch countdown
gate layered on top of it, the public SAA 2025 homepage (`feat/homepage-saa`) that the gate now
opens onto, and the awards page (`feat/awards-page`) the homepage's award grid deep-links into. For
the feature-level write-up of the login screen (routes, env setup, local run steps) see
`docs/features/login.md`.

## Next.js 16 note: `proxy.ts`, not `middleware.ts`

Next 16 renamed the root middleware file to `proxy.ts` (default export `proxy(req)`, runs on the
Node.js runtime by default — no `runtime` export needed, and Next 16 throws if one is set). This
repo's root `proxy.ts` is the session-refresh + route-guard layer for every request except static
assets and `/auth/callback`. It enforces a single site-open gate driven by `NEXT_PUBLIC_LAUNCH_AT`
first, then (once the site is open) a per-route auth gate — see "Route guard details" below.

## Project layout (root folders)

Structural layering added in the 2026-07-23 reorg (no behavior change, see changelog) — `lib/`
was removed and split across four new root folders shared by every screen:

| Folder | Contents |
|---|---|
| `components/` | Shared, variant-driven UI: `site-header.tsx` / `site-footer.tsx` (`variant: "login" \| "home"`), `site-nav.tsx` (shared active-nav-link highlighting, added 2026-07-27), `locale-switcher.tsx`, `language-selector.tsx`, `icons.tsx`. Consumed by both `app/login/page.tsx` and `app/(home)/page.tsx`. |
| `locales/{vi,en}/{login,home,prelaunch}.json` | Raw VN/EN string tables (data only), one JSON file per screen per locale. Loaded and typed by `utils/i18n.ts`. |
| `styles/` | `theme.css` — Tailwind v4 `@theme` design tokens (named colors like `bg-ink`, `text-gold`, replacing prior inline arbitrary values). `fonts.ts` — shared `next/font` instances (`montserrat`, `montserratAlternates`, `geistSans`, `geistMono`), consolidating what were previously 9 separate module-scope font loads into one. |
| `types/` | Domain types: `i18n.ts`, `launch.ts`, `countdown.ts`, `awards.ts`, `account.ts`, `fab.ts`. (`navigation.ts` was deleted 2026-07-27 — dead code; the nav-item type now lives as `SiteNavItem`, exported from `components/site-nav.tsx`.) `awards.ts` was expanded 2026-07-29 for the `/awards` page: `AWARD_SLUGS` (a frozen `as const` tuple, the single source of truth for the slug type, the image table's key set, and the tests), `AwardSlug`, `AwardPrize`, `AwardQuantity`, `AwardDetail`. |
| `utils/` | `i18n.ts` (locale JSON loaders + `getLocale()`), `launch.ts` (site-open gate / ceremony countdown helpers, moved from `lib/launch.ts`), `locale-actions.ts` (the `setLocale` Server Action), `use-modal-dialog.ts` (shared modal-dialog behavior hook, added 2026-07-28 — see "Modal dialogs" under Homepage), `award-name-images.ts` (frozen award-name raster lookup table, added 2026-07-29 — see "Awards page" below), alongside the pre-existing `utils/supabase/{client,server}.ts`. |
| `public/assets/{images,icons}` | Shared static assets, consolidated 2026-07-27 — every raster image lives in `public/assets/images/`, every SVG in `public/assets/icons/`. Replaces the prior per-screen split (`public/{home,login,prelaunch}/`, now gone); all code references use `/assets/...` paths. 2026-07-29 added the six `award-ring-*.png` ring backgrounds and `icon-{quantity,prize,nav-target}.svg` for the awards page. |

`lib/` no longer exists in this repo.

## Test infrastructure (added 2026-07-28)

First test harness in this repo: **Vitest + React Testing Library + jsdom** (`vitest.config.ts`,
`vitest.setup.ts`), scoped via `include` to `{app,components,utils,types,styles}/**/*.{test,spec}.{ts,tsx}`
and `exclude`-ing `.claude/**` (the agent kit's own Node test scripts, which don't run under this
jsdom/React setup). npm scripts: `npm test` (`vitest run`, CI-style single pass), `npm run test:watch`
(`vitest`, interactive), `npm run test:ui` (`vitest --ui`), `npm run test:coverage` (`vitest --coverage`).
First tests written against the Rules panel components (`components/rules-*.test.tsx`,
`app/(home)/components/home-floating-actions.test.tsx`), including a dedicated a11y test
(`components/rules-panel-a11y.test.tsx`) for the dialog behavior below. The awards page
(2026-07-29) added the next block of coverage — scroll-spy geometry (`award-category-nav.test.tsx`),
locale-bundle parity (`utils/awards-locale-parity.test.ts`), and real-PNG-header dimension assertions
(`utils/award-name-images.test.ts`) among them. Current total: **169 tests across 14 files**.

## Components

| Layer | File | Responsibility |
|---|---|---|
| Route guard | `proxy.ts` | Refreshes the Supabase session cookie on every navigation. Before `NEXT_PUBLIC_LAUNCH_AT`, confines every request (signed in or not) to `/prelaunch`. After it, `/prelaunch` redirects to `/` and gates by route: `/`, `/awards`, `/kudos` are public; `/login` is reachable by anyone signed out; everything else requires a session (→ `/login` otherwise). |
| Browser client | `utils/supabase/client.ts` | `createBrowserClient` for Client Components. |
| Server client | `utils/supabase/server.ts` | `createServerClient` for Server Components / Server Actions / Route Handlers, backed by `await cookies()` (Next 16 async API). |
| OAuth callback | `app/auth/callback/route.ts` | Exchanges Google's `code` for a session via `exchangeCodeForSession`, then redirects to `next` (validated, defaults to `/`). |
| Server actions | `app/login/actions.ts` | `signInWithGoogle` (starts OAuth, the only sign-in method; `redirectTo` now carries `next=/`). `setLocale` moved to `utils/locale-actions.ts` (writes `NEXT_LOCALE` cookie). |
| Shared header/footer | `components/site-header.tsx`, `components/site-footer.tsx` | Variant-driven (`variant: "login" \| "home"`), consumed by both `app/login/page.tsx` and `app/(home)/page.tsx` — one component pair instead of separate per-screen headers/footers. Language control in both variants is `components/locale-switcher.tsx`. Nav-link rendering and active-route highlighting are delegated to `components/site-nav.tsx` (see next row) rather than duplicated in each. |
| Shared active nav | `components/site-nav.tsx` | Client component (`usePathname()`); exact-match (`pathname === item.href`) decides the active link, shared by both header (`variant: "header"` — gold text + underline + glow) and footer (`variant: "footer"` — `bg-gold/10` pill + glow) instead of each duplicating a (previously buggy, always-truthy) inline check. Exports the `SiteNavItem` type — replaces the deleted `types/navigation.ts`. |
| Homepage | `app/(home)/page.tsx` + `app/(home)/components/*` | Public SAA 2025 homepage (Figma "Homepage SAA"): shared header (logo/nav/bell/`LocaleSwitcher`/account menu), hero with a ticking ceremony countdown, "Root Further" content, award cards, Sun* Kudos block, shared footer, floating action button. Vietnamese-only this iteration — see `utils/i18n.ts` / `locales/{vi,en}/home.json`. |
| Rules panel | `components/rules-panel.tsx` (+ `rules-hero-tier-list.tsx`, `rules-badge-grid.tsx`, `rules-panel-footer.tsx`) | "Thể lệ" (Rules) modal — MoMorph `b1Filzi9i6`, Figma node `3204:6051`. Opened from the homepage FAB's "Thể lệ" button via `app/(home)/components/home-floating-actions.tsx`, which owns the open/close state so `page.tsx` stays a server component. Presentational/controlled: no internal open state, mounted only while open. Content typed by `types/rules.ts`; badge/hero-tier artwork keyed by `slug` into in-component art maps (a slug with no map entry renders caption-only). Uses `utils/use-modal-dialog.ts` — see "Modal dialogs" below. |
| Ceremony countdown | `app/(home)/hero-countdown.tsx` | Client component; ticks every second toward `NEXT_PUBLIC_EVENT_AT` (epoch ms passed from the server); holds at `00:00:00` and hides once passed. |
| Awards page | `app/awards/page.tsx` + `app/awards/components/*` | Public "Hệ thống giải thưởng SAA 2025" page (MoMorph screenId `zFYDgyj_pD`, Figma node `313:8436`), added 2026-07-29, replacing the prior `ComingSoon` stub. Async Server Component: `SiteHeader` → `AwardsHero` → sticky `AwardCategoryNav` (Client Component, scroll-spy) + six `AwardCardDetail` cards → shared `KudosSection` → `SiteFooter`. Bilingual via `getAwardsMessages()`. See "Awards page" under Homepage below for the load-bearing anchor contract and scroll mechanics. |
| Public stubs | `app/kudos/page.tsx` | "Coming soon" placeholder (`app/coming-soon.tsx`) linked from the homepage nav/CTAs/cards. Public route, no auth check. (`app/awards/page.tsx` was the other stub here until 2026-07-29 — see the Awards page row above.) |
| Auth-guarded stub | `app/profile/page.tsx` | "Coming soon" placeholder opened from the account menu. Re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`), redirects to `/login` if no session. |
| Protected page | `app/todo/page.tsx` + `app/todo/actions.ts` | Re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`) and exposes `logout`. No longer the post-login destination (see Route guard details), but still reachable directly by a signed-in user. |
| Launch gate helpers | `utils/launch.ts` | Pure `getLaunchStatus()` / `getLaunchAt()` — resolves `"unset" \| "before" \| "after"` from `NEXT_PUBLIC_LAUNCH_AT` (site-open instant). `getEventAt()` resolves the separate `NEXT_PUBLIC_EVENT_AT` (homepage ceremony instant) — see "Site-open gate vs. homepage ceremony countdown" below. `POST_LAUNCH_PATH` (where the gate sends everyone once open) is now `"/"`. Shared by `proxy.ts`, `app/prelaunch/page.tsx`, and `app/(home)/page.tsx`; no shared mutable state. Moved from `lib/launch.ts`. |
| Countdown page | `app/prelaunch/page.tsx` + `app/prelaunch/countdown.tsx` | Server component renders for everyone — no session required (the site-open gate blocks the whole site pre-launch, not just protected routes). Redirects to `/` once launch status is `"after"`; renders a plain 403 fallback when `"unset"`, otherwise renders the client `Countdown`, which ticks every second (zero-padded DAYS/HOURS/MINUTES) and `router.replace("/")` once the instant passes. |
| i18n | `utils/i18n.ts` + `locales/{vi,en}/{login,prelaunch,home}.json` | `utils/i18n.ts` loads and types the JSON string tables (`loginMessages`, `homeMessages`, `prelaunchMessages`) keyed by the `NEXT_LOCALE` cookie for the login, countdown, and homepage screens respectively. Moved from `lib/i18n/*-dictionary.ts`. The homepage currently pins to `vi` regardless of the cookie (see Homepage section below). |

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

**Site-open gate (`getLaunchStatus()` from `utils/launch.ts`, applies to everyone):**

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

- No i18n framework — raw string tables live in `locales/{vi,en}/*.json`, loaded and typed by
  `utils/i18n.ts` (`Locale = "vi" | "en"`). Data and loader are now split: JSON holds the copy,
  `utils/i18n.ts` holds the loading/typing code.
- Active locale is read from the `NEXT_LOCALE` cookie server-side (`getLocale()`, in
  `utils/i18n.ts`), defaulting to `"vi"` if absent or unrecognized.
- `setLocale` (a Server Action, now in `utils/locale-actions.ts`) writes the cookie
  (`path: "/", maxAge: 1 year, sameSite: "lax"`); the client-side `LocaleSwitcher`
  (`components/locale-switcher.tsx`, shared by login and home) calls it inside a transition and
  then `router.refresh()` so server-rendered strings pick up the change.
- Scope is intentionally limited to each screen's own strings — this is not a full app-wide i18n
  solution. `locales/{vi,en}/login.json` covers the login screen, `locales/{vi,en}/prelaunch.json`
  the `/prelaunch` countdown/403 fallback, `locales/{vi,en}/home.json` the homepage (nav, hero,
  account menu, footer), and `locales/{vi,en}/awards.json` (added 2026-07-29, loaded via
  `getAwardsMessages()`) the six award cards' quantities/prizes/notes/descriptions and the category
  nav labels.
- As of 2026-07-27, `app/(home)/page.tsx` calls `getHomeMessages()` (previously pinned to
  `homeMessages.vi` unconditionally) — the `NEXT_LOCALE` cookie now drives header nav/account menu,
  hero, awards, kudos, "Root Further" content, footer, and the FAB. Award-name graphics still have
  no EN translation (the titles are baked into images), so those remain Vietnamese-only regardless
  of locale — bilingual parity is not yet 100%, but the page is no longer forced to `vi`.

## Site-open gate vs. homepage ceremony countdown (two separate instants)

Two unrelated env-var-driven countdowns exist; don't conflate them:

| | `NEXT_PUBLIC_LAUNCH_AT` (site-open gate) | `NEXT_PUBLIC_EVENT_AT` (ceremony countdown) |
|---|---|---|
| Read by | `getLaunchAt()` / `getLaunchStatus()` in `utils/launch.ts` | `getEventAt()` in `utils/launch.ts` |
| Consumed by | `proxy.ts` (route guard) + `app/prelaunch/page.tsx` | `app/(home)/page.tsx` → `app/(home)/hero-countdown.tsx` |
| Meaning | When the whole site unlocks (pre-launch → public) | When the SAA awards ceremony itself starts — shown as a countdown in the homepage hero, purely presentational |
| Missing/unparseable | `/prelaunch` renders a 403 fallback (`"unset"`) | Hero countdown shows `00:00:00`, no crash |
| Past | n/a (gate has already opened by definition once past) | Hero holds `00:00:00` and hides the "Coming soon" label |

They are independent: the site can be open (`LAUNCH_AT` passed) while the ceremony countdown on the
homepage is still ticking down to a later `EVENT_AT`.

## Pre-launch site-open gate (`utils/launch.ts`, `app/prelaunch/*`)

- Single source of truth: `NEXT_PUBLIC_LAUNCH_AT`, an absolute ISO-8601 instant (e.g.
  `2026-07-25T09:00:00+07:00`), documented in `.env.example`. Exposed as `NEXT_PUBLIC_*` because
  the client-side countdown needs it too.
- `utils/launch.ts` is pure and has no shared mutable state, so it's safe to call from `proxy.ts`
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

- Public route (`/`) once the site is open — Figma "Homepage SAA" (node `2167:9026`). Composed of
  a server shell (`page.tsx`) around presentational components under `app/(home)/components/`:
  `hero-section.tsx` (ROOT FURTHER hero + `hero-countdown.tsx` ceremony countdown + CTAs),
  `root-further-content.tsx`, `awards-section.tsx` (6 award cards via `award-card.tsx`),
  `kudos-section.tsx`, `account-menu.tsx`, and `floating-action-button.tsx`. Header and footer
  (`components/site-header.tsx` / `components/site-footer.tsx`, `variant="home"`) are shared with
  `/login` rather than homepage-local, and both delegate nav rendering/active-highlighting to
  `components/site-nav.tsx` — see "Project layout" and "Components" above. Design tokens come from
  `styles/theme.css` (`@theme` named colors, e.g. `bg-ink`, `text-gold`) and fonts from the shared
  `styles/fonts.ts` instances. Locale is threaded via `getHomeMessages()` (see "i18n" above) —
  award-name graphics are the one piece still Vietnamese-only. Static assets (images/icons) load
  from `public/assets/{images,icons}/`.
- `page.tsx` re-checks `auth.getUser()` server-side to drive session-aware UI (notification bell,
  `account-menu.tsx` sign-in/profile/logout state) — the homepage itself needs no auth check to
  render, since it's a public route. As of 2026-07-29 the call is wrapped in `try/catch` (matching
  `/awards`, see below) so a Supabase outage can't 500 this page either.
- `app/kudos/page.tsx` is a public "coming soon" stub (shared `app/coming-soon.tsx`) linked from the
  homepage's nav, CTAs, and kudos section. `app/profile/page.tsx` is the same stub but auth-guarded
  (redirects to `/login` if signed out), opened from the account menu. `app/awards/page.tsx` was the
  third stub here until 2026-07-29 — see "Awards page" below.

### Awards page (`app/awards/*`, added 2026-07-29)

- Public route (`/awards`, listed in `proxy.ts`'s `PUBLIC_ROUTES` — no gate change), replacing the
  prior `ComingSoon` stub. Figma "Hệ thống giải thưởng SAA 2025" (MoMorph screenId `zFYDgyj_pD`, node
  `313:8436`). `app/awards/page.tsx` is an async Server Component composing the shared
  `SiteHeader`/`SiteFooter` (`variant="home"`) around `app/awards/components/*`: `awards-hero.tsx`,
  `award-category-nav.tsx` (the one Client Component — `IntersectionObserver`-driven scroll-spy),
  `award-card-detail.tsx` (+ `award-meta-row.tsx`) rendered six times with the ring image alternating
  left/right, and the shared `components/kudos-section.tsx`. Locale via `getAwardsMessages()` /
  `locales/{vi,en}/awards.json`.
- **Load-bearing anchor contract.** Each card's `id` must equal one of `AWARD_SLUGS`
  (`types/awards.ts`) — `top-talent`, `top-project`, `top-project-leader`, `best-manager`,
  `signature-2025-creator`, `mvp` — because `app/(home)/components/awards-section.tsx` deep-links
  `/awards#${slug}` from the homepage award grid. A slug rename on either side silently breaks the
  jump. Pinned by tests from four directions (DOM ids, homepage-slug round-trip, no-dangling-href,
  locale-bundle slug order).
- **Scroll offset lives on the cards, not globally.** Each `<article>` carries
  `scroll-mt-[120px] lg:scroll-mt-[72px]` so `scrollIntoView` clears the sticky category nav; there is
  no global `scroll-padding-top`. A global `scroll-behavior: smooth` was deliberately **not** added:
  Next.js 16 no longer neutralises a global `scroll-behavior` during SPA route transitions unless
  `<html data-scroll-behavior="smooth">` is set, so setting it globally would animate every in-app
  `<Link>` navigation site-wide — this was caught and reverted in review (see
  `plans/reports/reviewer-260729-1559-awards-page.md`, finding H-1).
- **Invariant:** the scroll-spy's band line (`SPY_BAND_TOP_PX` / `SPY_ROOT_MARGIN` in
  `award-category-nav.tsx`) must stay `>=` the largest card `scroll-mt` (120px) or the spy highlights
  the *previous* award below `lg`. Currently `128`. If either the card offsets or the band constant
  change, check the other.
- `utils/award-name-images.ts` is the shared award-name raster lookup table (moved out of a duplicate
  in `awards-section.tsx`), used by both the homepage grid and this page's detail cards.
  `components/kudos-section.tsx` is likewise shared, promoted out of `app/(home)/components/`.
- `getUser()` is wrapped in `try/catch`, same as the homepage above — a Supabase outage renders the
  page signed-out rather than 500ing it.
### Localized 404 (`app/not-found.tsx`, added 2026-07-30)

- Renders for a `notFound()` call in any segment and for unmatched URLs that reach the root layout.
  `not-found.tsx`, not the experimental `global-not-found.tsx` — that convention exists for apps with
  multiple root layouts or a top-level dynamic segment, and this app has neither.
- Copy lives in `locales/{vi,en}/not-found.json` behind `getNotFoundMessages()`, so the page follows
  `NEXT_LOCALE` like every other route. Because it reads the cookie, `/_not-found` is **dynamic** in
  the build output rather than statically prerendered.
- **Reach is bounded by `proxy.ts`, not by this file.** A signed-out visitor on an unknown path
  outside `PUBLIC_ROUTES` is redirected to `/login` before routing reaches the 404, so in practice
  this page is what you see on an unknown path *under a public prefix* (`/awards/…`, `/kudos/…`) or
  on any unknown path once signed in. Widening that is a routing decision, deliberately untouched.

### Document language (`app/layout.tsx`)

- The root layout is `async` and sets `<html lang>` from `getLocale()`. It was hardcoded `lang="en"`
  while the default locale is `vi`, which made screen readers voice Vietnamese prose with English
  phonemes (WCAG 3.1.1). Every route already depended on the cookie, so this adds no new dynamic
  dependency — but it does mean the root layout itself now reads a cookie, so nothing above it can be
  statically prerendered.

### Modal dialogs (`utils/use-modal-dialog.ts`, added 2026-07-28)

- First modal-dialog primitive in this repo. `useModalDialog<T>(onClose)` returns a ref to attach
  to the dialog element; while mounted it wires the behavior `role="dialog"`/`aria-modal="true"`
  imply: focus moves onto the dialog on mount, Tab/Shift+Tab cycles (traps) focus within it,
  Escape calls `onClose`, the page behind stops scrolling (`document.body.style.overflow = "hidden"`),
  and focus returns to whatever was focused before mount on unmount.
  The hook holds no open/closed state itself — callers mount the dialog only while it should be
  open (conditional render), matching how `RulesPanel` is used from `home-floating-actions.tsx`.
- `components/rules-panel.tsx` is the first consumer (the "Thể lệ" panel, see Components table
  above). Intended as the shared pattern for any future modal/drawer in this codebase rather than
  each one reimplementing focus-trap/scroll-lock/Escape handling.

## Related docs

- `docs/features/login.md` — routes, env vars, local setup, Google-only auth design (login screen
  only). Note: as of this homepage change, that doc still describes `/todo` as the default
  post-login destination — this doc's "Auth flow" and "Route guard details" sections above are the
  current source of truth for post-login routing; `docs/features/login.md` needs a follow-up pass.
- `docs/project-changelog.md` — dated changelog entries for this feature.
