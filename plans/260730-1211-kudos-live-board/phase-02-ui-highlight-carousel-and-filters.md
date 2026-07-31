# Phase 02 — UI: HIGHLIGHT KUDOS carousel + filter dropdowns

Track A · parallel-runnable · owner: background `implementer` + `momorph-implement-design`

## MoMorph refs
- Live board: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ
- Dropdown Hashtag filter: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/JWpsISMAaM
- Dropdown Phòng ban: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/WXK5AYB_rG
- Items: `B.1`–`B.1.2` (header + filters), `B.2`–`B.5.3` (carousel, cards, arrows, "2/5" pager)
- Clarifications: [clarifications.md](./clarifications.md)

## Goal
Build the section header ("Sun* Annual Awards 2025" / "HIGHLIGHT KUDOS"), the two
single-select filter dropdowns, and the 5-card carousel — centre card prominent,
neighbours faded and non-interactive, arrows disabled at each end.

## Files owned
`app/kudos/components/highlight-section.tsx`, `highlight-carousel.tsx`,
`highlight-kudo-card.tsx`, `board-filter-dropdown.tsx`

## Integration contract
- `BoardFilterDropdown` props: `{ label, options: {value,label}[], value: string|null, onChange: (v: string|null) => void }`
  — **single**-select, click applies and closes, re-clicking the active option clears it.
  Both filters use this one component; do not fork it per filter.
- `HighlightCarousel` props: `{ items: HighlightKudo[]; onHashtagClick: (label: string) => void }`
  from `types/kudos-board.ts` (phase 06). Pager renders `${index+1}/${items.length}`.
- Empty: render "Hiện tại chưa có Kudos nào." (TC 926d92a5).
- Heart button and Copy Link are **props-driven callbacks only** here.

## Out of scope
- The compose modal's multi-select ≤5 hashtag picker (`p9zO-c4a4x`) — that already ships as
  `app/(home)/components/kudo-modal/hashtag-field.tsx`. Do NOT rebuild or refactor it.
- Fetching the filter option lists or applying filters to data (phase 07).
- Heart/copy behaviour (phase 08).
