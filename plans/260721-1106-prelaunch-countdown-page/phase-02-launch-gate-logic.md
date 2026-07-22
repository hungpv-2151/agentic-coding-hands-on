# Phase 02 — Track B: Launch Gate Logic (DONE)

Clarifications: ./clarifications.md

## Delivered
- `lib/launch.ts` — pure `getLaunchAt()` / `getLaunchStatus()` reading
  `NEXT_PUBLIC_LAUNCH_AT`; exports `LAUNCH_PATH`, `POST_LAUNCH_PATH`.
- `lib/i18n/prelaunch-dictionary.ts` — VN/EN strings via `getPrelaunchMessages()`.
- `proxy.ts` — gate: signed-out → `/login`; signed-in + before/unset →
  `/prelaunch`; signed-in + after → normal app, `/prelaunch` & `/login` → `/todo`.
- `.env.example` + `.env.local` — documented/added `NEXT_PUBLIC_LAUNCH_AT`.

## Gate matrix
| user | status | route | result |
|------|--------|-------|--------|
| none | any | /login | render |
| none | any | other | → /login |
| yes | before/unset | /prelaunch | render (unset → 403 fallback) |
| yes | before/unset | other | → /prelaunch |
| yes | after | /prelaunch or /login | → /todo |
| yes | after | other | render |

## Completion note
Delivered 2026-07-21: lib/launch.ts, lib/i18n/prelaunch-dictionary.ts, proxy.ts gate, .env.example/.env.local. Verified: tsc clean, signed-out gate verified at runtime, gate matrix tested and working.
