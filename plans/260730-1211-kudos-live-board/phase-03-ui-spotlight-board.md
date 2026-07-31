# Phase 03 — UI: SPOTLIGHT BOARD word cloud

Track A · parallel-runnable · owner: background `implementer` + `momorph-implement-design`

## MoMorph refs
- Live board: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ
- Items: `B.6` (2940:13476 header), `B.7` (2940:14174 canvas), `B.7.1` (total), `B.7.2` (Pan/Zoom), `B.7.3` (search)
- Clarifications: [clarifications.md](./clarifications.md)

## Goal
Build the "SPOTLIGHT BOARD" header and the interactive name cloud: recipient names
sized by Kudos count, the "N KUDOS" total, search-to-highlight, hover tooltip
(name + time received), click → detail, and working pan/zoom.

## Files owned
`app/kudos/components/spotlight-section.tsx`, `spotlight-cloud.tsx`, `spotlight-tooltip.tsx`

## Integration contract
- `SpotlightCloud` props: `{ nodes: SpotlightNode[]; totalKudos: number; searchTerm: string; onNodeClick: (kudoId: string) => void }`
  from `types/kudos-board.ts` (phase 06).
- **d3-cloud is the locked layout choice** and it is client-only and non-deterministic.
  So: `"use client"`, run layout in an effect, and render the documented loading state
  until it settles (TC d035e3b8 requires loading / empty / interactive states).
  Never render a d3-cloud layout during SSR — it will hydration-mismatch.
- Pan/zoom: wrap the placed nodes in an SVG `<g>` driven by one transform
  (pointer drag to pan, wheel to zoom). The `B.7.2` button toggles the mode (TC cac4b7a3).
- Empty: documented empty state, and the total still renders.

## Out of scope
- Computing node sizes or fetching the cloud data (phase 07 owns `board-spotlight.ts`).
- The search input itself — phase 01 owns `SunnerSearch`; take `searchTerm` as a prop.
