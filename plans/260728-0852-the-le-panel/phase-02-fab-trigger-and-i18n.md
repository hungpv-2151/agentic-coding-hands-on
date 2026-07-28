# Phase 02 — FAB trigger + i18n (Track B)

## Context Links

- [clarifications.md](./clarifications.md) · [plan.md](./plan.md)
- MoMorph frame node tree is the source of every Vietnamese string below.

## Overview

- **Priority:** High
- **Status:** Complete
- Carry the panel's copy through the existing i18n pipeline and turn the FAB's
  "Thể lệ" option into the panel trigger.

**Delivered:**
- `types/rules.ts` with `RulesPanelContent`, `RulesHeroTier`, `RulesBadge` interfaces
- `types/i18n.ts` extended with `rules: RulesPanelContent` in `HomeMessages`
- `locales/vi/home.json` and `locales/en/home.json` with `rules` block
- `app/(home)/components/floating-action-button.tsx` refactored: `href` → `onRulesClick` callback, removed local icon definitions in favour of shared icons

## Key Insights

- The FAB already is a client component with its own open/closed state, and it
  is mounted only on the homepage (`app/(home)/page.tsx:94`).
- "Thể lệ" was an `<a href="#">` — a dead link. It must become a `<button>`,
  because opening a panel is not navigation.
- Badge and hero-tier names live inside raster artwork, so i18n carries them as
  alt text only and both locales keep the same design casing.

## Related Code Files

Modify:
- `types/i18n.ts` — add `rules: RulesPanelContent` to `HomeMessages`
- `locales/vi/home.json` — `rules` block, Vietnamese verbatim from Figma
- `locales/en/home.json` — `rules` block, translated
- `app/(home)/components/floating-action-button.tsx` — link → button
- `app/(home)/page.tsx` — render the integration container (phase 03)

Create:
- `types/rules.ts` — `RulesPanelContent`, `RulesHeroTier`, `RulesBadge`

## Implementation Steps

1. [x] Pull the frame node tree and extract every string (3 sections, 4 hero
       tiers, 6 badges, footer labels).
2. [x] Add `types/rules.ts` and wire it into `HomeMessages`.
3. [x] Add the `rules` block to both locale bundles.
4. [x] Split the FAB's gold pill into `GoldActionLink` + `GoldActionButton`,
       share the class string, and swap "Thể lệ" onto the button.
5. [x] Replace `rulesHref` with a required `onRulesClick: () => void`.
6. [x] Wire `t.rules` through in phase 03 (completed in `home-floating-actions.tsx`).

## Success Criteria

- Switching VN⇄EN re-renders the panel copy in that language
- No dead `href="#"` left on the "Thể lệ" action
- `npx tsc --noEmit` and `npm run lint` clean after phase 03 closes the wiring

## Next Steps

Phase 03 — integration.
