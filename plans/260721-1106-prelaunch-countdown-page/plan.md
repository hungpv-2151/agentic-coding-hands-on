# Plan — Prelaunch Countdown Page

MoMorph: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/8PJQswPZmU
Clarifications: ./clarifications.md

## Goal
A `/prelaunch` countdown screen (pixel-perfect from Figma) plus a launch gate:
before the event, signed-in users are confined to `/prelaunch`; once the event
starts, `/prelaunch` retires and users land on `/todo`.

## Architecture
- **Single source of truth**: `NEXT_PUBLIC_LAUNCH_AT` (ISO-8601 instant).
- `lib/launch.ts`: pure `getLaunchStatus()` → `unset | before | after`, shared by
  `proxy.ts` (server gating) and the `/prelaunch` page.
- `proxy.ts`: signed-out → `/login`; signed-in + before/unset → `/prelaunch`;
  signed-in + after → normal app, `/prelaunch` & `/login` bounce to `/todo`.
- `/prelaunch` page (server): auth-guard, `after`→redirect `/todo`,
  `unset`→plain 403 fallback, else render countdown.
- Countdown (client): ticks each second, 2-digit zero-pad DAYS/HOURS/MINUTES,
  auto-redirects to `/todo` at zero.

## Phases
- [x] Phase 01 — Track A: Prelaunch UI (page + countdown + background asset) — `phase-01-prelaunch-ui.md`
- [x] Phase 02 — Track B: Launch gate logic (lib/launch, proxy, i18n, env) — `phase-02-launch-gate-logic.md`
- [x] Phase 03 — Integration + test + review + deliver

## Key dependencies
- Track A depends on Track B's `lib/launch.ts`, `lib/i18n/prelaunch-dictionary.ts`
  (both done) for the page contract. No file overlap between tracks.

## Completion note (Phase 03)
Delivered 2026-07-21: integration complete, all files merged. Verified: tsc clean, eslint clean, next build passes, countdown hydration fixed, tester + reviewer DONE_WITH_CONCERNS (no Critical/High), signed-out gate verified at runtime.
