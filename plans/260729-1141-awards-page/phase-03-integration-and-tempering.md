# Phase 03 — Integration, Testing & Review

## MoMorph refs:
- Hệ thống giải: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/zFYDgyj_pD
- Clarifications: ./clarifications.md

## Context Links

- [plan.md](./plan.md) · [phase-01-awards-page-ui.md](./phase-01-awards-page-ui.md) ·
  [phase-02-awards-content-i18n.md](./phase-02-awards-content-i18n.md)
- Test cases: 15 on frame `zFYDgyj_pD` (ID-0 … ID-14)
- Test harness precedent: `components/rules-panel*.test.tsx`, `vitest.config.ts`

## Overview

**Priority:** High · **Status:** ✅ Complete (2026-07-29) · **Owner:** orchestrator → `tester` → `reviewer`

Wire Track A's presentational components to Track B's locale bundle inside a
rewritten `app/awards/page.tsx`, promote `KudosSection` to shared, then temper the
result: tsc, lint, build, unit tests, and review.

## Key Insights

- `app/awards/page.tsx` currently renders `ComingSoon` and is the ONLY file both
  tracks converge on — hence it belongs to integration, not to either track.
- The page needs `SiteHeader variant="home"` + `SiteFooter`. `SiteNav` uses
  `usePathname`, so "Awards Information" highlights itself once the route renders —
  no prop plumbing needed for that.
- `KudosSection` lives under `app/(home)/components/` but is already fully
  props-driven and route-agnostic. Moving it to `components/` makes it shared and
  requires a one-line import fix in `app/(home)/page.tsx` — nothing else.
- Test cases ID-0 and ID-1 assert `/he-thong-giai` + auth-gating. Both are
  **superseded** (see clarifications) — record that verdict rather than silently
  skipping them.
- ID-13 (invalid section id) and ID-14 (failed Kudos navigation) are the only
  abnormal-path cases: the nav must no-op without a JS error on an unknown slug,
  and the Kudos CTA is a plain `<Link>` so a bad target lands on Next's 404.

## Requirements

**Functional**
1. `/awards` renders header → hero → (sticky nav + 6 award cards) → Kudos block → footer.
2. Copy follows the `NEXT_LOCALE` cookie; the header `LocaleSwitcher` re-renders the page.
3. Arriving at `/awards#best-manager` from the homepage scrolls to that card with
   the heading clear of the sticky header, and marks that nav item active.
4. Clicking a nav item smooth-scrolls to its card and moves the active state; a
   nav item for a slug with no matching card is inert and throws nothing.
5. The Kudos "Chi tiết" CTA navigates to `/kudos`.

**Non-functional**
- Every touched code file stays under 200 lines.
- No new npm dependencies.

## Architecture

```
app/awards/page.tsx  (Server Component)
  ├─ getAwardsMessages()  ← Phase 02
  ├─ getHomeMessages()    ← nav/account/footer labels (already exists)
  ├─ <SiteHeader variant="home" locale isAuthenticated accountLabels navLinks/>
  ├─ <AwardsHero/>                                    ← Phase 01
  ├─ <div class="lg:grid lg:grid-cols-[240px_1fr]">
  │    ├─ <AwardCategoryNav items={slugs+titles}/>     ← Phase 01, "use client"
  │    └─ {awards.map(a => <AwardCardDetail key={a.slug} id={a.slug} {...a}/>)}
  ├─ <KudosSection {...t.kudos}/>                      ← promoted to components/
  └─ <SiteFooter/>
```

Auth state comes from `utils/supabase/server.ts` `getUser()` for the account menu
only — it never gates rendering, because the route is public.

## Related Code Files

**Modify**
- `app/awards/page.tsx` — full rewrite, drops `ComingSoon`
- `app/(home)/page.tsx` — update the `KudosSection` import path only

**Create**
- `components/kudos-section.tsx` — moved from `app/(home)/components/kudos-section.tsx`
- `app/awards/awards-page.test.tsx` — render + locale + slug-parity tests
- `app/awards/components/award-category-nav.test.tsx` — scroll-spy + click + inert-slug

**Delete**
- `app/(home)/components/kudos-section.tsx` (moved, not copied)

Leave `app/coming-soon.tsx` in place — `/kudos` still uses it.

## Implementation Steps

1. Wait for Track A's report (component tree + exact props) and Track B's locale bundle.
2. `git mv app/(home)/components/kudos-section.tsx components/kudos-section.tsx`;
   fix the import in `app/(home)/page.tsx`; verify `IconArrowUpRight` and
   `@/styles/fonts` imports still resolve from the new location.
3. Rewrite `app/awards/page.tsx` per the architecture sketch above. Read auth state
   for the account menu; do NOT add any redirect.
4. Confirm the six card `id`s exactly equal the slugs the homepage links to.
5. `npx tsc --noEmit` → `npx eslint` → `npm run build`. Fix every error; no suppressions.
6. Manual pass with Playwright MCP at 1440px and 390px: hash arrival from the
   homepage, nav click, manual-scroll spy, locale switch, Kudos CTA.
7. Hand to `tester`, then to `reviewer`. Loop on findings until both are clean.

## Todo List

- [x] Collect Track A report + Track B bundle
- [x] `git mv` KudosSection → `components/`; fix homepage import
- [x] Rewrite `app/awards/page.tsx`
- [x] Verify the 6 anchor ids against the homepage deep links
- [x] `tsc` → `eslint` → `next build` all clean
- [x] Write `awards-page.test.tsx` + `award-category-nav.test.tsx` (plus 4 more
      test files that came out of the work: `awards-hero`, `award-meta-row`,
      `award-card-detail`, `award-name-images`, `kudos-section` — see phase-01)
- [x] Playwright pass at 1440px and 390px
- [x] `tester` green (159/159, tsc/eslint/build 0) · `reviewer` 0 critical, but
      **2 HIGH + 3 MED were raised and had to be fixed before close** — not a
      clean first pass. See "Reviewer findings — resolution" below.
- [x] Map all 15 test cases to a verdict (pass / superseded / partial)
- [ ] Update `docs/project-changelog.md` + `docs/system-architecture.md` — NOT
      done by this agent (out of file-ownership scope; a `doc-writer` agent is
      handling `docs/` concurrently per this reconciliation's instructions)

## Test-case coverage map — actual verdicts (2026-07-29)

| TC | Verdict | Note |
|----|---------|------|
| ID-0 | **SUPERSEDED** | Asserts `/he-thong-giai`; route is locked to `/awards`, public |
| ID-1 | **SUPERSEDED** | Asserts login-redirect; route is genuinely public — `proxy.ts` `PUBLIC_ROUTES` includes `/awards`, anon curl → 200 |
| ID-2 | **PASS** | Header nav → `/awards`, `aria-current="page"` correct |
| ID-3 | **PASS** | DOM order header→hero→nav+cards→Kudos→footer; nav sticky, measured |
| ID-4 | **PASS** | Caption/heading casing settled against design node `313:8454`; test-case's lowercase wording is the deviation, not the code |
| ID-5 | **PASS** | Nav labels == award titles, frozen `AWARD_SLUGS` order |
| ID-6 | **PASS, documented deviation** | Top Talent unit is "Cá nhân" not test case's "Đơn vị" — design node wins per MoMorph rule, logged in clarifications.md |
| ID-7 | **PASS** | All 6 rings measured 336×336 |
| ID-8 | **PASS** | Kudos banner content present, `whitespace-pre-line` pinned |
| ID-9 | **PASS** (after fix) | Nav click lands card at 72–73px, one active item. Reviewer H-2 found this broke below `lg` (mismatched scroll-mt vs spy band) — fixed by raising `SPY_BAND_TOP_PX` to 128 |
| ID-10 | **PASS** | Hover highlight measured, gold `rgb(255,234,158)` |
| ID-11 | **PASS** (after fix) | `activeCount === 1` across all clicks — same H-2 fix as ID-9 applied here |
| ID-12 | **PASS**, destination is a stub | `/kudos` renders "Coming soon" — per-plan scope, not a defect |
| ID-13 | **PASS** | Unknown slug: nav inert, no throw, no console error |
| ID-14 | **PARTIAL** | No custom `app/not-found.tsx` exists; `/awards/nope` hits Next's stock 404. Out of scope for this branch — logged as a follow-up |

**Tally: 11 PASS (2 required a post-review fix) · 2 SUPERSEDED · 1 PASS-with-documented-deviation · 1 PARTIAL.**

## Reviewer findings — resolution (2026-07-29)

Reviewer report: [reviewer-260729-1559-awards-page.md](../reports/reviewer-260729-1559-awards-page.md).
2 HIGH, 3 MEDIUM, 6 LOW. Verified in current source:

| ID | Sev | Finding | Resolved? |
|----|-----|---------|-----------|
| H-1 | HIGH | Global `scroll-behavior: smooth` regresses SPA nav site-wide (Next 16, no `data-scroll-behavior`) | **Fixed** — removed the global rule entirely rather than adding the attribute; `app/globals.css` now carries only an explanatory comment |
| H-2 | HIGH | Scroll-spy highlights wrong card below `lg` (`SPY_BAND_TOP_PX=96` < mobile `scroll-mt-120`) | **Fixed** — raised to 128, with an invariant comment |
| M-1 | MED | Unguarded `getUser()` can 500 a public page on auth outage | **Fixed** — try/catch on `/awards` and, matching precedent, on `/` too |
| M-2 | MED | Stale comment claims `scroll-padding-top` mechanism that isn't used | **Fixed** — comment now states the real `scroll-mt-*` + invariant mechanism |
| M-3 | MED | `IntersectionObserver` is one mechanism more than strictly needed | **Not fixed** — reviewer's own read: "not a defect, your call"; left as a documented judgment call (phase-01) |
| L-1 | LOW | `docs/` not updated | **Out of scope for this agent** — a `doc-writer` agent owns `docs/` concurrently |
| L-2 | LOW | Name-graphic `alt` duplicates the `<h2>` | **Fixed** — `alt=""` |
| L-3 | LOW | `whitespace-pre-line` capability unused | **Not fixed** — cosmetic, no title wraps in either locale |
| L-4 | LOW | Trailing divider bypasses the `SectionRule` helper | **Fixed** — now uses `<SectionRule />` |
| L-5 | LOW | `<html lang="en">` with `vi` default content | **Not fixed** — pre-existing, needs layout to read the locale cookie; logged as a follow-up |
| L-6 | LOW | Vietnamese default prop values, unreachable in prod | **Not fixed** — accepted convention, matches rest of codebase |

Nothing blocks merge per the reviewer's own close-out ("Nothing here blocks a
merge except H-1"), and H-1 is now resolved.

## Success Criteria — actual

- `tsc` 0 · `eslint .` 0 · `next build` 0 · `vitest` **159/159 across 13 files** ✓
- All 15 test cases carry an explicit verdict (11 pass, 2 superseded, 1
  pass-with-deviation, 1 partial); see coverage map above ✓
- `/awards#<slug>` works from the homepage for all six awards — pinned by 4
  independent assertions (reviewer) ✓
- `reviewer` reported 2 HIGH + 3 MED, **not** a clean 0/0 first pass — both
  HIGHs and M-1 were fixed before this reconciliation; see resolution table
  above. Criterion is met now, was not met at the point of first review.
- Docs updated per `.claude/rules/documentation-management.md` — **pending**,
  owned by a concurrent `doc-writer` agent, not by this phase.

## Risk Assessment

| Risk | Mitigation |
|------|-----------|
| Track A props don't match Track B types | Track B lands `types/awards.ts` first; Track A codes against it, not against guesses |
| `KudosSection` move breaks the homepage | Single import site; `tsc` + build catch it immediately |
| `IntersectionObserver` absent in jsdom | Stub it in `vitest.setup.ts` (existing setup file already stubs browser APIs) |
| Sticky-header offset wrong → heading clipped on hash arrival | Measure the real header height; verify visually at both breakpoints |
| Scroll-spy fights click-to-jump (active flickers mid-scroll) | Suppress observer updates while a programmatic scroll is in flight |

## Security Considerations

- Route stays public — intentional, per the locked routing model. Confirm `/awards`
  remains in `proxy.ts` `PUBLIC_ROUTES` and that no code path added a redirect.
- Auth state is read only to pick the account-menu icon; it must never be used to
  hide or reveal award content.
- No user input, no forms, no Server Actions, no `dangerouslySetInnerHTML`.

## Next Steps

- Then: `/tkm:write-journal` for the session record.
- Follow-on (out of scope): the real `/kudos` detail page, still a `ComingSoon` stub.
