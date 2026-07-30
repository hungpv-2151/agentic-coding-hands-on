# Phase 01 — Track A: Awards Page UI (pixel-perfect)

## MoMorph refs:
- Hệ thống giải: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/zFYDgyj_pD
- Clarifications: ./clarifications.md

**Owner:** background `implementer` + `momorph-implement-design` · **Priority:** High

## Goal
Code the presentational UI of `/awards` pixel-perfect from Figma node `313:8436`:
hero keyvisual, sticky 6-item category nav, 6 award detail cards (alternating
image-left / image-right, starting image-left), two meta rows ("Số lượng giải
thưởng", "Giá trị giải thưởng"). Design is the data source — invent nothing.

## Owns
`app/awards/components/{awards-hero,award-category-nav,award-card-detail,award-meta-row}.tsx`
· new glyphs in `components/icons.tsx` · `public/assets/images/award-ring-*.png` (6 × 336×336)
· `public/assets/icons/icon-{quantity,prize,nav-target}.svg`

## Out of scope
`app/awards/page.tsx` (integration owns it) · locale JSON, `types/`, `utils/i18n.ts`
(Track B) · the Sun* Kudos block (`KudosSection` already exists) · auth/routing.

## Integration contract
All components presentational: props in, callbacks out, no data fetching, no
`@/utils/i18n` imports. Consume `AwardDetail` / `AwardsMessages` from
`types/awards.ts` (Track B lands it first). Card roots carry `id={slug}` using the
six frozen slugs in plan.md. `award-category-nav` is the only `"use client"` file
(`IntersectionObserver` scroll-spy + click-to-jump).

## Report back
Files created · component tree · exact props per component · asset filenames ·
any design value contradicting the specs CSV.

## Status: ✅ Complete (2026-07-29)

Created: `awards-hero.tsx`, `award-category-nav.tsx`, `award-card-detail.tsx`,
`award-meta-row.tsx` + 4 matching test files (`award-category-nav.test.tsx` was
extended from a pre-existing file, not created new). All presentational, no
`@/utils/i18n` imports, card roots carry `id={slug}`.

### Deviations from the plan, and why

1. **No `award-ring-*.png` rasters were made.** The plan assumed 6 new 336×336
   images; the design actually decomposes into the existing `award-bg.png`
   (ring) + existing `award-name-{slug}.png` (name graphic), composited in
   `award-card-detail.tsx`. Zero new raster assets.
2. **The 3 planned SVGs (`icon-{quantity,prize,nav-target}.svg`) were added to
   `public/` but are unreferenced at runtime** — the glyphs are inlined
   directly in `components/icons.tsx` instead, matching the 8 pre-existing
   orphaned SVGs already in that folder (tester D-3, reviewer "not
   re-litigated"). Dead files, logged as a follow-up chore, not fixed here.
3. **The sticky-nav scroll offset ended up owned by this track's file, not
   Track B's `globals.css`.** Plan had `scroll-padding-top` as a Track B/global
   concern; shipped reality is per-card `scroll-mt-[120px] lg:scroll-mt-[72px]`
   in `award-card-detail.tsx`, paired with `SPY_BAND_TOP_PX = 128` in
   `award-category-nav.tsx` (raised from an initial 96 post-review — reviewer
   H-2 — to stop the scroll-spy mis-highlighting below `lg`). See phase-02 and
   phase-03 for the full offset story.
4. Post-review nits fixed in this track's files: name-graphic `alt=""` (was
   `alt={award.title}`, duplicated the `<h2>`) and the trailing divider now
   reuses `<SectionRule />` instead of an inlined duplicate.

### Not done / left as judgment calls

- The `IntersectionObserver` in `award-category-nav.tsx` is mechanically sound
  but reviewer M-3 notes it's one mechanism more than strictly needed (a
  rAF-throttled scroll listener already covers every case it does). Left as-is;
  not a defect, a documented trade-off for late-layout-shift correctness.
- `whitespace-pre-line` capability on nav labels is unused (no title wraps to
  two lines in either locale) — reviewer L-3, cosmetic, not fixed.
