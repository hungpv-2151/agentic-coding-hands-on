# Phase 07 — Data access: feed, highlights, spotlight, stats, signed images

Track B · owner: orchestrator · depends on phase 06 · chains into phase 08

## Context Links
- Plan: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Phase 06 defines every view and type this phase reads: [phase-06](./phase-06-schema-departments-hearts-and-anon-reads.md)
- Prior art to follow: `utils/kudos/search-profiles.ts`, `utils/kudos/upload-kudo-images.ts`,
  `utils/supabase/{server,admin}.ts`

## Overview
**Priority:** High. **Status:** not started.
Every read the board performs, as small server-side modules with no React in them.

## Key Insights
1. **Image URLs must be minted server-side with the service role.** `kudo_images` RLS is
   author-only and the storage migration explicitly says the read path "must serve
   attachments as signed URLs minted server-side with the service role, NOT by widening
   this policy." Honor that literally.
2. **`createAdminClient()` returns `null` when the key is absent** — that is deliberate, and
   this phase must degrade the same way: a card with no image URLs, never a thrown page.
3. **Offset pagination will visibly duplicate cards on a live board.** New Kudos arrive
   while the reader scrolls, shifting every offset. Use keyset pagination on
   `(created_at desc, id desc)` — the existing `kudos_recipient_created_idx` does not cover
   a global feed order, so add the covering index here if phase 06 has not.
4. **Filters apply to the whole page** (spec B.1, B.4.3): choosing a hashtag or department
   re-filters *both* HIGHLIGHT and ALL KUDOS and resets the carousel to page 1.
   One filter state, read by both queries.
5. The Spotlight node's tooltip needs "name + time received", so the cloud query returns
   the most recent Kudo per recipient, not just a count.

## Requirements
**Functional**
- `getBoardFeed({ hashtag, department, cursor, limit })` → keyset page of `BoardKudo`.
- `getHighlightKudos({ hashtag, department })` → top 5 by `heart_count`, ties broken by
  `created_at desc` so the order is stable between requests.
- `getSpotlightNodes({ hashtag, department })` → `{ nodes, totalKudos }`, node weight =
  Kudos received, plus the newest Kudo id and timestamp per recipient.
- `getBoardStats()` → the signed-in user's `BoardStats`, or `null` when signed out.
- `getFilterOptions()` → hashtag list (official first) + department catalog.
- `signKudoImageUrls(paths)` → signed URLs, batched, with a sane TTL.
- `searchSunners(term)` → reuse `utils/kudos/search-profiles.ts`; do not write a second one.

**Non-functional**
- All modules `import "server-only"` where they touch the admin client.
- One round trip per section per render; no N+1 over cards for images.
- Every query wrapped so a Supabase outage degrades a section, not the page
  (the `/awards` page's guarded `getUser()` is the pattern to copy).

## Architecture
```
app/kudos/page.tsx (Server Component)
   ├─ getFilterOptions() ──► departments + hashtags        (anon-readable)
   ├─ getHighlightKudos() ─┐
   ├─ getBoardFeed() ──────┼─► public.kudos_feed           (masked, anon-readable)
   ├─ getSpotlightNodes() ─┘
   ├─ getBoardStats() ────────► profile_kudos_stats + kudos (session only)
   └─ signKudoImageUrls() ────► service-role client → storage signed URLs
```

## Related Code Files
**Create** — `utils/kudos/board-feed.ts`, `board-highlights.ts`, `board-spotlight.ts`,
`board-stats.ts`, `board-filters.ts`, `signed-image-urls.ts`, and a
`board-hero-tier.ts` deriving Hero tier + hoa-thị stars from the stats view using the
constants phase 06 published.
**Modify** — none. `search-profiles.ts` is reused as-is.

## Implementation Steps
1. `signed-image-urls.ts`: `import "server-only"`, take `string[]`, call
   `createAdminClient()`; on `null` log once and return `[]`. Use
   `storage.from(KUDO_IMAGE_BUCKET).createSignedUrls(paths, ttl)` — the batch form, so a
   card with five images costs one call. TTL ~1 hour; note in a comment that the URL
   outliving the page render is acceptable because the path carries no identity.
2. `board-feed.ts`: select from `kudos_feed`, apply `hashtag_labels @> array[...]` and
   `recipient_department = ...` filters, order `created_at desc, id desc`, `limit + 1` to
   detect a next page, and return `{ items, nextCursor }`. Collect every page's image
   paths **once** and sign them in a single call, then attach.
   Images live in `kudo_images`, which `anon` cannot read — so read the paths through a
   definer helper or expose an aggregated `image_paths` column on `kudos_feed` in phase 06.
   **Decide this in phase 06 and keep the base-table policy untouched either way.**
3. `board-highlights.ts`: same filters, `order by heart_count desc, created_at desc`,
   `limit 5`. Share the row→`BoardKudo` mapper with `board-feed.ts`; do not duplicate it.
4. `board-spotlight.ts`: group by recipient, return name, count, newest Kudo id + timestamp,
   plus the overall total for the "N KUDOS" label. Cap the node count (e.g. 300) and
   `log` that a cap was applied — a silent truncation reads as complete data.
5. `board-stats.ts`: resolve `current_profile_id` from the session; return `null` when
   there is none. Read `profile_kudos_stats` for the caller only. Secret Box counts are
   `0` with a comment pointing at the deferral decision.
6. `board-filters.ts`: departments ordered by `sort_order`; hashtags official-first then
   alphabetical.
7. `board-hero-tier.ts`: pure functions — `heroTierFor(distinctSenders)` and
   `hoaThiFor(kudosReceived)`. Pure so they are unit-testable without a database, and used
   by both the feed mapper and the sidebar.
8. Unit-test the pure pieces (mapper, tier, hoa-thị, cursor encode/decode) directly;
   the query modules are exercised in phase 10.

## Todo List
- [ ] `signed-image-urls.ts` with the `null`-admin degradation path
- [ ] `board-feed.ts` keyset pagination + batched image signing
- [ ] `board-highlights.ts` sharing the feed's mapper
- [ ] `board-spotlight.ts` with an explicit, logged node cap
- [ ] `board-stats.ts` returning `null` when signed out
- [ ] `board-filters.ts` catalog-ordered options
- [ ] `board-hero-tier.ts` pure tier + hoa-thị helpers
- [ ] Unit tests for mapper, tier, hoa-thị, cursor
- [ ] Confirm no module leaks `sender_id` for an anonymous Kudo

## Success Criteria
- Signed out, every query returns data except `getBoardStats()`, which returns `null`.
- Two consecutive feed pages never repeat a card, even with an insert in between.
- A card with five images costs exactly one signing call.
- With `SUPABASE_SECRET_KEY` unset, cards render without images and the page still loads.
- Filters change both the highlight set and the feed.

## Risk Assessment
| Risk | Mitigation |
|------|-----------|
| `anon` cannot read `kudo_images`, so paths never reach the signer | Settled in phase 06 step 4 — aggregate paths onto the definer view; never widen the base policy |
| Service key missing in an environment | `createAdminClient()` returns `null`; degrade to no images, log once |
| Signed URLs in a cached RSC payload outlive their TTL | Keep the page dynamic (phase 09); note the TTL/render coupling in a comment |
| Duplicate/skipped cards while scrolling a live feed | Keyset, not offset |
| Spotlight query grows with every Kudo | Explicit capped node count, logged |

## Security Considerations
- The service-role client appears in exactly one module, and that module is `server-only`.
- No query selects `sender_id` when `is_anonymous`; the view already nulls it, and nothing
  here re-derives it from another table.
- `getBoardStats()` reads only the caller's own row — never a `profile_id` from a request.

## Next Steps
Phase 08 adds the heart toggle and the realtime channel on top of these readers.
