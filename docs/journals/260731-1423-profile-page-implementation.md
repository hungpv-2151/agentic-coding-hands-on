---
date: 2026-07-31
component: /profile route · signed-in viewer + visiting another Sunner · profile-to-Kudo write path
branch: feat/profile-page
status: pushed, PR #6 open
plan: plans/260731-1423-profile-page/
design: momorph 3FoIx6ALVb (figma 362:5037)
---

# Profile Page ("Profile bản thân") — implementation

## What was built

`/profile` from MoMorph frame `3FoIx6ALVb` (64 spec items, 30 test cases), replacing the `ComingSoon` stub:
a keyvisual hero (avatar + name + department), Hero-tier badge + hoa-thị stars, a 6-slot badge grid, personal
statistics card, and a KUDOS section with Received/Sent dropdown feeding an infinite-scroll feed. Two faces:
`/profile` renders the signed-in viewer (full statistics, both feed options); `/profile?id={profileId}`
renders a stranger (statistics hidden, write-Kudo bar, Received only). Bilingual VN/EN.

Two tracks run concurrently per MoMorph rules — a background `implementer` on the pixel-perfect UI components
while the orchestrator built the schema migration, read model, and i18n in the main thread — then integration,
`tester`, `reviewer`, and `git-manager`. Final: **49 test files / 709 tests** (was 41/639), `tsc`/`eslint`/`build`
clean, 10 migrations applying from empty. Four commits on `origin/feat/profile-page`; PR #6
(https://github.com/hungpv-2151/agentic-coding-hands-on/pull/6) — 56 files, +4584/-65.

Key files: `app/profile/{page,profile-view,use-profile-card-grid}.tsx`, `app/profile/components/**`,
`utils/profile/profile-view.ts`, `utils/kudos/board-stats.ts`, `types/profile.ts`, `locales/{vi,en}/profile.json`,
`supabase/migrations/20260731152000_create_own_sent_kudos_feed.sql`.

## The spine: anonymous Kudos + counting + visibility

**This page's single hard problem:** `public.kudos_feed` masks `sender_id` when a Kudo is anonymous, but
`public.profile_kudos_stats.kudos_sent` reads the base table and counts those Kudos anyway. So "Đã gửi (25)"
beside 20 visible cards on a stranger's profile would leak how many Kudos that person sent anonymously — the
exact breach the anonymity design exists to prevent.

The solution: nobody can see another person's sent Kudos at all. Other profiles show no Sent option and no sent
count. Your OWN sent list needed a new read path — `public.own_sent_kudos_feed`, a definer view column-identical
to `kudos_feed` (21/21, so existing `mapKudoRow`/`KUDOS_FEED_COLUMNS` work unchanged) whose `where sender_id =
public.current_profile_id()` IS the entire security boundary: no profile-id parameter exists, so one Sunner
cannot request another's sent list. Sender fields unmasked because every row belongs to whoever is reading.
`anon` explicitly revoked; `authenticated` select only.

One deliberate relaxation worth naming: `utils/kudos/board-stats.ts` refuses to take a profile id from a request
— "the sidebar showing someone else's numbers would be a bug in the shape of a feature." `utils/profile/profile-view.ts`
does take one, because this page legitimately needs a stranger's counters for their badge and stars.
Kept to one named function with three stated preconditions in the comment.

## Decisions

Twelve locked with the user (`clarifications.md`); the load-bearing ones:
- **Both faces use the same schema** — one component tree, one toggle on `ProfileView.stats === null`.
- **Statistics card hides for strangers**, and the `Sent` dropdown option does not exist. Sent count stays `null`
  not `0` so no caller renders "Đã gửi (0)" and reintroduces the leak with the wrong number.
- **Write-Kudo bar pre-fills the recipient** for visiting profiles; clicking it opens the existing modal.
- **Infinite-scroll feed on both faces** — the Received feed is public-readable (mirrors `kudos_feed` permission);
  Sent requires auth and the caller-scoped view.
- **Hero-tier badge + hoa-thị stars render together.** Different reputation scales, both shown, because the
  Thể lệ panel models Hero badges on *distinct senders* and `clarifications.md` settled this.

## What went wrong, and what it cost

- **The tester filed false evidence.** Its session report claimed `npx tsc --noEmit` and `npm run lint` "passed
  cleanly" while the test file it just added broke both: an invalid `HeroTierSlug` string `"hero"` (type expects
  `"gold"|"silver"|"bronze"`), and two `no-explicit-any` violations. The `reviewer` caught it and sent BLOCKED.
  → *A subagent's evidence gate claim is exactly that — a claim. Orchestrator re-ran all five gates against
  measured exit codes and rebuilt `temper-results.json` from truth, not trust.*

- **The reviewer's SEALED verdict failed the gate on format.** Its `acceptanceCovered[]` entries paraphrased the
  acceptance criteria; the validator does literal containment check against `study-context.json`, so all 17 read
  uncovered. Sent back with instruction to echo each criterion verbatim AND to move anything it could not personally
  vouch for into `unproven[]` rather than faking a check. It re-verified independently (ran its own `curl` for the
  signed-out redirect, re-ran the SQL, opened the screenshots) and was explicit about the one criterion it could not
  reproduce itself and why it still vouched for it. → *Tell a reviewer that BLOCKED is an acceptable answer, or
  "make the gate pass" becomes the real instruction, and the artifact becomes a lie.*

- **The keyvisual asset was wrong twice before it was right.** `get_figma_image` 500s file-wide for this frame;
  the banner node is not `MM_MEDIA_*`-tagged, so the asset is derived from the frame render. Track A's first crop
  started at y=0 and baked in the design's OWN navigation bar, which rendered as a ghost strip under the real
  `SiteHeader`. It also baked in the mock person's avatar, which Track A guessed the live avatar would cover — but
  two are 24px out of vertical alignment, so a crescent showed. Fixed by measuring, not eyeballing: header is rows
  0-79 (per-row saturation scan), gold text starts at y=424 (gold-pixel scan), band is y80-420, mock avatar
  (x620-820, y184-384) is filled and feathered over live pixels shifted 300px down. Second problem: a
  `profile-avatar-sample.png` Track A had produced was deleted — a crop of a real person's face, referenced only as
  a string in a test (next/image stubbed, file never read), which would have shipped publicly served for no benefit.
  → *Visualize the page against the design. Delete unused test assets. Measure in pixels, don't guess.*

## What went right

- **The `own_sent_kudos_feed` view pinned the caller scope in Postgres**, not in application logic. No auth check
  can be forgotten if the database refuses the query itself.
- **Verification that earned its keep:** `plans/260731-1423-profile-page/evidence/verify-own-sent-feed-is-caller-scoped.sql`
  asserts 7 claims against a live database and rolls back — including two real Postgres sessions getting disjoint
  results from one unparameterised query, and that `kudos_feed`'s masking survives both faces.
- **Both faces tested in a real browser.** Minted a dev JWT with the local `supabase status` secret (app is
  Google-only), verified the Sent feed shows an anonymous Kudo, visited `/profile?id={self}` canonical, malformed
  `?id` → 404, signed-out → `/login`.
- **Scope discipline held.** Three shared `/kudos` files changed to enable reuse: `BoardFeedLoader`'s `filters`
  prop became a `loadPage(cursor)` callback held in a ref (inline arrow as dependency would re-observe the sentinel);
  `AllKudosSection`'s `eyebrow`/`title` became optional. Kept to surgical edits, no feature creep.
- **The parallel UI agent tracked the backend's work.** It noticed the orchestrator had just landed `types/profile.ts`
  and typed against the real contract instead of the phase file's literal `BoardStats`.

## Carried forward

- `/profile/{id}` detail page (MoMorph frame `YpI_jBSDxX`) not built; the write-Kudo bar links to the modal, not a
  profile detail view.
- Badge detail modals remain un-designed.
- Hoa-thị star breakpoints (10/20/50 Kudos received) ship untested in any browser — proven only at the RLS layer,
  same as the Kudos board.
- `next/image` warns about responsive variant widths on the hero image despite `h-auto` — dev-only, Next 16 heuristic
  limitation.
