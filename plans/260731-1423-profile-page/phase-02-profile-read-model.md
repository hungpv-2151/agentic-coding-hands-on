# Phase 02 — Track B: Profile read model, migration, i18n

Owner: orchestrator (main thread) · Parallel with phase 01 · Status: Complete

## Context links
- [plan.md](./plan.md) · [clarifications.md](./clarifications.md)
- Existing read path: `utils/kudos/board-feed.ts`, `board-kudo-mapper.ts`, `board-viewer.ts`, `board-stats.ts`
- Schema: `supabase/migrations/20260731104900_extend_kudos_feed_and_profile_stats.sql`
- MoMorph refs: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/3FoIx6ALVb

## Overview
Priority: high · Status: Complete

Everything the profile screen reads: which profile is being viewed, that person's header
and counters, their Kudos feed in either direction, and the badge slots. No React here.

## Key insights

1. **`getBoardStats()` cannot be reused.** It deliberately refuses to take a profile id
   from a request ("the sidebar showing someone else's numbers would be a bug in the shape
   of a feature"). This page legitimately needs another person's counters, so it gets its
   own function — and that function is the only place the relaxation happens. Justified
   because `profile_kudos_stats` carries counts, not identities, is already granted to
   `authenticated`, and `/profile` is session-gated by `proxy.ts`.
2. **Anonymous Kudos are invisible to a "sent-by" filter.** `kudos_feed` sets `sender_id`
   to NULL when `is_anonymous`, so `.eq("sender_id", me)` silently drops them. Your own
   Sent list would under-report against `profile_kudos_stats.kudos_sent`. Hence the new
   caller-scoped view below.
3. **Received needs no new plumbing** — `recipient_id` is never masked, so `kudos_feed`
   already answers it for self and others alike.
4. **`profiles` grants exclude `email` and `user_id`.** Select only
   `(id, full_name, avatar_url, department)` or the whole query fails.

## Requirements

**Functional**
- Resolve the target profile from `?id`, defaulting to the caller; canonicalize a self-`?id`.
- Header for any Sunner: name, department, avatar, Hero tier, hoa-thị stars.
- Stats + badge slots for the caller only.
- Feed by direction: Received (anyone) / Sent (caller only), keyset-paged at 10.
- Counts for the dropdown labels: received always; sent only for the caller.

**Non-functional**
- No N+1: hearts and signed image URLs resolved in bulk, as `board-feed.ts` already does.
- A missing or malformed `?id` must not 500 — it is a 404.
- Every file under 200 lines.

## Architecture

```
app/profile/page.tsx  (phase 03)
  └─ utils/profile/profile-target.ts   → { profileId, isSelf } | null
  └─ utils/profile/profile-view.ts     → ProfileHeader + ProfileStats | null + badges
  └─ utils/profile/profile-feed.ts     → BoardFeedPage, by direction
        ├─ received → public.kudos_feed            .eq(recipient_id, target)
        └─ sent     → public.own_sent_kudos_feed   (view filters to the caller)
             both → mapKudoRow + KUDOS_FEED_COLUMNS (unchanged)
```

## Related code files

**Create**
- `supabase/migrations/20260731<HHMM>_create_own_sent_kudos_feed.sql`
- `types/profile.ts`
- `utils/profile/profile-target.ts`
- `utils/profile/profile-view.ts`
- `utils/profile/profile-feed.ts`
- `utils/profile/profile-badges.ts`
- `locales/vi/profile.json`, `locales/en/profile.json`

**Modify**
- `utils/i18n.ts` — add `getProfileMessages()` beside the existing per-feature loaders
- `types/i18n.ts` — the profile dictionary type
- `app/(home)/components/kudo-modal/kudo-modal-container.tsx` — optional `presetRecipient`

## Implementation steps

1. **Migration — `public.own_sent_kudos_feed`.** A definer view
   (`with (security_invoker = false)`) whose column list is **identical** to
   `public.kudos_feed` so `mapKudoRow` and `KUDOS_FEED_COLUMNS` work unchanged. Two
   differences from `kudos_feed`:
   - `where k.sender_id = public.current_profile_id()` — the filter lives *inside* the
     view, so one Sunner cannot read another's sent list even by asking. This is the
     security boundary; do not move it into application code.
   - Sender fields are **not** masked (the caller is the sender), but `is_anonymous` still
     rides along so the card can badge it "Ẩn danh".
   Then `revoke all on public.own_sent_kudos_feed from anon;` and
   `grant select ... to authenticated;` — a dropped-or-new view has no grants by default,
   and this one bypasses RLS.
2. **`types/profile.ts`** — `ProfileKudosDirection`, `ProfileBadgeSlot`, `ProfileHeader`,
   `ProfileStats`, `ProfileView`, `PROFILE_BADGE_SLUGS` (the 6 slugs `rules-badge-grid.tsx`
   already keys on), and `ProfileKudoStatus` (the deferred `status` field, `"none"` today).
3. **`profile-target.ts`** — read `?id`; reject anything that is not a UUID; look the row up
   in `profiles`; return `null` when absent so the page can `notFound()`. `isSelf` is
   `id === getViewerProfileId()`, with a missing `?id` meaning self.
4. **`profile-view.ts`** — one `profiles` select (allowed columns only) plus one
   `profile_kudos_stats` select for the target. Build `heroTier` via `heroTierFor(distinct_senders)`
   and `hoaThi` via `hoaThiFor(kudos_received)` — reuse, do not re-derive the thresholds.
   `stats` is `null` unless `isSelf`; `secretBoxes*` stay 0 with the deferral comment.
5. **`profile-feed.ts`** — `getProfileFeedPage({ profileId, direction, cursor })`. Received
   filters `kudos_feed` on `recipient_id`; Sent selects from `own_sent_kudos_feed` with no
   filter (the view is the filter) and **throws if `isSelf` is false** — a caller bug, not a
   UI state. Reuse `encodeFeedCursor`/`decodeFeedCursor`, `getHeartedKudoIds`,
   `signKudoImageUrls` and `BOARD_FEED_PAGE_SIZE` exactly as `board-feed.ts` does.
6. **`profile-badges.ts`** — map `PROFILE_BADGE_SLUGS` to `{ slug, unlocked }`, taking an
   `unlockedSlugs: string[]` that is `[]` today. One comment explaining the Secret Box
   deferral, pointing at `board-stats.ts` so the two deferrals stay one story.
7. **Locales** — `profile.json` in both languages: stat labels, `openSecretBox`,
   both badge-row headings (own + neutral), dropdown labels with an `{count}` placeholder,
   write-bar placeholder, and the empty-feed copy per direction.
8. **`presetRecipient`** — an optional `KudoRecipient` prop on `KudoModalContainer`, used as
   the initial `recipient` state. Leave every other path untouched; `null` keeps today's
   behaviour byte-for-byte.

## Todo list

- [x] Migration: `own_sent_kudos_feed` + grants, column list verified against `kudos_feed`
- [x] `types/profile.ts`
- [x] `utils/profile/profile-target.ts`
- [x] `utils/profile/profile-view.ts`
- [x] `utils/profile/profile-feed.ts`
- [x] `utils/profile/profile-badges.ts`
- [x] `locales/{vi,en}/profile.json` + `getProfileMessages()` + `types/i18n.ts`
- [x] `presetRecipient` on `KudoModalContainer`
- [x] `npx tsc --noEmit` clean

## Success criteria

- `supabase db reset` applies cleanly; `own_sent_kudos_feed` returns only the caller's rows
  and includes their anonymous Kudos.
- A second signed-in user selecting from `own_sent_kudos_feed` sees their own rows, never the
  first user's — verified by hand with two sessions.
- Received feed returns identical card shapes to `/kudos` (same mapper, no divergence).
- Locale files have matching key sets (the repo already tests parity this way — see
  `utils/kudos-board-locale-parity.test.ts`).

## Risk assessment

| Risk | Mitigation |
|------|-----------|
| New view's columns drift from `kudos_feed` → mapper breaks at runtime | Write the column list by copying `KUDOS_FEED_COLUMNS`; a parity assertion in phase 03's tests |
| Definer view shipped without revoking `anon` | Step 1 makes the revoke explicit; phase 03 reviews grants |
| Relaxing "stats are caller-only" spreads by copy-paste | The relaxation lives in one named function with the rationale in its docblock |
| `?id` used to probe whether a profile exists | Route is session-gated and the roster is already readable by any authenticated Sunner — no new exposure |

## Security considerations

- The Sent filter's security boundary is the view's `where`, not a UI flag.
- Anonymous senders stay masked everywhere except their own Sent list.
- `email`/`user_id` are never selected; `kudo_hearts.weight` and `kudo_images.storage_path`
  remain unreachable from the client, as today.

## Next steps
Phase 03 wires these into `app/profile/page.tsx` and the client shell.
