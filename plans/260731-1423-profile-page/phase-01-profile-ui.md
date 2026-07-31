# Phase 01 — Track A: Profile UI (presentational)

Owner: background `implementer` + `momorph-implement-design` · Parallel with phase 02 · Status: Complete

## MoMorph refs
- Profile bản thân: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/3FoIx6ALVb (screenId `3FoIx6ALVb`, Figma `362:5037`)
- Write-bar reference (other-Sunner view): https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ — item `mms_A.1_Button ghi nhận`, node `2940:13449`
- Clarifications: ./clarifications.md

## Goal
Pixel-faithful presentational components for the profile screen under `app/profile/components/`, using Figma content as mock data.

## Owns
`app/profile/components/**` and any new `public/assets/**` exports (the `mms_3_Keyvisual` banner artwork in particular — download it, do not substitute `hero-keyvisual-bg.png`).

## Out of scope
- No Supabase, no `next/navigation`, no data fetching, no `locales/**` — every string and number arrives via props.
- No compose form (the Viết Kudo modal already exists); the write bar is a `<button>` firing a callback, exactly as `board-hero.tsx` documents.
- No "Spam" chip (`mms_D.3.1_Status`) — deferred, never rendered.
- Do not rebuild what phase 02's Reuse list names: `BoardStatRow`, `BoardFilterDropdown`, `KudoPostCard`, `HeroBadge`.

## Integration contract
- `ProfileHero({ fullName, department, avatarUrl, heroTier, hoaThi })` — `mms_A`/`A.1`/`A.2`/`A.3` + `mms_3_Keyvisual`.
- `ProfileBadgeRow({ heading, badges: { slug, unlocked }[] })` — 6 slots (B2–B7); `unlocked: false` renders grey.
- `ProfileStatsCard({ stats, labels, onOpenSecretBox, secretBoxEnabled })` — `mms_B`, composed from `BoardStatRow`.
- `ProfileWriteBar({ placeholder, onWriteClick })` — occupies the stats-card slot on another Sunner's profile.
- `ProfileKudosHeader({ eyebrow, title })` — `mms_C.1` "Sun* Annual Awards 2025" + `mms_C.2` "KUDOS"; the dropdown is `BoardFilterDropdown`, supplied by phase 03.

Anchor every block with an `mm:{nodeId}` comment, as the existing board and awards components do.
