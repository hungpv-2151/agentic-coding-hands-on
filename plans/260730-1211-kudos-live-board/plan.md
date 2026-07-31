---
title: Kudos Live Board — "Sun* Kudos - Live board"
status: completed
work_type: feature
discipline: interactive
level: medium
branch: feat/kudos-live-board
sdd: off
spec_waived: "Design-driven UI feature — MoMorph specs (64 items on MaZUn5xHXZ + 18 across the 3 dropdown frames) and 41 test cases are the authoritative spec source."
blockedBy: []
blocks: []
completed_date: 2026-07-31
---

# Plan — Kudos Live Board

MoMorph: [Live board](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ) · screenId `MaZUn5xHXZ` · Figma `2940:13431`
Decisions: [clarifications.md](./clarifications.md) · Design: [evidence/live-board-design.png](./evidence/live-board-design.png)

## Goal

Turn `/kudos` from a `ComingSoon` stub into the live board: hero + write bar,
a HIGHLIGHT KUDOS carousel of the five most-hearted Kudos with hashtag and
department filters, an interactive SPOTLIGHT word cloud, an infinite-scroll
ALL KUDOS feed with galleries and hearts, and a personal stats sidebar.
Public to read, signed-in to interact, Vietnamese and English.

**This plan is a read path over an anonymity-critical schema.** The Viết Kudo
plan built the write path and deliberately left `kudos` unreadable except by its
author, `kudo_images` author-only, and `anon` granted nothing — because a
careless read path unmasks anonymous senders by joining on `sender_id`,
`hashtags.created_by`, or `storage.objects.owner`. Every phase below inherits
that constraint; phase 06 and phase 08 are where it can actually be broken.

## Two tracks (parallel, non-blocking)

| Track | Phase | Owner | Status |
|-------|-------|-------|--------|
| A | [phase-01-ui-hero-and-search.md](./phase-01-ui-hero-and-search.md) | background `implementer` + `momorph-implement-design` | ✅ |
| A | [phase-02-ui-highlight-carousel-and-filters.md](./phase-02-ui-highlight-carousel-and-filters.md) | background `implementer` + `momorph-implement-design` | ✅ |
| A | [phase-03-ui-spotlight-board.md](./phase-03-ui-spotlight-board.md) | background `implementer` + `momorph-implement-design` | ✅ |
| A | [phase-04-ui-all-kudos-feed.md](./phase-04-ui-all-kudos-feed.md) | background `implementer` + `momorph-implement-design` | ✅ |
| A | [phase-05-ui-sidebar-stats.md](./phase-05-ui-sidebar-stats.md) | background `implementer` + `momorph-implement-design` | ✅ |
| B | [phase-06-schema-departments-hearts-and-anon-reads.md](./phase-06-schema-departments-hearts-and-anon-reads.md) | orchestrator | ✅ |
| B | [phase-07-data-access-and-signed-images.md](./phase-07-data-access-and-signed-images.md) | orchestrator | ✅ |
| B | [phase-08-hearts-and-realtime.md](./phase-08-hearts-and-realtime.md) | orchestrator | ✅ |
| B | [phase-09-i18n-and-route-assembly.md](./phase-09-i18n-and-route-assembly.md) | orchestrator | ✅ |
| — | [phase-10-integration-and-tempering.md](./phase-10-integration-and-tempering.md) | orchestrator + `tester` + `reviewer` | ✅ |

Track A and Track B never block each other. Track A builds presentational
components against the prop contract `types/kudos-board.ts` (phase 06) declares;
integration in phase 10 swaps mock data for real queries.
Within Track B the phases chain: 06 → 07 → 08 → 09.

## File ownership (no overlap)

| Owner | Files |
|-------|-------|
| A — 01 | `app/kudos/components/board-hero.tsx`, `sunner-search.tsx` |
| A — 02 | `app/kudos/components/highlight-*.tsx`, `board-filter-dropdown.tsx` |
| A — 03 | `app/kudos/components/spotlight-*.tsx` |
| A — 04 | `app/kudos/components/kudo-post-*.tsx`, `kudo-image-gallery.tsx`, `hero-badge.tsx` |
| A — 05 | `app/kudos/components/board-sidebar*.tsx`, `leaderboard-list.tsx` |
| B — 06 | `supabase/migrations/*`, `supabase/seeds/**`, `types/kudos-board.ts` |
| B — 07 | `utils/kudos/board-*.ts`, `utils/kudos/signed-image-urls.ts` |
| B — 08 | `app/kudos/actions.ts`, `utils/kudos/use-board-realtime.ts` |
| B — 09 | `locales/{vi,en}/kudos-board.json`, `utils/i18n.ts`, `types/i18n.ts` |
| 10 | `app/kudos/page.tsx`, `app/kudos/[id]/page.tsx`, `app/kudos/kudos-board.tsx`, all `*.test.tsx` |

## Key dependencies

- **d3-cloud 1.2.9** + `@types/d3-cloud` — Spotlight layout (locked decision). Client-only
  and non-deterministic, so the Spotlight must be a Client Component with a real
  loading state — which spec B.7 requires anyway.
- **Supabase Realtime** — must broadcast *masked* payloads. RLS on `public.kudos` is
  author-only, so a plain `postgres_changes` subscription on that table yields
  nothing for other users and would leak `sender_id` if the policy were widened.
  **Verified available:** `realtime.send(payload, event, topic, private)` exists on the
  installed Supabase (CLI 2.109.1), so the trigger-broadcast approach shipped and the
  documented polling fallback was NOT needed.
- Reuses `HERO_ART` + the Thể lệ tier thresholds, `utils/supabase/{client,server,admin}.ts`,
  `utils/use-modal-dialog.ts`, `SiteHeader`/`SiteFooter`, and the `utils/i18n.ts` bundle pattern.
- Reuses the existing `KudoModalContainer` unchanged for the write bar.

## Out of scope

- Kudo detail (`QJd9jB9PDt`), View Kudo (`onDIohs2bS`), edit (`419VXmMy6I`), admin frames.
  `/kudos/[id]` ships as a `ComingSoon` stub so navigation stays honest.
- Secret Box, prize grants, rank-up tracking and the "Mở quà" dialog — deferred per
  clarifications; the rows render as 0 with the button disabled.
- The second sidebar leaderboard ("10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT") — spec D names it,
  the design shows only one list. Ships as the single list the design shows.
- Notifications, moderation, and the iOS frames.

## Verification

`npm run lint` clean (0 errors, 0 warnings) · `npx tsc --noEmit` clean
· `npm test` — **584 tests across 37 files, all passing** (366 before this plan)
· `npx supabase db reset` applies all 9 migrations and the seeds cleanly from scratch,
with and without `SUPABASE_EXTRA_SEEDS`
· [`evidence/verify-anon-read-masking.sql`](./evidence/verify-anon-read-masking.sql) — **13
assertions**, all held: an `anon` session reads the feed but cannot recover an anonymous
sender through `kudos`, `hashtags.created_by`, `kudo_images`, `storage.objects`,
`kudo_hearts.weight`, a privileged function, or the realtime broadcast payload; the same
masking is re-asserted for a signed-in non-author
· [`evidence/verify-heart-clawback.sql`](./evidence/verify-heart-clawback.sql) — **7
assertions**, all held, run as the `authenticated` role with a real JWT claim: a
special-day heart credits 2 and returns exactly 2 even when withdrawn on an ordinary day
· [`evidence/browser-verification.md`](./evidence/browser-verification.md) — signed-out
board at 1440px, 0 console errors, filters narrowing 22 → 4 Kudos, d3-cloud settling

Outcome, deviations and the bugs tempering caught: [outcome.md](./outcome.md)
