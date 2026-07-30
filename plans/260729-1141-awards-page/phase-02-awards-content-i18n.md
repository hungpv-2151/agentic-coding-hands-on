# Phase 02 — Track B: Awards Content, Types & i18n

## MoMorph refs:
- Hệ thống giải: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/zFYDgyj_pD
- Clarifications: ./clarifications.md

## Context Links

- Plan overview: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Existing i18n loader: `utils/i18n.ts` · shapes: `types/i18n.ts`, `types/awards.ts`
- Precedent for a new locale bundle: `locales/{vi,en}/home.json` + `getHomeMessages()`
- Next 16 hash-scroll offset: `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`
  (§ sticky header → `scroll-padding-top`)

## Overview

**Priority:** High · **Status:** Planned · **Owner:** orchestrator (main thread)

Build the data layer behind `/awards`: the `AwardDetail` type, a new
`locales/{vi,en}/awards.json` bundle carrying all VN copy plus its EN translation,
a `getAwardsMessages()` loader, and the sticky-header scroll offset. No component
work — Track A owns rendering.

## Key Insights

- **Anchor slugs are frozen.** `app/(home)/components/awards-section.tsx` already
  emits `href: /awards#${card.slug}`. The six slugs are `top-talent`, `top-project`,
  `top-project-leader`, `best-manager`, `signature-2025-creator`, `mvp`. Any
  divergence silently breaks the homepage deep links.
- **`types/awards.ts` already holds `AwardCard` (text-only, i18n-carried) and
  `AwardCardData` (render shape).** Extend the file with the detail shape; do not
  duplicate or fork the existing two.
- **Signature 2025 - Creator has TWO prize values** (5.000.000 VNĐ cá nhân,
  8.000.000 VNĐ tập thể). The prize field must be a *list*, not a single string,
  or that card cannot be represented.
- **MVP's description spans multiple paragraphs** in the design. The description
  field must tolerate multi-paragraph content (array of strings, or `\n`-joined
  rendered with `whitespace-pre-line` as `kudos-section.tsx` already does).
- The scroll-spy nav sits under a sticky header, so hash navigation needs
  `scroll-padding-top` on `html` — this is the documented Next 16 mechanism, not
  a workaround.

## Requirements

**Functional**
1. `getAwardsMessages()` returns `{ locale, t }` for the active `NEXT_LOCALE` cookie,
   defaulting to `vi`, exactly mirroring `getHomeMessages()`.
2. `locales/vi/awards.json` carries the design's VN copy verbatim; `locales/en/awards.json`
   carries a faithful EN translation of every string.
3. Each of the 6 awards supplies: `slug`, `title`, `description` (multi-paragraph),
   `quantity` (value + unit), and `prizes` (1..n entries, each value + optional note).
4. Section-level strings: caption "Sun* Annual Awards 2025" (corrected —
   see Post-review corrections; the plan originally said lowercase), heading
   "Hệ thống giải thưởng SAA 2025", meta labels "Số lượng giải thưởng" /
   "Giá trị giải thưởng", per-prize note "cho mỗi giải thưởng".
5. Nav labels reuse each award's `title` — no second source of truth.

**Non-functional**
- `types/i18n.ts` gains `AwardsMessages`; the JSON imports stay literal-safe so
  `tsc` catches any locale drift between `vi` and `en`.
- Files stay under 200 lines (dev rules). `awards.json` is data, exempt.

## Architecture

```
locales/vi/awards.json ─┐
locales/en/awards.json ─┴─→ utils/i18n.ts :: getAwardsMessages()
                                  │
                                  ▼
                        app/awards/page.tsx (Server Component, Phase 03)
                                  │  props
                    ┌─────────────┴──────────────┐
                    ▼                            ▼
        award-category-nav (client)      award-card-detail ×6 (server)
         IntersectionObserver               id={slug}
```

Data flows one way: cookie → loader → server page → presentational props. No
client-side fetching, no state beyond the nav's active-slug.

## Related Code Files

**Modify**
- `types/awards.ts` — add `AwardPrize`, `AwardQuantity`, `AwardDetail`
- `types/i18n.ts` — add `AwardsMessages`; import `AwardDetail`
- `utils/i18n.ts` — add `awardsMessages` record + `getAwardsMessages()`
- `app/globals.css` — add `html { scroll-padding-top: <header height> }`

**Create**
- `locales/vi/awards.json`, `locales/en/awards.json`

**Delete** — none.

## Implementation Steps

1. **Extract the authoritative copy.** For each award card node — `313:8467`
   (Top Talent), `313:8468` (Top Project), `313:8469` (Top Project Leader),
   `313:8470` (Best Manager), `313:8471` (Signature 2025 - Creator), `313:8510`
   (MVP) — pull the rendered text via `mcp__momorph__get_node`. Record title,
   full description, quantity value + unit, and every prize value + note.
   Resolve the "10 Đơn vị" vs "10 Cá nhân" discrepancy here (design wins).
2. **Write `types/awards.ts` additions** — do this FIRST and commit it, so Track A
   can code against the contract immediately:
   ```ts
   export interface AwardPrize { value: string; note?: string }
   export interface AwardQuantity { value: string; unit: string }
   export interface AwardDetail {
     slug: string;            // one of the six frozen slugs
     title: string;
     description: string[];   // one entry per paragraph
     quantity: AwardQuantity;
     prizes: AwardPrize[];    // Signature has 2
   }
   ```
3. **Add `AwardsMessages` to `types/i18n.ts`**: `{ caption, heading, quantityLabel,
   prizeLabel, awards: AwardDetail[] }`.
4. **Write `locales/vi/awards.json`** from step 1's extraction, awards in design
   order (Top Talent → Top Project → Top Project Leader → Best Manager →
   Signature 2025 - Creator → MVP).
5. **Write `locales/en/awards.json`** — translate every string; keep `slug` values
   byte-identical across both files.
6. **Extend `utils/i18n.ts`** with the `awardsMessages` record and
   `getAwardsMessages()`, following the existing loader shape exactly.
7. **Add the scroll offset** to `app/globals.css`: `html { scroll-padding-top: 72px }`
   (measure the real sticky-header height first).
8. Run `npx tsc --noEmit` — it must catch nothing.

## Todo List

- [x] Extract copy from the 6 award nodes; resolve the quantity discrepancy
- [x] `types/awards.ts` — `AWARD_SLUGS`, `AwardSlug`, `AwardPrize`, `AwardQuantity`, `AwardDetail`
- [x] `types/i18n.ts` — `AwardsMessages`
- [x] `locales/vi/awards.json` — VN copy verbatim from design
- [x] `locales/en/awards.json` — faithful EN translation, slugs identical
- [x] `utils/i18n.ts` — `awardsMessages` + `getAwardsMessages()`
- [x] `app/globals.css` — `scroll-padding-top: 72px`
- [x] `npx tsc --noEmit` clean · `eslint` clean
- [x] `utils/awards-locale-parity.test.ts` — 8 tests passing

## Status: ✅ Complete (2026-07-29)

### Deviations from the plan, and why

1. **Copy extraction used `get_node_context().character`, not `get_node`/`query_by_type`.**
   `query_by_type(TEXT)` returns each node's `itemName`, which is the stale *layer
   name* — i.e. the component master's default text. On this frame that made 4 of
   6 cards (D.2, D.3, D.4, D.6) falsely report title "Top Talent", description =
   Top Talent's, quantity "10 Đơn vị", prize "7.000.000 VNĐ". Only D.1 and D.5
   carry genuine text in their layer names. `get_node_context()` exposes a
   `character` field with the real instance override; that is the reliable source.
   Cross-checked every card against `get_design_item_image` renders.
2. **`slug` narrowing needed a cast at the loader.** TS widens string literals in
   JSON imports, so `slug` arrives as `string` and cannot satisfy `AwardSlug`.
   Rather than weakening `AwardDetail` for every consumer, the cast is confined
   to `awardsMessages` in `utils/i18n.ts` and backed by runtime assertions in
   `awards-locale-parity.test.ts`.
3. **`scroll-padding-top` is sized for the mobile nav strip, not the header.**
   `components/site-header.tsx` is `relative`, not `sticky` — so the header never
   overlaps a hash target. The 72px offset exists for the awards page's mobile
   sticky category-nav strip.

### Resolved discrepancy
Top Talent's unit is **"Cá nhân"** (design), not "Đơn vị" (specs CSV row D.1 +
test case ID-6). Design is authoritative per MoMorph rules. Best Manager and MVP
carry **no** "cho mỗi giải thưởng" note; the other four do.

### Post-review corrections (2026-07-29)

- **This file's own success-criteria text was stale.** It said the section
  caption is `"Sun* annual awards 2025"` — the shipped, design-correct value is
  `"Sun* Annual Awards 2025"` (title case), matching node `313:8454`. Reviewer
  confirmed the *code* is right and this plan doc was wrong; corrected below.
- **`scroll-padding-top: 72px`** (Implementation Step 7 / Todo) was **not**
  shipped as written. `components/site-header.tsx` is `relative`, not
  `sticky`, so a global `<html>` offset was never the right mechanism, and
  reviewer H-1 additionally found that keeping `html { scroll-behavior:
  smooth }` globally regresses every route's SPA navigation under Next 16
  (no `data-scroll-behavior` on `<html>`). Final shape: `app/globals.css`
  carries no scroll-behavior/scroll-padding rule at all (just an explanatory
  comment); the 72px/120px offsets live per-card in `award-card-detail.tsx`
  (Track A) as `scroll-mt-*`. See phase-01 and phase-03.
- **A second post-review fix landed in this track's territory:** the
  scroll-spy band constant (`award-category-nav.tsx`) was raised from 96 to
  128 to stay ≥ the largest `scroll-mt-*` value (reviewer H-2) — otherwise the
  nav mis-highlighted the previous card on any viewport below `lg`.
- **`getUser()` is now wrapped in try/catch** on `/awards` (and `/`, matching
  precedent) so a Supabase outage degrades to unauthenticated instead of a
  500 — reviewer M-1, fixed.
- Independent re-verification (reviewer, second agent re-deriving values live
  from MoMorph frame `zFYDgyj_pD`) found **zero discrepancies** between the
  shipped `locales/vi/awards.json` and the design nodes across all 6 awards'
  quantities, 8 prize entries, notes, and descriptions.

## Success Criteria

- `getAwardsMessages()` returns a fully-typed bundle for both locales.
- `vi` and `en` bundles have identical structure and identical slug ordering —
  verified by a vitest assertion, not by eye.
- All 6 awards' quantity and prize figures match the design image:
  Top Talent 10 / 7.000.000 · Top Project 02 / 15.000.000 · Top Project Leader
  03 / 7.000.000 · Best Manager 01 / 10.000.000 · Signature 01 / 5.000.000 +
  8.000.000 · MVP 01 / 15.000.000.
- `tsc` reports no errors.

## Risk Assessment

| Risk | Mitigation |
|------|-----------|
| Slug drift breaks homepage deep links | Freeze the six slugs in a test that reads them from `awards-section.tsx`'s expectations |
| Locale bundles drift apart as copy changes | `AwardsMessages` typing + a vitest structural-parity assertion between `vi` and `en` |
| Specs CSV contradicts the design image (quantity units) | Design data is authoritative per MoMorph rules; confirm via `get_node` and log the call in clarifications |
| Long VN paragraphs mis-transcribed | Pull from `get_node`, never retype from the screenshot |
| `scroll-padding-top` guessed wrong → headings hide under the header | Measure the rendered header height before setting the value |

## Security Considerations

None material. The page is public, read-only, renders no user input, performs no
auth check and touches no database. All copy is static, build-time JSON — no XSS
surface (React escapes by default; no `dangerouslySetInnerHTML`).

## Next Steps

- Step 2 (`types/awards.ts`) unblocks Track A's prop contract — land it early.
- Everything else feeds [phase-03-integration-and-tempering.md](./phase-03-integration-and-tempering.md).
