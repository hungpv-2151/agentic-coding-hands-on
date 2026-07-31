# Phase 01 — UI: board hero + write bar + Sunner search

Track A · parallel-runnable · owner: background `implementer` + `momorph-implement-design`

## MoMorph refs
- Live board: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ
- Items: `A` (2940:13437 banner), `A.1` (2940:13449 write bar), `B.7.3` (2940:14833 Sunner search)
- Clarifications: [clarifications.md](./clarifications.md)

## Goal
Build the banner ("Hệ thống ghi nhận và cảm ơn" + KUDOS logo artwork), the pill-shaped
write bar with its pencil icon, and the "Tìm kiếm profile Sunner" search field.

## Files owned
`app/kudos/components/board-hero.tsx`, `app/kudos/components/sunner-search.tsx`

## Integration contract
- `BoardHero` props: `{ title: string; onWriteClick: () => void; writePlaceholder: string; children?: ReactNode }`
  — the search field is passed as `children` so the row composes without either
  component importing the other.
- `SunnerSearch` props: `{ placeholder: string; onSearch: (term: string) => void; maxLength: number }`
- The write bar is a **button styled as an input**, not a real text field. It only opens
  the existing Kudo modal (TC 0578e8ef / b35d40c1 check placeholder + pill shape only).
  Do NOT build a second compose form.
- Search enforces `maxLength` 100 and blocks empty submit (TC 9e689933).

## Out of scope
- Wiring the modal open (phase 10 owns it) — call the `onWriteClick` prop.
- Executing the search query (phase 07); emit the term through `onSearch`.
- Header and footer — `SiteHeader`/`SiteFooter` already exist and phase 10 mounts them.
