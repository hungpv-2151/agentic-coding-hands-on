# Phase 01 — Track A: Prelaunch UI (DONE)

MoMorph: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/8PJQswPZmU
Clarifications: ./clarifications.md

## Goal
Pixel-perfect `/prelaunch` countdown screen from the Figma design.

## Files to create
- `app/prelaunch/page.tsx` — server component (auth-guard + gate + render)
- `app/prelaunch/countdown.tsx` — client component (LED timer, auto-redirect)
- `public/prelaunch/<background>` — background asset extracted from Figma

## Contract (Track B already built these)
- `@/lib/launch` → `getLaunchStatus()`, `getLaunchAt()`, `POST_LAUNCH_PATH`, `LAUNCH_PATH`
- `@/lib/i18n/prelaunch-dictionary` → `getPrelaunchMessages()`
- `@/utils/supabase/server` → `createClient()`

### Page behaviour
1. `getUser()`; if no user → `redirect("/login")`.
2. `status = getLaunchStatus()`.
   - `"after"` → `redirect(POST_LAUNCH_PATH)`.
   - `"unset"` → render plain 403 fallback (`t.forbiddenTitle` / `t.forbiddenBody`).
   - `"before"` → render countdown, pass `launchAtMs = getLaunchAt()!.getTime()` + `t`.

### Countdown behaviour
- 2-digit zero-padded DAYS / HOURS / MINUTES; clamp negatives to `00`.
- Ticks each second; at `remaining <= 0` → `router.replace("/todo")`.

## Design facts (specs)
- Full-bleed dark background, organic multicolor pattern + dark overlay (cover, no-repeat).
- Title "Sự kiện sẽ bắt đầu sau" / "Event starts in", centered, white.
- Three LED-style two-digit blocks; uppercase white labels below.

## Success criteria
- `npx tsc --noEmit` clean; visual match to Figma; auto-redirect at zero works.

## Completion note
Delivered 2026-07-21: app/prelaunch/page.tsx + countdown.tsx + background asset. Verified: tsc clean, eslint clean, next build passes, countdown hydration resolved (suppressHydrationWarning), tester + reviewer approved.
