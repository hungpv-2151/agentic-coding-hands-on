# System Architecture

**Stack:** Next.js 16.2.10 (App Router) · React 19.2.4 · Tailwind CSS v4 · Supabase (`@supabase/ssr` + `@supabase/supabase-js`)

This doc focuses on the auth flow shipped on `feat/login-page-supabase`, the pre-launch countdown
gate layered on top of it, the public SAA 2025 homepage (`feat/homepage-saa`) that the gate now
opens onto, the awards page (`feat/awards-page`) the homepage's award grid deep-links into, the
"Viết Kudo" modal (`feat/viet-kudo-modal`) — this repo's first database layer, see "Data layer"
below (updated again 2026-07-30 for the identity-model fix and the login domain restriction) — the
Kudos Live Board (`feat/kudos-live-board`, added 2026-07-31), which turns `/kudos` from a
`ComingSoon` stub into the first read path over that same anonymity-critical schema — see "Data
layer" → "Kudos Live Board" below — and the Profile page (added 2026-07-31, later the same day),
which turns `/profile` from an auth-guarded stub into a real screen and adds a second definer view,
`public.own_sent_kudos_feed`, on top of the same schema — see "Data layer" → "Profile page" below.
For the feature-level write-up of the login screen (routes, env setup, local run steps) see
`docs/features/login.md`; for the Kudos modal and board (fields, setup, evidence scripts) see
`docs/features/kudos.md`.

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
| `utils/` | `i18n.ts` (locale JSON loaders + `getLocale()`), `launch.ts` (site-open gate / ceremony countdown helpers, moved from `lib/launch.ts`), `locale-actions.ts` (the `setLocale` Server Action), `use-modal-dialog.ts` (shared modal-dialog behavior hook, added 2026-07-28 — see "Modal dialogs" under Homepage), `award-name-images.ts` (frozen award-name raster lookup table, added 2026-07-29 — see "Awards page" below), `profile/{profile-target,profile-view,profile-feed,profile-badges}.ts` (added 2026-07-31, later the same day as the Live Board — see "Data layer" → "Profile page" below), alongside the pre-existing `utils/supabase/{client,server}.ts`. |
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
(`utils/award-name-images.test.ts`) among them. The "Viết Kudo" modal (2026-07-30) added the next
block — component/a11y tests (`kudo-modal.test.tsx`, `kudo-modal-a11y.test.tsx`) and pure-function
suites for HTML sanitization and input validation (`utils/kudos/sanitize-kudo-html.test.ts`,
`utils/kudos/validate-kudo-input.test.ts`) among them — plus two new shims, see "Data layer" below.
The 2026-07-30 identity-model/login-domain fix (see "Data layer" → "Roster identity model") added
`utils/auth/sunner-domain.test.ts` and coverage for the callback's domain rejection path. The Kudos
Live Board (2026-07-31) added the next block — one suite per component/hook under
`app/kudos/components/*.test.tsx` and `utils/kudos/*.test.ts` (feed cursor, hero-tier thresholds,
signed-image-urls, board-realtime), plus two regression tests for the highlight-carousel crash (see
"Data layer" → "Kudos Live Board" → "Bugs found and fixed" below), added specifically to fail
without that fix and confirmed to do so. The Profile page (2026-07-31, later the same day) added the
next block — `app/profile/**/*.test.tsx` (hero, badge row, stats card, write bar, KUDOS header, the
full `ProfileScreen`) and `utils/profile/*.test.ts` (target resolution, the view read model, the
Received/Sent feed, badge slots), plus a dedicated `kudo-modal-preset-recipient.test.tsx` covering
`KudoModalContainer`'s new `presetRecipient` prop on all three of its call sites. Current total:
**709 tests across 49 files** (was 584/37 before the Profile page).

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
| Kudo modal | `app/(home)/components/kudo-modal/*` (+ `components/rich-text-editor/*`) | "Viết Kudo" submission form — MoMorph `ihQ26W78P2`, Figma node `520:11602`, added 2026-07-30. `kudo-modal.tsx` is the presentational/controlled component (no server calls); `kudo-modal-container.tsx` holds all form state, debounced recipient/mention search, and calls `actions.ts`. Opened from `home-floating-actions.tsx`'s `openKudoModal()` — the same function backs both the FAB's "Viết KUDOS" button and the Rules panel footer's "Viết KUDOS" button, and only one of the two dialogs is ever mounted at a time (two live `useModalDialog` instances would fight over focus restore on unmount). A signed-out click routes to `/login` instead of opening the modal (test case ID-1) — see "Data layer" below for why that is UX, not the security boundary. Rich text via Tiptap (`components/rich-text-editor/use-kudo-editor.ts`), `@`-mentions via `mention-suggestion.ts` / `mention-list.tsx`. |
| Ceremony countdown | `app/(home)/hero-countdown.tsx` | Client component; ticks every second toward `NEXT_PUBLIC_EVENT_AT` (epoch ms passed from the server); holds at `00:00:00` and hides once passed. |
| Toast | `components/toast.tsx` (+ `app/(home)/components/auth-error-toast.tsx`), added 2026-07-30 | First toast in this repo. `Toast` is a single transient message (no queue/store — a second caller mounts a second instance): `role="alert"`/`aria-live="assertive"` for the error tone, 8s auto-dismiss paused on hover/focus, always-visible close button. `AuthErrorToast` is the one consumer today — mounted by `app/(home)/page.tsx` only when `searchParams` (now a Promise, per Next 16) carries `?auth_error=domain`, explaining a login rejected for being outside `@sun-asterisk.com`. Strips the query param via `history.replaceState` on mount so a refresh doesn't re-fire it. |
| Awards page | `app/awards/page.tsx` + `app/awards/components/*` | Public "Hệ thống giải thưởng SAA 2025" page (MoMorph screenId `zFYDgyj_pD`, Figma node `313:8436`), added 2026-07-29, replacing the prior `ComingSoon` stub. Async Server Component: `SiteHeader` → `AwardsHero` → sticky `AwardCategoryNav` (Client Component, scroll-spy) + six `AwardCardDetail` cards → shared `KudosSection` → `SiteFooter`. Bilingual via `getAwardsMessages()`. See "Awards page" under Homepage below for the load-bearing anchor contract and scroll mechanics. |
| Kudos Live Board | `app/kudos/page.tsx` + `app/kudos/kudos-board.tsx` + `app/kudos/components/*` | Public "Sun* Kudos - Live board" (MoMorph screenId `MaZUn5xHXZ`, Figma node `2940:13431`), added 2026-07-31, **replacing the prior `ComingSoon` stub** — `app/kudos/[id]/page.tsx` (Kudo detail) is the new stub instead, see the Public stubs row below. Public to read, signed-in to interact. `app/kudos/page.tsx` is an async Server Component; `kudos-board.tsx` (client, split into `use-board-interactions.ts` to hold the 200-line rule) composes: `board-hero.tsx` + `sunner-search.tsx` (hero, write bar reusing the existing `KudoModalContainer` unchanged, Sunner search); `highlight-*.tsx` + `board-filter-dropdown.tsx` (the 5-most-hearted carousel with hashtag/department filters); `spotlight-*.tsx` (d3-cloud word cloud, split into `use-spotlight-layout.ts` + `use-canvas-pan-zoom.ts`); `kudo-post-*.tsx` + `kudo-image-gallery.tsx` + `hero-badge.tsx` (infinite-scroll feed); `board-sidebar*.tsx` + `leaderboard-list.tsx` (personal stats). Full schema/anonymity/realtime write-up: "Data layer" → "Kudos Live Board" below. |
| Public stubs | `app/kudos/[id]/page.tsx` | "Coming soon" placeholder (`app/coming-soon.tsx`) — Kudo detail page, out of scope for the Live Board. `app/kudos/page.tsx` was the stub here until 2026-07-31 — see the Kudos Live Board row above. (`app/awards/page.tsx` was the other stub here until 2026-07-29 — see the Awards page row above.) |
| Profile page | `app/profile/page.tsx` + `app/profile/{profile-screen,use-profile-interactions,actions,profile-directions}.ts(x)` + `app/profile/components/*` | Private "Profile bản thân" (MoMorph screenId `3FoIx6ALVb`, Figma node `362:5037`), added 2026-07-31 (later the same day as the Live Board), **replacing the prior auth-guarded `ComingSoon` stub**. **One route, two faces:** no `?id` renders the caller's own profile, `?id={profileId}` renders another Sunner's (where the board's `openProfile` already links). `page.tsx` re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`, which already keeps `/profile` off `PUBLIC_ROUTES`) and does every read; `profile-screen.tsx` is the client shell branching once on `view.stats !== null` between a caller-only stats card and a write-Kudo bar (`ProfileWriteBar` → `KudoModalContainer`, that Sunner pre-selected via the new `presetRecipient` prop). Reuses the board's `BoardFeedLoader`/`AllKudosSection`/hero-tier helpers for the KUDOS feed and badge row rather than reimplementing them. Full schema write-up: "Data layer" → "Profile page" below. |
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
  account menu, footer), `locales/{vi,en}/awards.json` (added 2026-07-29, loaded via
  `getAwardsMessages()`) the six award cards' quantities/prizes/notes/descriptions and the category
  nav labels, `locales/{vi,en}/kudos.json` (added 2026-07-30, loaded via `getKudosMessages()`)
  the "Viết Kudo" modal's field labels, hints, and toolbar tooltips, and
  `locales/{vi,en}/profile.json` (added 2026-07-31, loaded via `getProfileMessages()`) the profile
  page's own copy — the badge-row heading in both its first-person ("Bộ sưu tập icon của tôi") and
  neutral other-Sunner forms, the KUDOS dropdown labels, and the feed's per-direction empty states.
  The board's own bundle (`getKudosBoardMessages()`) is reused for card copy, since the profile
  feed's cards ARE the board's cards. Field *validation errors* are
  the one exception to the "JSON holds the copy" split: `utils/kudos/validate-kudo-input.ts` returns
  error **keys** (e.g. `"titleTooLong"`), not localized sentences, so the server-side validator never
  needs to know the caller's locale — the modal container looks each key up in `t.errors` to render
  it.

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
- `app/kudos/page.tsx` was a public "coming soon" stub (shared `app/coming-soon.tsx`) linked from the
  homepage's nav, CTAs, and kudos section until 2026-07-31, when it became the Kudos Live Board — see
  "Components" above and "Data layer" → "Kudos Live Board" below; `app/kudos/[id]/page.tsx` is the
  stub now. `app/profile/page.tsx` was the same stub pattern, auth-guarded, opened from the account
  menu, until 2026-07-31 (later the same day) when it became the real Profile page — see "Components"
  above and "Data layer" → "Profile page" below. `app/awards/page.tsx` was the third stub here until
  2026-07-29 — see "Awards page" below.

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

## Data layer (added 2026-07-30, "Viết Kudo" modal)

**First database schema in this repo.** Supabase had been auth-only until `feat/viet-kudo-modal` —
zero migrations existed before `supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql`.
Every table, policy, and grant below ships in that branch's four migrations plus
`supabase/seeds/{common,dev}/*.sql`.

### Tables and view

| Object | Purpose |
|---|---|
| `public.profiles` | **A Sunner roster, not a mirror of `auth.users`** (rewritten 2026-07-30 — see "Roster identity model" below): `id` is its own `uuid primary key default gen_random_uuid()`, no longer `auth.users.id`. `user_id uuid unique references auth.users(id)` is NULL until that person first signs in; `email extensions.citext not null unique` is the natural key a login links against. Also `full_name, avatar_url, department, created_at`. `full_name` falls back to the email local-part if Google supplies neither `full_name` nor `name`. Indexed with a `pg_trgm` GIN index (`profiles_full_name_trgm_idx`) because recipient autocomplete runs `ILIKE '%term%'` on every keystroke, which a btree index cannot serve. |
| `public.hashtags` | Curated-catalog-plus-free-text tag table. `slug` is a generated column (`lower(btrim(label))`, unique) — the single normalization the app and DB agree on, so "TeamWork"/"teamwork"/" TeamWork " can never become three rows. `is_official` flags the seeded catalog; `created_by` records who invented a new tag. |
| `public.kudos` | One row per Kudo: `sender_id`, `recipient_id`, `title` ("Danh hiệu"), `body_html`, `body_text` (plain-text projection, so length checks measure real content — an empty Tiptap doc serializes to `<p></p>`, not empty HTML), `is_anonymous`, `anonymous_name`. Check constraints: no self-Kudos (`kudos_no_self`), title 1–100 chars, body 1–5000 chars, anonymous name ≤50 chars and only present when `is_anonymous`. `sender_id`/`recipient_id` are `public.profiles.id` values (roster ids), not auth ids. |
| `public.kudo_hashtags`, `public.kudo_images`, `public.kudo_mentions` | Join tables. `kudo_images` also carries `position` (0–4) and `storage_path`. Both hashtags and images are additionally capped at 5 by `deferrable initially deferred` constraint triggers (`enforce_kudo_hashtag_cap`, `enforce_kudo_image_cap`) — application-layer validation isn't a constraint, since a direct PostgREST call bypasses it entirely; the triggers make the ceiling real regardless of caller. |
| `public.kudos_feed` (view) | **The only read path for Kudos.** See "The anonymity model" below. |

### Roster identity model (`profiles.id` ≠ auth id, fixed 2026-07-30)

**Bug reported:** a Sunner's first Google login left `department` empty, and recipient search then
returned nothing for them. **The reported cause was wrong, and that mattered for how this got
fixed:** `department` is display-only — it is selected and rendered but never filters a query.
Proven on a fresh local DB: backfilling `department` still returned 0 search results; removing the
recipient search's exclude-self clause instead returned 1. The real cause was that `public.profiles`
only ever contained people who had already logged in (it was keyed 1:1 on `auth.users.id`), and
recipient search excludes the caller (`utils/kudos/search-profiles.ts`, `excludeSelf: true`) — so the
very first Sunner to sign in searched a directory containing only themselves, which excludeSelf then
emptied out.

The fix (`supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql`, rewritten) makes
`public.profiles` a **roster** that can hold a colleague's row before they ever sign in:

- `id` is its own `uuid primary key default gen_random_uuid()` — no longer `auth.users.id`.
- `user_id uuid unique references auth.users(id) on delete set null` — NULL until that person first
  authenticates. A roster row with `user_id is null` is a perfectly valid Kudo recipient; that is the
  fix.
- `email extensions.citext not null unique` — the natural key a login links against. `citext` gives
  case-insensitive equality so `User@Sun-Asterisk.com` and the roster's stored casing match.
- `handle_new_user()` (the `on_auth_user_created` trigger function) now **links** an incoming Google
  login to its existing roster row by email — preserving whatever the roster already had (`department`
  in particular, since Google never supplies it) — and only **inserts** a new row when no roster row
  with that email exists yet (a genuinely new joiner, or an unseeded environment).
- New `public.current_profile_id()` (`security definer`, `stable`) is the single translation point
  from `auth.uid()` to a roster id: `select p.id from public.profiles p where p.user_id = (select
  auth.uid())`. **Every RLS policy on `kudos`/`kudo_hashtags`/`kudo_images`/`kudo_mentions`/`hashtags`,
  and `submit_kudo` itself, now compare against `current_profile_id()`, not `auth.uid()`** — those
  ids are no longer the same value. `public.profiles`' own RLS still compares `user_id = auth.uid()`
  directly (linking a roster row to its owner, not comparing roster ids), and
  `public.verify_kudo_image_paths` / the Storage SELECT policy still use `auth.uid()` directly and
  correctly so — **storage object ownership is an auth identity, Supabase Storage populates it via
  `auth.uid()` on upload, and that has nothing to do with the roster.**
- The column grant on `public.profiles` now also withholds `user_id`, for the same reason it already
  withheld `email`: `user_id` maps a roster row to an auth identity, and letting any authenticated
  caller read it would make an anonymous Kudo's sender recoverable by joining on it.

### Login domain restriction (`@sun-asterisk.com` only, added 2026-07-30)

Three independent layers, from softest to hardest:

1. **`app/login/actions.ts`** passes `hd: "sun-asterisk.com"` and `prompt: "select_account"` to
   `signInWithOAuth`'s `queryParams` — Google's account picker then offers only Sun* accounts, and
   `select_account` stops Google from silently reusing a previously-picked personal session. This is a
   **UI hint only, not a guard**: `hd` is a courtesy Google's own picker honors, not something a
   crafted request is forced through.
2. **`app/auth/callback/route.ts`** re-checks `isSunnerEmail(data.user.email)`
   (`utils/auth/sunner-domain.ts`) after the code exchange — this is the layer that actually holds. By
   the time the callback runs, Supabase has already created the `auth.users` row as part of the
   exchange, so a non-Sunner cannot be prevented from arriving; they are turned around immediately: the
   session is signed out, the just-created `auth.users` row is deleted via a new service-role client
   (`utils/supabase/admin.ts`, `createAdminClient()` + `deleteAuthUser()`, backed by the existing
   `SUPABASE_SECRET_KEY` env var), and the browser is redirected to `/?auth_error=domain` (see the
   Toast row in Components above). `deleteAuthUser` degrades gracefully when `SUPABASE_SECRET_KEY` is
   absent — it logs a warning and leaves the orphaned `auth.users` row rather than failing the
   rejection; the row still has no roster profile, so it can't reach the Kudo directory either way.
3. **`public.is_allowed_sunner_email()`** (SQL, `_%@sun-asterisk.com` — the leading underscore forces a
   non-empty local part, matching `isSunnerEmail`'s rejection of a bare `@sun-asterisk.com`) backs the
   `profiles_email_is_sunner` CHECK constraint on `public.profiles.email`, and `handle_new_user()`
   checks it directly before linking or inserting a roster row. This is the layer that holds even if
   application code is bypassed entirely — a disallowed address can never gain a roster row.

`utils/auth/sunner-domain.ts` is the shared TypeScript definition (`isSunnerEmail`,
`AUTH_ERROR_PARAM`, `AUTH_ERROR_DOMAIN`) that layers 1–2 both use. **The SQL predicate and the
TypeScript predicate were found to diverge once** — an earlier `like '%@sun-asterisk.com'` accepted a
bare `@sun-asterisk.com` with no local part, which `isSunnerEmail` correctly rejects; fixed by adding
the leading underscore so both sides refuse the same input.

### The anonymity model, and why it is shaped the way it is

A Kudo sent anonymously must not be traceable to its sender through the REST API, but the sender is
still recorded — abuse handling needs it. This is reconciled by never exposing `public.kudos` for
general reading and routing all reads through `public.kudos_feed` instead:

- `public.kudos` has **no broad select policy**. Its only select policy is
  `sender_id = auth.uid()` (an author may read their own rows). There is no `using (true)` policy —
  one would return `sender_id` for anonymous Kudos and undo the anonymity guarantee in a single
  query.
- `public.kudos_feed` is a **`security_invoker = false` (definer) view** that nulls `sender_id`,
  `sender_name`, and `sender_avatar_url` when `is_anonymous`, and surfaces `anonymous_name` instead.

**This is deliberately a definer view, not an invoker view — and that distinction is load-bearing.**
An *invoker* view runs under the querying caller's own RLS, which means it would inherit `kudos`'
author-only select policy and return nothing but the caller's own Kudos — the "feed" would be
empty for everyone except their own submissions. Masking requires the view itself to read rows the
caller cannot, which only definer semantics allow. This was actually specified wrong once (the
originating phase file called for invoker semantics) and corrected after testing against the local
stack — **if this ever gets "fixed" back to `security_invoker = true`, the feed breaks silently for
every signed-in user who isn't the sender.** Definer views bypass RLS entirely, so what keeps this
safe is narrow grants: `revoke all on public.kudos_feed from anon; grant select ... to authenticated`.

### GRANT vs RLS, and the two column-level grants

A **GRANT** decides whether a role may touch a table at all; **RLS decides which rows** it then
sees. Both are required and do different jobs — a policy with no grant fails outright
(`permission denied for table`); a grant with no RLS exposes every row. This repo's schema was
built with that distinction explicit, and it caught two live PII/de-anonymization leaks during
implementation and review:

- **`public.profiles` withholds `email` (and, since the 2026-07-30 roster rewrite, `user_id`).** The
  directory must be searchable company-wide for recipient/@-mention lookup, but the app never renders
  an address. A table-wide grant would have turned "find a colleague to thank" into "download every
  colleague's email" — confirmed live by query before the fix (any authenticated user could select
  every colleague's address). Fixed with
  `grant select (id, full_name, avatar_url, department, created_at) on public.profiles to authenticated`
  (reviewer finding **H1** — see the changelog entry below). `user_id` is withheld for the identical
  reason: it maps a roster row to an auth identity, so exposing it would let any authenticated caller
  join it back onto an anonymous Kudo's sender the same way a leaked `email` would have — see "Roster
  identity model" above.
- **`public.hashtags` withholds `created_by`.** A sender who invents a new tag while sending
  anonymously writes their uid into `hashtags.created_by`. With a table-wide grant, any
  authenticated user could join `kudos_feed → kudo_hashtags → hashtags.created_by` and recover the
  sender the feed had just finished masking — also confirmed live by query before the fix (the join
  returned the sender's uid next to a `sender_id` of `null`). Fixed with
  `grant select (id, label, slug, is_official, created_at) on public.hashtags to authenticated`.

**The general rule these two fixes established: RLS restricts rows, not columns — use column-level
privileges (`grant select (col1, col2, ...) on table to role`) to hide a column a row-level policy
cannot.** Every table reachable by a join from `kudos` has to be asked, separately, whether it
re-derives the sender — masking one column in one view does not mask the fact it encodes elsewhere.

### Storage (`kudo-images` bucket)

- Private bucket (`public: false`), 5MB limit, `image/jpeg` and `image/png` only — matched
  server-side by `KUDO_LIMITS` in `types/kudos.ts`.
- **Object paths are random** (`<uuid>/<uuid>.<ext>`) and **carry no uploader id.** The obvious
  scheme — namespacing objects under `<auth.uid()>/` — was rejected because a uid in the object
  path ends up in every signed URL, which would let anyone recover an anonymous Kudo's sender from
  its own attachment. Ownership is instead enforced through `storage.objects.owner`, which Supabase
  Storage populates with `auth.uid()` automatically on upload.
- Storage SELECT is **owner-only** (`using (bucket_id = 'kudo-images' and owner = auth.uid())`), not
  merely authenticated-only — a permissive `using (bucket_id = 'kudo-images')` policy would let any
  signed-in user walk `kudo → storage_path → owner` and unmask an anonymous sender, the same class
  of leak as the column grants above.
- **Constraint on future work:** this SELECT policy is sufficient for the write path this modal
  ships (upload, verify-ownership, clean-up-on-failure). It is **not** sufficient for a future read
  path — the Kudos Live Board and View Kudo screens (out of scope here) must serve attachments as
  **signed URLs minted server-side**, not by widening this policy to `authenticated`-only. Widening
  it would reopen the same anonymity hole the object-path scheme above was designed to close.

### Server Actions boundary (`app/(home)/components/kudo-modal/actions.ts`)

The homepage (`/`) is a public route, so `proxy.ts` does not guard it — **the action's own
`supabase.auth.getUser()` call is the only gate a request through this boundary meets.** Render-time
gating (the modal trigger redirecting a signed-out visitor to `/login`) is UX, not security: a
request can be sent directly to the Server Action without going through the UI at all.

- `sender_id` is never accepted from the client — every export derives it from `auth.uid()` via the
  authenticated session, matching the `kudos` insert policy's `sender_id = auth.uid()` check.
- The Kudo body is sanitized server-side (`utils/kudos/sanitize-kudo-html.ts`) before it is measured
  for length or persisted — the stored-XSS boundary for this feature.
- **Images upload browser → Storage directly, not through the Server Action**, because Next.js
  caps Server Action request bodies at 1MB by default — five 5MB photos could never travel through
  the action itself. The action instead receives already-uploaded storage paths and calls
  `public.verify_kudo_image_paths` (a `security invoker` SQL function) to confirm every path names
  an object *this caller* uploaded, before recording it against a Kudo — otherwise a caller could
  POST another user's object paths and attach someone else's photos to their own Kudo.

### `submit_kudo` RPC

`public.submit_kudo(...)` (`security invoker`, so the caller's own RLS still applies — a definer
function here would silently bypass the `sender_id = auth.uid()` forgery check) writes the parent
`kudos` row and its hashtag/image/mention children **as one Postgres transaction across four
tables**, all-or-nothing. It exists because a Kudo is five inserts across four tables; issuing them
as separate PostgREST calls would let a network failure between calls leave a Kudo with no
hashtags, violating the "at least 1 hashtag" rule the UI enforces but the schema can't express as a
single-table CHECK. One implementation detail worth remembering if this RPC is ever rewritten: a
data-modifying CTE's freshly-inserted row is **not** visible to a policy subquery in the same
statement, so the parent `kudos` insert must be its own statement before any child insert runs.

### New dependencies

- **Tiptap 3.29.2** — `@tiptap/react`, `@tiptap/core`, `@tiptap/pm`, `@tiptap/starter-kit`,
  `@tiptap/extension-mention`. `@tiptap/extension-link` is **deliberately not installed** —
  `StarterKit` already bundles a link mark, so a second Link extension would be a duplicate.
- `sanitize-html` — server-side HTML sanitization for the Kudo body.
- `server-only` — guards `utils/kudos/search-profiles.ts` (and other server-only modules) against
  being imported into a Client Component bundle.

### Test infrastructure update

Total is now **366 tests across 19 files** (was 169/14, see the awards-page entry above), scoped by
the same `vitest.config.ts` `include`. Two new shims support the Kudos test suite:

- `server-only` is aliased in `vitest.config.ts` to the package's own no-op build
  (`node_modules/server-only/empty.js`). Next.js never actually loads a `"use server"` module's real
  import chain in the browser (it's replaced by an action reference at build time), but Vitest has
  no equivalent transform, so rendering a client component that imports a Server Action would
  otherwise pull in the real guarded module and throw.
- `vitest.setup.ts` now exports a shared `mockRouter` (`push`/`replace`/`refresh`/etc. as `vi.fn()`s)
  from its `next/navigation` mock, so specs can assert where a component navigated — e.g. the Kudo
  trigger sending a signed-out visitor to `/login`.

### Kudos Live Board (`/kudos`, added 2026-07-31)

**This is the first read path over the anonymity-critical schema above** — everything in "The
anonymity model", "GRANT vs RLS", and "Storage" was written for a world where only an author could
read their own Kudo. Five new migrations
(`20260731104700_create_departments_catalog.sql` through
`20260731105100_broadcast_new_kudos.sql`, 9 total with the four from the modal) build a real
public-read surface on top of that without reopening what those sections closed.

**`anon` was deliberately granted read access it never had before.** The Viết Kudo plan's stance was
"signed-out visitors get nothing"; this plan's locked decision (`clarifications.md`, session
2026-07-30, MoMorph test case `71b3ef43`) reverses that for the board specifically — the board is
meant to run on a screen at the event with nobody signed in. Migration
`20260731105000_grant_public_kudos_board_reads.sql` grants `anon`: `select` on the masked
`public.kudos_feed` and `public.profile_kudos_stats` (both definer views — the grant *is* the whole
access decision, since a definer view bypasses RLS entirely); `select` on `public.departments` and
`public.kudo_hashtags`; and two column-scoped grants — `hashtags(id, label, slug, is_official,
created_at)` (never `created_by`) and `profiles(id, full_name, avatar_url, department, created_at)`
(never `email`/`user_id`). The migration's own comment spells out what stays withheld and why; read
it before touching this file.

**Anonymity survives through four documented side doors**, none touched by the grant above:

| Object | Access | Why it must stay this way |
|---|---|---|
| `public.kudos` | author-only RLS, unchanged | Carries `sender_id` unconditionally — every read still goes through `kudos_feed`. |
| `public.kudo_images` | author-only, unchanged | `storage_path` is the key into `storage.objects.owner`; a readable path is a readable sender. |
| `public.hashtags.created_by` | withheld by column grant | A sender who invents a tag while anonymous writes their id here; a table-wide grant would let anyone walk `kudos_feed → kudo_hashtags → hashtags.created_by` back to the masked sender. |
| `storage.objects.owner` | owner-only, unchanged | See "Storage" above — attachments reach the client only as server-minted signed URLs. |
| `public.kudo_hearts.weight` | withheld by column grant (new) | Would leak the admin special-day calendar by inference — see "Departments, hearts..." below. |

`public.kudos_feed` (rewritten, `20260731104900_extend_kudos_feed_and_profile_stats.sql`, now 21
columns) masks **every** sender field together in one `case when is_anonymous` per column — name,
avatar, department, and both reputation counters (`sender_kudos_received`,
`sender_distinct_senders`) — not just the name. A small department plus an exact Kudos count
fingerprints a "masked" sender just as surely as a leaked name would; the view comment calls this out
explicitly. The recipient side is never masked — a Kudo is public praise of its recipient.

**Realtime uses a masked broadcast, not a `postgres_changes` subscription on `kudos`.** A
`postgres_changes` subscription on `kudos` is a dead end two ways: the table's author-only RLS means
other subscribers would receive nothing, and widening that RLS to make it work would stream
`sender_id` for every anonymous Kudo to every connected browser. Instead
`20260731105100_broadcast_new_kudos.sql` adds a trigger that calls `realtime.send()` with a payload
of **only** `{ kudoId }`; `utils/kudos/use-board-realtime.ts` re-fetches the new row through
`kudos_feed` on receipt, so the masking the view already does is never bypassed. Heart-count changes
*do* use plain `postgres_changes` on `kudo_hearts` — safe, because a heart row names the *hearter*,
not the Kudo's sender. Confirmed live (not just read): `public.kudos` is absent from the
`supabase_realtime` publication, and `verify-anon-read-masking.sql` asserts the actual
`realtime.messages` row for an anonymous Kudo carries no key besides `kudoId`.

**Departments, hearts, and two deliberately different reputation scales.** `public.departments`
(`20260731104700_create_departments_catalog.sql`) is a ~50-code catalog, FK'd from
`profiles.department` (previously free text) so the Phòng ban filter has a fixed vocabulary.
`public.kudo_hearts` (`20260731104800_create_kudo_hearts_and_special_days.sql`) has a composite
primary key (one heart per user per Kudo), a `weight` column frozen at insert time (1 or 2, from
`public.heart_multiplier_for_today()` reading admin-only `heart_special_days`) so un-hearting claws
back exactly what was credited regardless of what day it's undone, and credits the Kudo's *sender*,
not its recipient. Two Hero/reputation displays use different denominators on purpose: the Hero badge
tiers (`utils/kudos/board-hero-tier.ts`) key on **distinct senders** (1-4/5-9/10-20/>20, per the Thể
lệ rules panel); the hoa-thị star count keys on **total Kudos received** (10/20/50, spec B.3.2). Both
render on the same card — this was a locked decision (clarifications.md), not an oversight that one
should replace the other.

**Image paths never reach a client, board included.** `utils/kudos/signed-image-urls.ts`
(`server-only`) reads storage paths from `kudo_images` *and* signs them with the service-role client
in one module — `kudos_feed` exposes `image_count` only, never `storage_path`, so there is no
path → `storage.objects.owner` → sender walk for a future change to accidentally open. This was an
open question in the original plan (whether `kudos_feed` should carry paths); the answer that shipped
is no.

**Keyset, not offset, pagination.** `utils/kudos/board-feed-cursor.ts` sorts by `(created_at desc, id
desc)` and predicates on `(created_at, id) < (cursor)` rather than an `OFFSET` — a live feed that
gains rows mid-scroll shifts every offset, which keyset pagination is immune to. `board-feed-loader`
keys itself on the active filters (discarding stale pages on a filter change) while a realtime refresh
does not remount it (preserving scroll position) — a deliberate difference from an earlier
effect-based approach that tripped React's `set-state-in-effect` lint rule.

**Deferred / out of scope, recorded so nobody assumes it exists:** Secret Box, prize grants, rank-up
tracking, and the "Mở quà" dialog have no data model and no design — the sidebar renders those rows
as `0` with the button visibly disabled. `getRecentPrizeRecipients()` returning `[]` is this
deferral, not a stub. The second sidebar leaderboard the spec names ("10 SUNNER CÓ SỰ THĂNG HẠNG MỚI
NHẤT") is not built — the design shows only one list, so only one ships. `/kudos/[id]` (Kudo detail)
ships as a `ComingSoon` stub, same pattern as the other stub routes above.

**Bugs found and fixed during tempering** (see `plans/260730-1211-kudos-live-board/evidence/browser-verification.md`
and `plans/reports/reviewer-260731-1128-kudos-live-board-final-gate.md`):

1. **Hydration mismatch on every highlight card** — `highlight-kudo-card.tsx` rendered `bodyHtml`
   inside a `<p>`; Tiptap output always contains its own `<p>`, and a `<p>` nested in a `<p>` is
   invalid HTML, so the browser's parser hoisted it out and the hydrated DOM diverged from the
   server's. Fixed to a `<div>` (matching how `kudo-post-card.tsx` already did it).
2. **Carousel crash on a filter change (HIGH, reviewer-found)** — `highlight-carousel.tsx` kept
   `currentIndex` in state with nothing to reset it when a hashtag/department filter shrank `items`
   below the current index; the card then read a field off `undefined` and threw a render-time
   `TypeError`, taking down the board. Fixed by clamping `currentIndex` during render. Two regression
   tests were added and confirmed to fail without the fix.
3. **Wheel-zoom was a silent no-op (MEDIUM, reviewer-found)** — `use-canvas-pan-zoom.ts` called
   `preventDefault()` inside a React `onWheel` handler; React registers its root `"wheel"` listener
   `{ passive: true }`, which makes `preventDefault()` there a no-op plus a console warning. Fixed
   with a native, ref-attached listener using `{ passive: false }`; re-verified afterward by
   dispatching a real wheel event and confirming `wheelDefaultPrevented: true`.

**Verified independently, not just read:** both evidence SQL scripts were re-run against a live local
DB during review — `evidence/verify-anon-read-masking.sql` (13/13 assertions) and
`evidence/verify-heart-clawback.sql` (7/7 assertions, run as the `authenticated` role with a real JWT
claim, proving the special-day credit is frozen at heart time and clawed back exactly on withdrawal
regardless of what day that happens). `anon`'s grants were also queried directly against
`information_schema` rather than re-trusted from the migration. Total test count: **584 across 37
files** (was 383/21 before this feature) — see "Test infrastructure" near the top of this doc.

### Profile page (`/profile`, added 2026-07-31, later the same day as the Kudos Live Board)

**A second read path over the same anonymity-critical schema**, and the second definer view built on
top of it (`public.kudos_feed` was the first). One new migration —
`20260731152000_create_own_sent_kudos_feed.sql` — 10 total with the four compose-modal migrations and
the five Live Board ones.

**`public.own_sent_kudos_feed` exists because `kudos_feed` cannot answer "what did I send."**
`kudos_feed` NULLs `sender_id` for an anonymous Kudo, which is correct for a public feed but makes
`.eq("sender_id", me)` silently drop the caller's own anonymous Kudos — a Sent list built that way
would under-count against `profile_kudos_stats.kudos_sent`, which reads the base table and therefore
counts them. The new view is a **definer view** (`security_invoker = false`), column-identical to
`kudos_feed` so the existing row mapper (`board-kudo-mapper.ts`) reads it unchanged, with two
deliberate differences:

- **The filter `where sender_id = public.current_profile_id()` lives inside the view, not in
  application code.** That is the actual security boundary — there is no profile-id parameter to
  pass, so one Sunner cannot ask the view for another's sent list, whatever a Server Action does or
  fails to do. `utils/profile/profile-feed.ts` additionally throws (rather than degrading to an empty
  page) if it is ever asked for `direction: "sent"` on a `profileId` other than the caller's, so a
  forged request fails loudly instead of looking like "they sent nothing."
- **Sender fields are not masked here.** Every row in this view was written by the caller, so
  `sender_id`/`sender_name`/etc. can only ever describe the person already reading it — masking would
  hide nothing and would also stop the sender from seeing that their own anonymous Kudo displays as
  anonymous, which the profile card is meant to show them.
- `anon` is explicitly revoked and `authenticated` gets select only — the same grant shape as
  `kudos_feed`. The revoke is not load-bearing today (`current_profile_id()` resolves to `null`
  without a session, so an anon read would already return zero rows), but it says the decision out
  loud rather than leaving public exposure to that accident, matching how the Live Board's own grants
  are commented.

**Why other Sunners' profiles have no Sent option at all, rather than a masked count.**
`profile_kudos_stats.kudos_sent` counts anonymous Kudos (it reads the base table), so showing
"Đã gửi (25)" next to 20 visible cards on a stranger's page would itself leak that 5 of their Kudos
were sent anonymously — masking the *cards* doesn't mask the *count* beside them. `ProfileView.counts.sent`
is therefore `null` (never `0`) on another Sunner's profile, and the page renders no Sent tab at all —
the same "close it by removing the surface" instinct the anonymity model already applies to
`hashtags.created_by` and `storage.objects.owner` (see above).

**`utils/profile/profile-view.ts` is the one place that relaxes `board-stats.ts`'s "never take a
profile id from a request" rule**, and deliberately confined to that one function. The board's
`getBoardStats()` refuses on principle to read anyone's counters but the caller's — its own docblock
calls a violation of that "a bug in the shape of a feature." The profile page genuinely needs another
Sunner's `distinct_senders`/`kudos_received` to compute *their* Hero tier and hoa-thị stars for the
header everyone sees. The relaxation holds on three grounds, all of which have to keep holding:
`profile_kudos_stats` carries counts, not identities; it is already granted to `authenticated` (and to
`anon`, for the board); and `/profile` is session-gated (absent from `PUBLIC_ROUTES`). The **stats
card** itself is not relaxed — it stays `null` for anyone but the caller, because every label on it is
second-person ("Số Kudos **bạn** nhận được").

**Reused rather than reimplemented:** the profile KUDOS feed calls the same
`utils/kudos/board-feed-cursor.ts` keyset pagination, the same `board-kudo-mapper.ts` row mapper, and
the same `signed-image-urls.ts` server-side URL signing the Live Board uses — `utils/profile/profile-feed.ts`
only decides *which view* to query (`kudos_feed` filtered by `recipient_id` for Received,
`own_sent_kudos_feed` unfiltered for Sent, since the view's own `where` is the filter) and hydrates
both through the identical pipeline. The Hero/hoa-thị badge math is the same pure `board-hero-tier.ts`
helpers the board card uses, so a person's tier can never disagree between `/kudos` and `/profile`.

**Malformed/unknown `?id` is a 404, not a 500 or a silently-wrong page.**
`utils/profile/profile-target.ts` matches `?id` against a strict UUID pattern before any query — an
unvalidated value reaching a Postgres `uuid` column raises `22P02`, and the honest answer to a
malformed id is 404, not an error surfaced to the reader. A self `?id` canonicalizes to the self view
(rather than rendering the write-bar/no-stats face of your own profile), and an array value
(`?id=a&id=b`) is refused outright rather than having its first element silently picked.

## Related docs

- `docs/features/login.md` — routes, env vars, local setup, Google-only auth design (login screen
  only). Note: as of this homepage change, that doc still describes `/todo` as the default
  post-login destination — this doc's "Auth flow" and "Route guard details" sections above are the
  current source of truth for post-login routing; `docs/features/login.md` needs a follow-up pass.
- `docs/project-changelog.md` — dated changelog entries for this feature.
- `docs/features/kudos.md` — the "Viết Kudo" modal (write path) and the Kudos Live Board (read path,
  added 2026-07-31): entry points, fields, screen sections, local setup (including seeding a demo
  Sunner roster and the board's own dev seed), evidence scripts, and open questions for the design
  owner. Cross-references the Profile page as a second consumer of `profile_kudos_stats` and of the
  new `own_sent_kudos_feed` view documented above; the Profile page itself has no standalone
  `docs/features/*.md` entry — it introduces no new env var or setup story beyond what `kudos.md`
  already covers, consistent with how the Awards page was handled (see that changelog entry).
