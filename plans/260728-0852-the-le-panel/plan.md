# Panel "Thể lệ" — Implementation Plan

MoMorph: [Thể lệ UPDATE](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/b1Filzi9i6)
· screenId `b1Filzi9i6` · Figma node `3204:6051`

Decisions: [clarifications.md](./clarifications.md)
Test cases: 9 uploaded to the frame — `.momorph/testcases/b1Filzi9i6-Thể lệ UPDATE.csv`

## Goal

Shared "Thể lệ" modal, opened from the homepage floating action button's
"Thể lệ" option. Footer has "Đóng" (closes) and "Viết KUDOS" (callback only —
the KUDOS form is out of scope).

## Two tracks (parallel, non-blocking)

| Track | Phase | Owner | Status |
|-------|-------|-------|--------|
| A | [phase-01-rules-panel-ui.md](./phase-01-rules-panel-ui.md) | background `implementer` | Complete |
| B | [phase-02-fab-trigger-and-i18n.md](./phase-02-fab-trigger-and-i18n.md) | orchestrator | Complete |
| — | [phase-03-integration-and-tempering.md](./phase-03-integration-and-tempering.md) | orchestrator + `tester` + `reviewer` | Complete |

## File ownership (no overlap)

- **Track A:** `components/rules-panel*.tsx`, `components/icons.tsx`, `public/assets/**`
- **Track B:** `types/rules.ts`, `types/i18n.ts`, `locales/{vi,en}/home.json`,
  `app/(home)/components/floating-action-button.tsx`, `app/(home)/page.tsx`
- **Integration:** `app/(home)/components/home-floating-actions.tsx` (new, written after A reports its props contract)

## Key dependencies

- Phase 03 needs Track A's exact `RulesPanel` props interface.
- Panel copy is carried by i18n (`t.rules`), not by the component — Track A's
  hardcoded Figma defaults get replaced at integration.
- Badge and hero-tier artwork is raster with the name baked in; the i18n `name`
  fields are alt text only.

## Out of scope

KUDOS submission form (`Viết Kudo`, Figma `520:11602`), Supabase persistence,
`/kudos` page build-out.
