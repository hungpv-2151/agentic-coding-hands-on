---
title: Awards Page (/awards) — "Hệ thống giải thưởng SAA 2025"
status: completed
work_type: feature
discipline: interactive
level: medium
branch: feat/awards-page
sdd: off
spec_waived: "Design-driven UI feature — MoMorph specs (23 items) + test cases (15) on frame zFYDgyj_pD are the authoritative spec source."
blockedBy: []
blocks: []
---

# Plan — Awards Page (`/awards`)

MoMorph: [Hệ thống giải](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/zFYDgyj_pD)
· screenId `zFYDgyj_pD` · Figma node `313:8436`
Decisions: [clarifications.md](./clarifications.md)

## Goal

Replace the `ComingSoon` stub at `app/awards/page.tsx` with the real
"Hệ thống giải thưởng SAA 2025" page: hero keyvisual, a sticky left category nav
(6 items, scroll-spy + click-to-jump), 6 full-detail award cards in alternating
image/content order, and the shared Sun* Kudos promo block. Bilingual VN/EN.
Stays a **public** route — no `proxy.ts` change.

## Two tracks (parallel, non-blocking)

| Track | Phase | Owner | Status |
|-------|-------|-------|--------|
| A | [phase-01-awards-page-ui.md](./phase-01-awards-page-ui.md) | background `implementer` + `momorph-implement-design` | ✅ Complete 2026-07-29 |
| B | [phase-02-awards-content-i18n.md](./phase-02-awards-content-i18n.md) | orchestrator | ✅ Complete 2026-07-29 |
| — | [phase-03-integration-and-tempering.md](./phase-03-integration-and-tempering.md) | orchestrator + `tester` + `reviewer` | ✅ Complete 2026-07-29 |

Track A and Track B are **parallel-runnable** — neither blocks the other. Track A
builds presentational components against the prop contract Track B's types declare;
integration wires the real locale bundle in.

## File ownership (no overlap)

- **Track A:** `app/awards/components/*.tsx` (award-card-detail, awards-hero,
  award-category-nav, award-meta-row), `components/icons.tsx` (new glyphs only),
  `public/assets/images/award-ring-*.png`, `public/assets/icons/icon-{quantity,prize,nav-target}.svg`
- **Track B:** `types/awards.ts`, `types/i18n.ts`, `locales/{vi,en}/awards.json`,
  `utils/i18n.ts` (`getAwardsMessages`), `app/globals.css` (`scroll-padding-top`)
- **Integration:** `app/awards/page.tsx` (rewritten), `components/kudos-section.tsx`
  (promoted from `app/(home)/components/`), `app/(home)/page.tsx` (import path only)

## Key decisions

1. **Route stays `/awards`, public.** Test cases ID-0/ID-1 (`/he-thong-giai`,
   auth-gated) are superseded — see clarifications.
2. **Anchor ids are fixed** by the homepage deep links (`/awards#${slug}`):
   `top-talent`, `top-project`, `top-project-leader`, `best-manager`,
   `signature-2025-creator`, `mvp`.
3. **Copy lives in `locales/{vi,en}/awards.json`** (per-locale-per-feature JSON,
   the established convention) — not hardcoded in components.
4. **Scroll-spy nav** via `IntersectionObserver` in one Client Component; the page
   itself stays a Server Component.
5. **`KudosSection` is promoted to `components/`** and reused, not copied.
6. **Mobile:** below `lg` the layout stacks; the nav becomes a horizontally
   scrollable sticky strip.

## Key dependencies

- Track B writes `types/awards.ts` first; Track A codes against it.
- Integration needs Track A's component tree + props before rewriting the page.
- No new npm dependencies. No database, no API, no Server Actions.

## Success criteria — actual

`tsc`/`eslint`/`next build` 0 · `vitest` **159/159 across 13 files** (tester
saw 157; +2 post-review). 15 MoMorph cases: 11 PASS, 2 SUPERSEDED (ID-0/ID-1),
1 PASS-with-deviation (ID-6), 1 PARTIAL (ID-14). `reviewer`: 2 HIGH + 3 MED +
6 LOW — both HIGHs, M-1, L-2, L-4 fixed before close (verified in source);
M-2 via comment; M-3 (redundant observer) left as a flagged judgment call.
Full ledger: phase-03.

## Deviations / follow-ups (detail in phase files)

No new `award-ring-*.png` rasters · copy pulled via `get_node_context().character`
· `scroll-padding-top` replaced by per-card `scroll-mt-*`, global smooth-scroll
removed (Next 16 regression) · `award-name-images.ts` extracted, fixed a
221×35→222×36 bug · `getUser()` try/catch on 2 pages. **Not done:** custom
`app/not-found.tsx` (ID-14) · homepage `home.json` duplicate blurb, traced to
the source Figma design not code (clarifications.md) · `lang="en"` vs `vi`
default · 11 unreferenced SVGs · minor visual gaps vs Figma · performance
unmeasured.
