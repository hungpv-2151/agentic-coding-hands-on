# Reviewer report — Kudos Live Board, final gate

Scope: `/kudos` route, `app/kudos/**`, `utils/kudos/**`, the 5 new migrations,
`types/kudos-board.ts`, `components/hero-badge.tsx`. Read-only review, test files
(`*.test.tsx`) excluded per instructions. All claims below were verified by reading
the code and, where practical, executing it — not taken on trust.

## Verified independently (not just read)

- `npx supabase db reset` state: ran both evidence SQL scripts against the live local
  DB — `verify-anon-read-masking.sql` (13/13 assertions PASS) and
  `verify-heart-clawback.sql` (7/7 assertions PASS). Real runs, not re-quoted from the
  plan.
- `npx tsc --noEmit`: clean.
- `npm run lint`: **not clean** — 3 errors + 9 warnings, but every one is in a
  `*.test.tsx` file the tester agent owns (`all-kudos-section.test.tsx`,
  `highlight-carousel.test.tsx`, `spotlight-cloud.test.tsx`, etc. — all
  `@typescript-eslint/no-explicit-any` / `no-unused-vars`). Zero lint errors in
  implementation files. Noted as an observation, not counted against this gate.
- Queried the DB directly for grants (`information_schema.role_column_grants`,
  `role_table_grants`, `role_routine_grants`) and the realtime publication
  (`pg_publication_tables`): confirmed independently of the SQL evidence script that
  `anon` has no SELECT on `kudos`, `kudo_images`, `kudo_mentions`, no SELECT on
  `hashtags.created_by` or `kudo_hearts.weight`, and no EXECUTE on any function.
  `public.kudos` is absent from the `supabase_realtime` publication — only
  `kudo_hearts` replicates.

## Anonymity model — HOLDS

Checked every item asked for:

1. No component renders a sender field or Hero badge/hoa-thị star for a masked
   Kudo. `board-kudo-mapper.ts:96-108` maps `sender` to `null` (not a placeholder
   object) whenever `is_anonymous`. `kudo-post-person.tsx:60-72` and
   `highlight-kudo-card.tsx:54-56` both branch on `person === null` and render only
   the alias/fallback string — no avatar fallback, no `HeroBadge`, no hoa-thị stars
   reachable in that branch.
2. `utils/supabase/admin.ts:1` is `server-only`; grepped every file under `app/`,
   `utils/`, `components/` for the import — the only two importers are
   `utils/kudos/signed-image-urls.ts` (also `server-only`, line 1) and
   `app/auth/callback/route.ts`. No client module reaches it.
3. `broadcast_new_kudo()` (`20260731105100_broadcast_new_kudos.sql:37-46`) sends only
   `{ kudoId: new.id }`. Confirmed at the DB level: assertion 13 in
   `verify-anon-read-masking.sql` inspects the actual `realtime.messages` row and
   fails if any key besides `kudoId`/`id` (realtime's own message id) is present —
   this ran and passed against a live anonymous-Kudo fixture.
4. `anon` grants in `20260731105000_grant_public_kudos_board_reads.sql` were checked
   against the live DB, not just read: `anon` gets `kudos_feed`, `profile_kudos_stats`,
   column-restricted `hashtags` (no `created_by`), `kudo_hashtags`, column-restricted
   `profiles` (no `email`/`user_id`), and `departments` (from the earlier
   `20260731104700` migration). Confirmed absent: `kudos`, `kudo_images`,
   `kudo_mentions`, `storage.objects`, `hashtags.created_by`, `kudo_hearts.weight`,
   every RPC.
5. `public.kudos_feed` (`20260731104900_extend_kudos_feed_and_profile_stats.sql:88-94`)
   masks `sender_id`, `sender_name`, `sender_avatar_url`, `sender_department`,
   `sender_kudos_received`, `sender_distinct_senders` together in one `case when
   k.is_anonymous` per column — no field escapes when the others are masked. This
   correctly closes the "department + exact count fingerprints a small team" risk
   the migration comment calls out.

No unmasking path found. This is a materially harder bar than the original Viết Kudo
plan (signed-out reads now exist) and it holds.

## Findings, most severe first

### HIGH — Highlight carousel crashes when a filter narrows the list after navigation
`app/kudos/components/highlight-carousel.tsx:56` (`currentIndex` state) has no reset
when the `items` prop changes — there's no `useEffect` syncing it back to 0 and no
`key` applied to `HighlightCarousel` from its parent (`highlight-section.tsx:70`,
`kudos-board.tsx:77-92`; contrast with `BoardFeedLoader`, which the author correctly
keyed on the filters at `kudos-board.tsx:131`).

**Failure scenario:** load `/kudos` with no filters (5 highlight items), click "next"
until `currentIndex = 4` (viewing the 5th card). Apply a hashtag or department filter
that narrows the highlight carousel to fewer than 5 items — a completely normal
action, and one the plan's own evidence exercises (`browbrowser-verification.md`:
"SPOTLIGHT total fell from 22 KUDOS → 4 KUDOS"). The new `items` array (length < 5)
arrives via props; `currentIndex` is still 4. `highlight-carousel.tsx:75` renders
`<HighlightKudoCard kudo={items[currentIndex]} .../>` — `items[4]` is `undefined`.
`highlight-kudo-card.tsx:93` runs `kudo.hashtagLabels.slice(...)` unconditionally at
the top of the function body with no null guard, before any conditional render —
`TypeError: Cannot read properties of undefined (reading 'hashtagLabels')`, an
uncaught render-time exception. Whatever error boundary exists above this component
(none is visible in this tree) determines whether this takes down the whole board or
just the carousel; either way it's a broken UI on a routine filter interaction.

Fix direction: clamp `currentIndex` to `Math.min(currentIndex, items.length - 1)` in
a `useEffect` keyed on `items`, or key the component on the filter pair the way
`BoardFeedLoader` already is.

### MEDIUM — Spotlight wheel-zoom likely does not work and logs a console warning
`app/kudos/components/use-canvas-pan-zoom.ts:74-81`, `onWheel` calls
`event.preventDefault()`. This event is wired through JSX (`spotlight-cloud.tsx:121`,
spread via `{...handlers}` onto the `<svg>`), so it goes through React's synthetic
event system rather than a manually-attached native listener. I checked the installed
React DOM build directly
(`node_modules/react-dom/cjs/react-dom-client.development.js:19251-19255`): React
registers the root-delegated listener for `"wheel"` with `{ passive: true }`
unconditionally when the browser supports passive listeners (`passiveBrowserEventsSupported`).
Calling `preventDefault()` inside a listener that was registered passive has no
effect on the browser's default action and triggers the well-known console warning
"Unable to preventDefault inside passive event listener invocation."

**Failure scenario:** a signed-out visitor at the event scrolls their mouse wheel
over the SPOTLIGHT canvas intending to zoom (spec B.7.2 / TC cac4b7a3, "kéo lên/xuống
để phóng to, thu nhỏ" — though the visible copy describes drag, the wheel handler is
wired for the same gesture). The canvas transform still updates via `setTransform`
(state changes are unaffected), but the *page itself* also scrolls underneath it
because the browser's native wheel-scroll was never actually prevented — a
console warning fires on every wheel tick. This was not caught by
`browser-verification.md` because Playwright-style automation cannot easily
dispatch a real trusted wheel event; the evidence file's "0 console errors" claim
covers page load and drag/click interactions, not this path. Worth a manual check
with a real mouse before shipping; if confirmed, the standard fix is a
`ref`-attached native listener with `{ passive: false }` instead of the JSX
`onWheel` prop.

### Observations (non-blocking)

- `app/kudos/kudos-board.tsx:148` — `onImageOpen={(kudoId) => board.openKudoDetail(kudoId)}`
  discards the `imageIndex` argument `KudoImageGallery`/`KudoPostCardProps` pass
  through. Harmless today because `/kudos/[id]` is a `ComingSoon` stub regardless of
  which image was clicked (in scope per the plan), but it's dead plumbing worth a
  one-line comment (or dropping the parameter) when the detail page is eventually
  built, so a future reader doesn't wonder why the index is thrown away.
- Lint is not currently clean repo-wide, but 100% of the failures are in test files
  outside this review's scope (see "Verified independently" above). Flagging so it
  doesn't get missed once the tester agent's pass is done, since `npm run lint`
  clean was one of the shipped claims.

## Heart rules — correct

`app/kudos/actions.ts` and `20260731104800_create_kudo_hearts_and_special_days.sql`:
one heart per user per Kudo (composite PK, verified live — assertion 5 in the
clawback script), no self-heart (RLS `not exists` clause, verified live — assertions
6-7), credit flows to the Kudo's sender not the recipient (verified live —
assertions 1-2), weight is frozen at insert time so clawback is exact regardless of
what day it's withdrawn (the "load-bearing" assertion 4a-4e, verified live). The
`23505`/`42501` handling in `actions.ts:142-148` is sound: a `23505` on insert means
the row already exists (double-click / two tabs) and is correctly reported as
`hearted: true` rather than surfaced as an error; a `42501` on insert can only mean
the anonymous-Kudo self-heart case the masked `sender_id` couldn't catch upstream,
and is correctly mapped to `own-kudo`. The toggle's check-then-act (read `existing`,
then delete-or-insert) is racy in the sense that concurrent calls interleave, but the
unique constraint plus the idempotent no-op `DELETE` keep the *database* state
consistent in every interleaving I traced; only the *reported* result to a losing
racer could theoretically lag by one more concurrent call, which is a UI staleness
question, not a correctness or security one.

## Keyset pagination — correct

`utils/kudos/board-feed.ts` / `board-feed-cursor.ts`: the `(created_at desc, id desc)`
sort key with the `.or(created_at.lt.X, and(created_at.eq.X, id.lt.Y))` predicate is
the standard correct keyset formulation — ties on `created_at` are broken by `id`,
so no duplication or skipping is possible from concurrent inserts landing above the
cursor. `decodeFeedCursor` fails closed (returns `null` → page 1) on anything
malformed. `board-feed-loader.tsx` guards double-fire with a synchronous ref check
(`loadingRef`) rather than relying on state, correctly handles `IntersectionObserver`
firing twice, and dedupes appended pages by id against a realtime refresh racing a
scroll.

## Anon / signed-out path — correct

`getViewerProfileId()` (`board-viewer.ts`) returns `null` rather than throwing on no
session or an unreachable Supabase; `getBoardStats()` returns `null` for the same
cases and the sidebar renders an em dash, not a misleading `0`
(`board-sidebar.tsx:40-42`). `page.tsx:52-59` guards `auth.getUser()` in a try/catch
matching `/awards`'s existing pattern, so an unreachable Supabase degrades the page
rather than 500ing it. `signed-image-urls.ts` degrades to no attachments when
`SUPABASE_SECRET_KEY` is absent or storage errors, rather than failing the whole
render.

## React correctness — mostly clean, one finding above

`use-board-realtime.ts` tears down cleanly: `removeChannel` in the effect cleanup,
debounce timer cleared, callback held in a ref so it doesn't force a reconnect on
every parent re-render. `use-spotlight-layout.ts`'s `cancelled` flag correctly
discards a stale d3-cloud pass that resolves after a newer one started — the one
async-overwrite risk named in the brief, and it's handled. The carousel bug above is
the one real React correctness gap found.

## Standards

All implementation files are under the 200-line rule (checked via `wc -l`; the
authors' own accounting of the two files they split to make the limit —
`spotlight-cloud.tsx`/`use-spotlight-layout.ts`/`use-canvas-pan-zoom.ts` and
`kudos-board.tsx`/`use-board-interactions.ts` — matches what's on disk). Naming is
kebab-case throughout. No stub/fake implementations found in the files reviewed;
`getRecentPrizeRecipients()` returning `[]` is a documented, deliberate deferral
(clarifications.md) with a comment explaining it's a real call site with a real empty
answer, not a hardcoded UI branch.

**Status:** DONE_WITH_CONCERNS
**Summary:** Anonymity model holds under every check, including live DB grant queries
and both evidence SQL scripts executed fresh (not re-trusted). Heart rules and
keyset pagination are correct. Found one HIGH-severity, easily-reproduced client
crash (highlight carousel + filter change) and one MEDIUM finding (wheel-zoom likely
non-functional due to React's passive listener registration) that should be fixed
before shipping.
**Concerns/Blockers:** HIGH — `HighlightCarousel`'s `currentIndex` isn't reset/clamped
when `items` shrinks after a filter change, crashing the card render
(`highlight-carousel.tsx:56,75` + `highlight-kudo-card.tsx:93`). MEDIUM — verify
Spotlight wheel-zoom manually; React 19 registers root `wheel` listeners passive,
which makes `use-canvas-pan-zoom.ts`'s `event.preventDefault()` a likely no-op.
