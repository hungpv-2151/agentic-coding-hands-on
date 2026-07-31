---
title: Profile Page (/profile) — "Profile bản thân" + other-Sunner view
status: completed
work_type: feature
discipline: interactive
level: medium
branch: feat/profile-page
sdd: off
spec_waived: "Design-driven UI feature — MoMorph specs (28 items on frame 3FoIx6ALVb) are the authoritative spec source. The frame carries NO test cases; phase 03 authors them."
blockedBy: []
blocks: []
---

# Plan — Profile Page

MoMorph: [Profile bản thân](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/3FoIx6ALVb) · screenId `3FoIx6ALVb` · Figma `362:5037`
Decisions: [clarifications.md](./clarifications.md) · Design: [evidence/profile-design.png](./evidence/profile-design.png)

## Goal

Replace the `ComingSoon` stub at `app/profile/page.tsx` with the real profile screen:
keyvisual hero (avatar, name, department, Hero tier badge), a 6-slot badge collection,
a personal stats card, and a KUDOS section with a Received/Sent dropdown over an
infinite-scroll feed.

**One route, two faces.** `/profile` renders the signed-in viewer. `/profile?id={profileId}`
renders another Sunner — the board already links there (`use-board-interactions.ts:128`).
On someone else's profile the whole stats card (`mms_B_Thống kê`) is **replaced** by a
write-Kudo bar modelled on the board's `mms_A.1_Button ghi nhận` (`2940:13449`), which opens
the existing Viết Kudo modal pre-filled with that person as recipient.

## The two decisions that shape everything

1. **Sent is self-only.** `kudos_feed` masks `sender_id` for anonymous Kudos but
   `profile_kudos_stats.kudos_sent` counts them, so "Đã gửi (25)" beside 20 cards on a
   stranger's page would publish how many they sent anonymously. Other profiles therefore
   offer **Received only** — the leak is closed by removing the surface. Your own Sent list
   reads a new caller-scoped definer view and does include your anonymous Kudos.
2. **The stats card is self-only anyway**, which retires a second problem for free: every
   label is second-person ("Số Kudos **bạn** nhận được") and would read as nonsense on
   someone else's page.

## Two tracks (parallel, non-blocking)

| Track | Phase | Owner | Status |
|-------|-------|-------|--------|
| A | [phase-01-profile-ui.md](./phase-01-profile-ui.md) | background `implementer` | Complete |
| B | [phase-02-profile-read-model.md](./phase-02-profile-read-model.md) | orchestrator | Complete |
| — | [phase-03-integration-and-tempering.md](./phase-03-integration-and-tempering.md) | orchestrator + `tester` + `reviewer` | Complete |

Track A and Track B are independent — neither `blocks` the other. Phase 03 joins them.

## File ownership (no overlap)

- **Track A:** `app/profile/components/**`, new `public/assets/**` exports
- **Track B:** `types/profile.ts`, `utils/profile/**`, `locales/{vi,en}/profile.json`,
  `supabase/migrations/20260731*_create_own_sent_kudos_feed.sql`,
  `app/(home)/components/kudo-modal/kudo-modal-container.tsx` (add `presetRecipient`)
- **Phase 03:** `app/profile/page.tsx`, `app/profile/profile-screen.tsx`,
  `app/profile/use-profile-interactions.ts`, all `*.test.tsx`

## Reuse (do not rebuild)

`BoardStatRow` · `BoardFilterDropdown` (same Figma component set `186:1426` as `mms_C.3_Button`)
· `KudoPostCard` / `KudoPostPerson` / `KudoImageGallery` · `BoardFeedLoader` · `HeroBadge`
· `heroTierFor` / `hoaThiFor` · `mapKudoRow` + `KUDOS_FEED_COLUMNS` · feed cursor helpers
· the 6 `public/assets/images/badge-*.png` used by `rules-badge-grid.tsx`.

## Scope notes — shared files touched beyond the ownership list

Reusing `BoardFeedLoader` (which the Reuse list requires) meant generalising it: its
`filters` prop became a `loadPage(cursor)` callback, so `board-feed-loader.tsx`,
`kudos-board.tsx` and their tests changed. `all-kudos-section.tsx` gained optional
`eyebrow`/`title` so the profile can supply its own section header. `profile-hero.tsx`'s
keyvisual was re-cropped during the visual check — the first crop baked in the design's
own nav bar and mock avatar. `profile-directions.ts` was extracted from
`profile-screen.tsx` for the 200-line limit. `/kudos` behaviour is unchanged throughout.

## Dependencies

- Next 16 `searchParams` is a **Promise** — must be awaited (verified in
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`).
- `/profile` is already session-gated by `proxy.ts` (absent from `PUBLIC_ROUTES`).
- Secret Box stays deferred, exactly as `utils/kudos/board-stats.ts` documents.
