# Phase 04 — UI: ALL KUDOS feed cards

Track A · parallel-runnable · owner: background `implementer` + `momorph-implement-design`

## MoMorph refs
- Live board: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ
- Items: `C.1` (header), `C.2` (list), `C.3`–`C.3.7` (card internals), `C.4`–`C.4.2` (heart + Copy Link)
- Clarifications: [clarifications.md](./clarifications.md)

## Goal
Build the "ALL KUDOS" header and the cream Kudo post card: sender → arrow → recipient
(each with avatar, name, department, Hero badge **and** hoa-thị star count), timestamp
`HH:mm - MM/DD/YYYY`, title, body clamped to 5 lines, up to 5 image thumbnails,
hashtag row clamped to one line, heart count + Copy Link.

## Files owned
`app/kudos/components/all-kudos-section.tsx`, `kudo-post-card.tsx`,
`kudo-post-person.tsx`, `kudo-image-gallery.tsx`, `hero-badge.tsx`

## Integration contract
- `KudoPostCard` props: `{ kudo: BoardKudo; onHeartToggle, onCopyLink, onHashtagClick, onImageOpen, canHeart: boolean }`
  from `types/kudos-board.ts` (phase 06).
- `hero-badge.tsx` **reuses the existing artwork map** — lift `HERO_ART` out of
  `components/rules-hero-tier-list.tsx` into this shared component and have the rules panel
  import it. Do not duplicate the paths or add new badge images.
- Per the locked decision, render **both** the Hero badge (distinct-sender tiers 1-4/5-9/10-20/>20)
  and the hoa-thị stars (10/20/50 Kudos received) with the B.3.2 tooltip text.
- Anonymous Kudos: `senderName` is null → render the anonymous label, never a fallback avatar
  that could identify anyone.
- Heart is disabled when `canHeart` is false (sender's own Kudo, or signed out — TC 63645b03).
- Empty: "Hiện tại chưa có Kudos nào." (TC 926d92a5).

## Out of scope
- The edit pencil in the design — the edit screen (`419VXmMy6I`) is out of scope; omit it.
- Infinite-scroll paging (phase 07) and heart/copy behaviour (phase 08).
- Minting image URLs — take ready-to-use `imageUrls` from props (phase 07 signs them).
