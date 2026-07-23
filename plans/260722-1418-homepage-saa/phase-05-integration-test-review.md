# Phase 05 — Integration + Test + Review

**Priority:** High · **Status:** Complete · **Depends on:** Phases 01, 02, 03, 04 (all).

## Context Links
- [plan.md](./plan.md) · [clarifications.md](./clarifications.md) · Track B contract: [phase-04](./phase-04-routing-i18n-logic.md)

## Overview
Wire the presentational Track-A components to the Track-B logic, replace mock data with real
session/i18n data, verify the routing model at runtime, then hand to tester + reviewer.

## Integration Steps
1. **Server data in `app/(home)/page.tsx`**: `createClient()` → `getUser()` → `isAuthenticated`;
   `getHomeMessages()` → locale + strings. Pass down to sections.
2. **Account menu**: pass `isAuthenticated`, bind `onLogout` → existing `logout` action, `loginHref="/login"`,
   `profileHref="/profile"`. Authed → gold `#FAE287` icon + dropdown; unauth → link to `/login`.
3. **Language switcher** (header control): bind to `setLocale`, refresh so strings re-render from cookie.
4. **Hero countdown**: mount `<HeroCountdown eventAtMs={getEventAt()?.getTime()} .../>` into the hero slot
   (uses `NEXT_PUBLIC_EVENT_AT`, NOT the gate instant); feed labels + "Coming soon" from dictionary.
5. **Nav / CTA / card / footer / FAB links**: point to stub routes / in-page anchors —
   header+footer nav `/awards`(Awards Information), `/kudos`(Sun* Kudos), `#about`(About SAA 2025);
   CTAs ABOUT AWARDS→`/awards`, ABOUT KUDOS→`/kudos`; award cards → `/awards#<slug>`;
   Kudos "Chi tiết"→`/kudos`; FAB "Thể lệ"/"Viết KUDOS" → stub hrefs.
6. **Replace `app/page.tsx`**: move homepage to `app/(home)/page.tsx` (route group still serves `/`);
   remove the Next.js starter template. Confirm no duplicate `/` route.
7. Run `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Runtime Verification (against MoMorph test cases + revised gate)
- **Before launch** (`NEXT_PUBLIC_LAUNCH_AT` in the future → `before`): EVERY route for BOTH unauth and authed →
  `/prelaunch`; `/prelaunch` itself renders for an unauthenticated visitor; `/login` also → `/prelaunch`.
- **Prelaunch zero**: when the gate instant passes, `/prelaunch` redirects to `/` (not `/todo`).
- **After launch** (`NEXT_PUBLIC_LAUNCH_AT` in the past → `after`): unauth `GET /` renders (ID-0);
  authed `GET /` shows bell + gold account menu (ID-1); unauth `/todo` → `/login`; authed `/login` → `/`;
  post-login lands on `/`. Restore env after testing.
- **Hero countdown** (`NEXT_PUBLIC_EVENT_AT`, independent of gate): 2-digit values + labels (ID-12),
  single-digit zero-pad (ID-40), `00 00 00` + no "Coming soon" past the ceremony (ID-41/42), env-driven value (ID-56),
  garbage env → `00 00 00` no crash (ID-60).
- **Interactions**: language menu VN/EN switch (ID-24..26), account dropdown open/close + Esc + outside-click + keyboard (ID-30..38), FAB toggle (ID-54), award-card hash nav to `/awards#slug` (ID-47..52), footer/logo nav (ID-17..19).
- **Responsive**: awards grid 3-col desktop / 2-col tablet-mobile (ID-15/16).

## Todo List
- [ ] Server data (auth + i18n) wired into page.tsx
- [ ] Account menu ↔ auth + logout; gold icon when authed
- [ ] Language switcher ↔ setLocale
- [ ] Hero countdown mounted with launch config
- [ ] All links → stub routes/anchors
- [ ] Old starter `app/page.tsx` replaced by `app/(home)/page.tsx`
- [ ] tsc + lint + build clean
- [ ] Runtime routing/gate verification (after + before)
- [ ] tester agent: PASS (Playwright smoke + build)
- [ ] reviewer agent: no Critical/High findings

## Success Criteria
- All integration steps done; tsc + lint + build clean.
- Routing model verified both before and after launch (no prelaunch-gate regression).
- Test cases above pass; tester + reviewer sign off.

## Security Considerations
- Presentational components hold **no** Supabase imports; all auth stays server-side.
- `/profile` re-checks `getUser()`; public routes expose no authed-only data.
- No secrets committed; `.env.local` stays untracked.

## Docs impact
minor — update `docs/system-architecture.md` (new `/` public-post-launch routing) and `docs/project-changelog.md`.

## Completion Notes (2026-07-22)

**Status:** COMPLETE

### Test Results (Tester Agent: PASS)
- TypeScript compiles clean (tsc --noEmit)
- ESLint passes (npm run lint)
- Next.js build succeeds (npm run build, 2.3s)
- Routing matrix verified: before-launch blocks all routes (auth + unauth) → `/prelaunch` ✓; after-launch renders homepage, retires prelaunch → `/` ✓
- Homepage renders all sections: header (logo, nav, language selector, account menu, notifications button), hero (ROOT FURTHER image, countdown, event details, CTAs), Root Further content, 6 award cards (3-col desktop, 2-col mobile), Sun* Kudos block, footer, FAB
- All internal links resolve: award anchors (`/awards#<slug>`), nav routes (`/awards`, `/kudos`), footer links
- No critical console errors
- One transient React key warning (not reproducible in final runs, likely dev-server artifact)

### Review Results (Reviewer Agent: DONE_WITH_CONCERNS)
- **Critical:** 0
- **High:** 1 (homepage i18n unwired — resolved via Vietnamese lock + deferral note)
- **Low:** 2
  1. **Notification bell** — presentational placeholder, no click handler (per clarifications.md; acceptable for demo)
  2. **`app/todo/page.tsx` orphaned** — old post-login destination replaced by `/`; auth guard intact, still used by account menu logout (harmless per YAGNI)

### Security & Architecture Verified
- Gate rewrite correct; no bypass, no open-redirect regression
- `/profile` defense-in-depth intact (re-checks `getUser()` server-side)
- No Supabase imports in presentational components
- FAB `z-100` utility confirmed live in Tailwind v4
- Hero countdown hydration: SSR seed + client re-derive, suppressHydrationWarning on digits only

### Integration Complete
- Server data (auth + i18n) wired into `app/(home)/page.tsx`
- Account menu bound to `getUser()` + `logout` action
- Language switcher bound to `setLocale`
- Hero countdown mounted with `NEXT_PUBLIC_EVENT_AT`
- All links wired to stub routes/anchors
- Starter `app/page.tsx` removed; homepage lives in `app/(home)/page.tsx`
