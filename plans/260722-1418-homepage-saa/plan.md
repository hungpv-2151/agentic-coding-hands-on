---
work_type: feature
spec_waived: "Design-driven UI feature — MoMorph specs/test cases are the authoritative spec source."
blockedBy: []
blocks: []
---

# Plan — Homepage SAA (`/`)

**Discipline:** interactive · **Level:** medium · **MoMorph:** yes (4 screens) · **Branch:** feat/homepage-saa
Decisions: see [clarifications.md](./clarifications.md)

## Goal
Pixel-faithful SAA 2025 homepage at `/` (header, hero + countdown + CTAs, "Root Further"
content, 6 award cards, Sun* Kudos block, footer, floating action button, account dropdown).
`/prelaunch` sits **in front of the whole site** and blocks **everyone** until launch; once its
countdown ends it redirects to `/`, which is then the **public** landing where users log in via
the header Profile icon. Reuses the existing Supabase auth, `lib/launch.ts` gate helpers, and
`NEXT_LOCALE` i18n pattern.

## MoMorph refs (file 9ypp4enmFmdK3YAFJLIu6C)
- Homepage: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/i87tDx10uM
- Profile dropdown: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/z4sCl3_Qtk
- FAB (collapsed): https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/_hphd32jN2
- FAB (expanded): https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/Sv7DFwBw1h

## Routing model (resolved — revised)
Gate keyed on `NEXT_PUBLIC_LAUNCH_AT` (site-open). Homepage hero counts to a separate `NEXT_PUBLIC_EVENT_AT` (ceremony).
- **Before launch** (`before`/`unset`): `/prelaunch` blocks the **entire site for everyone** (auth + unauth). Every other route → `/prelaunch`. `/login` NOT reachable. `/prelaunch` renders without requiring auth. (`unset` → prelaunch's 403 config fallback.)
- **After launch** (`after`): `/prelaunch` retires → redirect to `/`. `/` (+ public stubs `/awards`, `/kudos`) render for **everyone**. `/login` reachable. Protected routes (`/profile`, `/todo`, …) bounce unauth → `/login`. Authed hitting `/login` or `/prelaunch` → `/` (`POST_LAUNCH_PATH` = `/`). Post-login lands on `/`.
- Profile icon (header, right): always visible. Unauth click → `/login`. Authed → gold `#FAE287` + dropdown (Profile / Logout).

## Two-track execution (parallel, no blocking merge)
**Track A — UI** (presentational, props/callbacks, NO Supabase imports): one phase per screen/overlay.
**Track B — Routing/logic/i18n**: proxy gate change, home dictionary, hero countdown (reuses `lib/launch`), stub routes, actions. Runs in parallel with A.
**Integration**: wire auth session → account menu + Profile-icon color, language switcher → `setLocale`, countdown → launch config, nav/FAB links → stubs. Then test + review.

## Phases
- [ ] Phase 01 — Track A: Homepage sections UI — [phase-01-homepage-ui.md](./phase-01-homepage-ui.md)
- [ ] Phase 02 — Track A: Account menu (Profile icon + dropdown) — [phase-02-account-menu-ui.md](./phase-02-account-menu-ui.md)
- [ ] Phase 03 — Track A: Floating action button (collapsed + expanded) — [phase-03-fab-ui.md](./phase-03-fab-ui.md)
- [ ] Phase 04 — Track B: Routing gate + i18n + countdown + stubs — [phase-04-routing-i18n-logic.md](./phase-04-routing-i18n-logic.md)
- [ ] Phase 05 — Integration + test + review — [phase-05-integration-test-review.md](./phase-05-integration-test-review.md)

## Key dependencies
- Track A phases (01–03) and Track B (04) are independent (no `blocks`/`blockedBy` between them). Phase 05 depends on all.
- Track A consumes Track B's `lib/i18n/home-dictionary.ts` (string keys) and the hero-countdown contract; both are defined up-front in Phase 04's contract section.
- Reuses: `utils/supabase/*`, `setLocale` (login actions), `logout` (todo actions), `getLocale` (login-dictionary).
- **Modifies behavior of the completed prelaunch/login plans** (allowed — they are shipped): `proxy.ts` (whole-site gate), `lib/launch.ts` (`POST_LAUNCH_PATH` → `/`), `app/prelaunch/page.tsx` (render for unauth), `app/prelaunch/countdown.tsx` (redirect → `/`), post-login `next` → `/`. No file overlap with in-flight plans.

## Out of scope (stubs only)
Awards Information page, Sun* Kudos detail page, Profile page, notifications backend, admin roles/DB, "Thể lệ"/"Viết KUDOS" real destinations.
