# Phase 05 — UI: right sidebar stats + leaderboard

Track A · parallel-runnable · owner: background `implementer` + `momorph-implement-design`

## MoMorph refs
- Live board: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ
- Items: `D` (2940:13488), `D.1`–`D.1.8` (5 stat rows, divider, "Mở Secret Box"), `D.3`–`D.3.6` (prize list)
- Clarifications: [clarifications.md](./clarifications.md)

## Goal
Build the sticky sidebar: five label/value stat rows, the gold "Mở Secret Box" button,
and the "10 SUNNER NHẬN QUÀ MỚI NHẤT" list (avatar + name + prize line) with its own scroll.

## Files owned
`app/kudos/components/board-sidebar.tsx`, `board-stat-row.tsx`, `leaderboard-list.tsx`

## Integration contract
- `BoardSidebar` props: `{ stats: BoardStats; recentPrizes: PrizeRecipient[]; onOpenSecretBox: () => void; secretBoxEnabled: boolean }`
  from `types/kudos-board.ts` (phase 06).
- Per the locked decision, only three stats carry real data (Kudos received, Kudos sent,
  hearts received). The two Secret Box rows render `0` and `secretBoxEnabled` is `false`,
  so the button is **visibly disabled** — not hidden, and not wired to a dialog that
  does not exist.
- `recentPrizes` will be `[]` for now, so the list must render its documented empty state
  "Chưa có dữ liệu" (TC d662780b). Build the populated branch too — it is what makes the
  empty state provable and what a later plan fills in.
- Signed out: `stats` is null → render the rows with `—` rather than a misleading `0`.
- Sidebar scrolls independently of the feed (spec D).

## Out of scope
- The Secret Box dialog, prize grants, rank-up tracking — deferred; there is no design.
- The second leaderboard spec `D` names ("SỰ THĂNG HẠNG MỚI NHẤT") — the design shows one list.
- Computing the stats (phase 07 owns `board-stats.ts`).
