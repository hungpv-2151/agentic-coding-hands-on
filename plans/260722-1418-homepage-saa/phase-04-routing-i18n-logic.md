# Phase 04 — Track B: Routing Gate + i18n + Countdown + Stubs

**Track:** B (backend/logic) · **Priority:** High · **Status:** Complete · **Parallel-safe:** no blocks to/from Track A.

## Context Links
- [plan.md](./plan.md) · [clarifications.md](./clarifications.md)
- Reuses: `lib/launch.ts`, `proxy.ts`, `app/prelaunch/{page,countdown}.tsx`, `app/login/actions.ts` (`setLocale`, `signInWithGoogle`),
  `app/todo/actions.ts` (`logout`), `lib/i18n/login-dictionary.ts` (`getLocale`, `Locale`, `LOCALE_COOKIE`).

## Overview
All non-UI logic for the new gate model + homepage support: `/prelaunch` becomes a whole-site
blocker (everyone, before launch), retiring to `/` afterward; `/` + public stubs open to everyone
post-launch; `/login` reachable only post-launch. Adds the home i18n dictionary and the hero
countdown (its own `NEXT_PUBLIC_EVENT_AT` instant). No UI styling — Track A owns visuals.

## Key Insights (revised gate)
- **Before launch, `/prelaunch` blocks EVERYONE** (auth + unauth), not just signed-in users. This changes
  the current gate, where signed-out → `/login`. Now signed-out → `/prelaunch` too; `/login` is unreachable.
- `/prelaunch/page.tsx` currently assumes an authenticated user — it must render for **unauthenticated**
  visitors as well (relax its auth guard).
- **Two instants**: `NEXT_PUBLIC_LAUNCH_AT` drives the gate (`getLaunchStatus`); `NEXT_PUBLIC_EVENT_AT`
  drives the homepage hero countdown only. Keep them independent.
- Hero countdown: DAYS/HOURS/MINUTES only (no seconds), **no redirect** at zero (homepage stays), hides
  "Coming soon" and holds `00 00 00`. Zero-pad min 2 digits. Invalid/missing `NEXT_PUBLIC_EVENT_AT` → `00 00 00`, no crash.
- `POST_LAUNCH_PATH` changes `/todo` → `/`; the prelaunch countdown redirect target follows it.

## Requirements
### Functional
1. **`lib/launch.ts`**: change `POST_LAUNCH_PATH` from `/todo` to `/`. Add `getEventAt()` reading
   `NEXT_PUBLIC_EVENT_AT` (same null-safe parse as `getLaunchAt`). Keep `getLaunchStatus` unchanged.
2. **Proxy gate rewrite** (`proxy.ts`), keyed on `getLaunchStatus()`:
   - `before` / `unset`: if `pathname` is `/prelaunch` → render; **all other routes (auth + unauth) → `/prelaunch`**.
     (No `/login` special-case here — it also redirects to `/prelaunch`.)
   - `after`: `/prelaunch` → redirect `/` (`POST_LAUNCH_PATH`). `/login` for an authed user → `/`. Public
     routes (`/`, `/awards`, `/kudos`) render for everyone. All other routes require auth → unauth → `/login`.
   - Keep the existing `getUser()` session-refresh call and cookie-preserving redirect helper.
3. **`app/prelaunch/page.tsx`**: remove/relax the auth guard so unauthenticated users render the countdown.
   Keep the `unset` → 403 config fallback. Countdown still redirects at zero — now to `/` (via `POST_LAUNCH_PATH`).
4. **`app/prelaunch/countdown.tsx`**: change the hard-coded `router.replace("/todo")` → `POST_LAUNCH_PATH` (`/`).
5. **Home dictionary** (`lib/i18n/home-dictionary.ts`): VN/EN bundles for every homepage string
   (nav, hero title/coming-soon/countdown labels, event info, CTA labels, "Root Further" body + quote,
   awards header + 6 card titles/descriptions, Sun* Kudos block, footer links + copyright, account
   menu labels, FAB labels). Export `getHomeMessages()` mirroring `getLoginMessages()`. Reuse the shared
   `Locale`/`LOCALE_COOKIE`/`getLocale` from `login-dictionary.ts` (DRY — do not redefine the cookie).
6. **Hero countdown** (`app/(home)/hero-countdown.tsx`, client): props `eventAtMs`, `labels`
   (days/hours/minutes), `comingSoonLabel`. Ticks every second; hides "Coming soon" once `remaining<=0`;
   holds `00`; **no redirect**. Adapt `toTimeParts`/`padMin2`/`DigitBox` from `prelaunch/countdown.tsx`.
   `suppressHydrationWarning` on digit text (SSR/CSR clock skew).
7. **Stub routes**: `app/awards/page.tsx`, `app/kudos/page.tsx` (public post-launch),
   `app/profile/page.tsx` (auth-required — re-check `getUser()`, redirect `/login` if absent).
   Minimal "coming soon" placeholder using the home dictionary.
8. **Post-login destination**: change login OAuth `next=/todo` → `next=/` so users return to the homepage
   (`app/login/actions.ts`; verify `app/auth/callback/route.ts` honors it and still validates `next`).

### Non-functional
- Files < 200 lines each; kebab-case; `@/` alias; TypeScript strict + eslint clean.
- `.env.example`: add `NEXT_PUBLIC_EVENT_AT` (ceremony instant) and update the gate comment to describe the
  whole-site block + redirect-to-`/` behavior.

## Related Code Files
- **Modify:** `proxy.ts`, `lib/launch.ts`, `app/prelaunch/page.tsx`, `app/prelaunch/countdown.tsx`,
  `app/login/actions.ts`, `.env.example`
- **Create:** `lib/i18n/home-dictionary.ts`, `app/(home)/hero-countdown.tsx`,
  `app/awards/page.tsx`, `app/kudos/page.tsx`, `app/profile/page.tsx`, (optional) `app/(home)/actions.ts`
- **Read for context:** `app/auth/callback/route.ts`, `lib/i18n/login-dictionary.ts`

## Implementation Steps
1. `lib/launch.ts`: `POST_LAUNCH_PATH="/"`, add `getEventAt()`.
2. Rewrite `proxy.ts` branches per Req 2 (define `PUBLIC_ROUTES=["/","/awards","/kudos"]`, root-safe matcher).
3. Relax `app/prelaunch/page.tsx` auth guard; point countdown redirect to `POST_LAUNCH_PATH`.
4. Author `home-dictionary.ts` (VN default; copy from MoMorph specs verbatim where given).
5. Build `hero-countdown.tsx` (D/H/M, coming-soon toggle, no redirect, `EVENT_AT` fallback).
6. Add stub routes; update login `next`; `.env.example`.
7. Run `npx tsc --noEmit` + `npm run lint`.

## Todo List
- [ ] lib/launch.ts: POST_LAUNCH_PATH="/", getEventAt()
- [ ] proxy.ts: prelaunch blocks all before launch; public `/`+stubs after; /login post-launch only
- [ ] app/prelaunch: render for unauth; countdown redirect → `/`
- [ ] lib/i18n/home-dictionary.ts (VN/EN) + getHomeMessages()
- [ ] app/(home)/hero-countdown.tsx (EVENT_AT, D/H/M, no redirect, zero-hold, fallback)
- [ ] Stub routes /awards, /kudos (public), /profile (auth-guarded)
- [ ] login next → `/`; .env.example adds NEXT_PUBLIC_EVENT_AT; tsc + lint clean

## Success Criteria
- Before launch: EVERY route (incl. `/`, `/login`) for auth AND unauth → `/prelaunch`; `/prelaunch` renders for unauth.
- At zero on `/prelaunch`: redirects to `/`.
- After launch: unauth `GET /` renders; `GET /todo` unauth → `/login`; authed `GET /login` → `/`.
- Hero countdown shows remaining time to `NEXT_PUBLIC_EVENT_AT`; single digits zero-padded; `00 00 00` + no "Coming soon" past the ceremony; garbage env → `00 00 00`, no crash.
- tsc + eslint clean.

## Risk Assessment
- **Breaking the existing prelaunch/login flows** (shipped). Mitigation: exhaustively verify all gate states in Phase 05 (before + after, auth + unauth).
- **Confusing the two instants.** Mitigation: gate imports only `getLaunchStatus`; hero imports only `getEventAt`.
- **Duplicating time/cookie logic.** Mitigation: import from `lib/launch.ts` + `login-dictionary.ts`.

## Security Considerations
- `/profile` re-checks `getUser()` server-side (defense in depth) even though the proxy guards it.
- `/auth/callback` must keep validating `next` (open-redirect guard) after changing the default to `/`.
- Public routes leak no authed-only data; homepage server data branches on `isAuthenticated` for presentational flags only.

## Next Steps
Feeds Phase 05 (integration): dictionary keys, hero-countdown contract, stub hrefs, and the full gate matrix to verify.

## Completion Notes (2026-07-22)

**Status:** COMPLETE

- `lib/launch.ts`: `POST_LAUNCH_PATH="/"`; `getEventAt()` added
- `proxy.ts` rewritten: before/unset → all routes (auth + unauth) → `/prelaunch`; after → prelaunch retires to `/`, public routes (`/`, `/awards`, `/kudos`) open to all, protected routes guarded
- `app/prelaunch/page.tsx` relaxed auth guard; countdown redirect points to `POST_LAUNCH_PATH` (`/`)
- `lib/i18n/home-dictionary.ts` authored bilingual (VN + EN) per spec; contains full hero/awards/kudos/footer translations
- `app/(home)/hero-countdown.tsx` implemented: days/hours/minutes (2-digit zero-padded), "Coming soon" toggle, no redirect at zero, fallback to `00 00 00` for missing `NEXT_PUBLIC_EVENT_AT`
- Stub routes added (`/awards`, `/kudos`, `/profile`); login `next` changed to `/`; `.env.example` updated with `NEXT_PUBLIC_EVENT_AT`
- tsc + eslint + build all green

**Design Decision:** Home dictionary is authored fully bilingual per plan, but only `hero.comingSoon`, countdown labels, account menu, and FAB labels are wired into `app/(home)/page.tsx`. Remaining sections (`RootFurtherContent`, `AwardsSection`, `KudosSection`, `SiteFooter`) render hardcoded Vietnamese. This was decided after discovering award titles are text-in-image (VN only) and "Root Further" copy has no English original in Figma. **Full homepage i18n wiring deferred to follow-up** once editorial provides complete EN copy for all sections.
