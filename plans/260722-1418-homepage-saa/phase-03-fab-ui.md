# Phase 03 — Track A: Floating Action Button

**Track:** A (UI) · **Priority:** Medium · **Status:** Not started · **Parallel-safe:** no blocks to/from Track B.

## MoMorph refs
- FAB collapsed: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/_hphd32jN2
- FAB expanded: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/Sv7DFwBw1h
- Clarifications: ./clarifications.md

## Goal
Code the fixed bottom-right floating action button from Figma using `momorph-implement-design`.
Collapsed = yellow pill (pencil `/` Sun* icons). Expanded = two buttons ("Thể lệ", "Viết KUDOS")
+ red close (X). Presentational; toggles its own open/closed state. Fixed position, above page content.

## Owns (files)
- `app/(home)/components/floating-action-button.tsx` (client — open/close toggle)
- FAB icon assets → `public/home/`

## Out of scope
Real destinations for "Thể lệ" / "Viết KUDOS" (stub hrefs wired in Phase 05).

## Integration contract (consumed in Phase 05)
- `<FloatingActionButton labels={t.fab} rulesHref="..." writeKudosHref="..." />` (hrefs → stub routes/anchors).
