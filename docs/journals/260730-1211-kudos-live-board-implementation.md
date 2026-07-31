---
date: 2026-07-31
component: /kudos live board · public read path over the Kudos schema · hearts + realtime
branch: feat/kudos-live-board
status: pushed, PR #5 open
plan: plans/260730-1211-kudos-live-board/
design: momorph MaZUn5xHXZ (figma 2940:13431) + dropdowns p9zO-c4a4x, WXK5AYB_rG, JWpsISMAaM
---

# Kudos Live Board ("Sun* Kudos - Live board") — implementation

## What was built

`/kudos` from MoMorph frame `MaZUn5xHXZ` (64 spec items, 41 test cases), replacing the
`ComingSoon` stub: hero + write bar + Sunner search, a HIGHLIGHT KUDOS carousel of the five
most-hearted Kudos with hashtag and department filters, an interactive SPOTLIGHT word cloud
(d3-cloud, pan/zoom), an infinite-scroll ALL KUDOS feed, and a personal stats sidebar.
Public to read, signed-in to interact, bilingual VN/EN.

Ten phases across two tracks run concurrently per the MoMorph rules — five background
`implementer` agents on the pixel-perfect UI sections while the orchestrator built the schema,
data access, hearts/realtime and i18n in the main thread — then integration, `tester`,
`reviewer`, `doc-writer`, `git-manager`. Final: **584 tests / 37 files** (366 before),
`tsc`/`eslint` clean, 9 migrations applying from empty, evidence gate SEALED after an explicit
human risk sign-off. Eight commits on `origin/feat/kudos-live-board`; PR #5
(https://github.com/hungpv-2151/agentic-coding-hands-on/pull/5).

**This was a read path over an anonymity-critical schema**, which is what made it interesting.
The Viết Kudo plan had built the write path and deliberately left `public.kudos` unreadable
except by its author, `kudo_images` author-only, and `anon` granted nothing — because a careless
read path unmasks anonymous senders by joining on `sender_id`, `hashtags.created_by`, or
`storage.objects.owner`. Reading those migration comments first shaped every decision below.

Key files: `app/kudos/{page,kudos-board,use-board-interactions,actions}.tsx|ts` +
`app/kudos/components/**`, `utils/kudos/board-*.ts`, `utils/kudos/signed-image-urls.ts`,
`types/kudos-board.ts`, `locales/{vi,en}/kudos-board.json`, `components/hero-badge.tsx`
(HERO_ART lifted out of `rules-hero-tier-list.tsx`), 5 migrations
`supabase/migrations/2026073110*.sql`.

## Decisions

Nine locked with the user up front (`clarifications.md`), the load-bearing ones being:

- **Public read-only board.** Test case `71b3ef43` requires it. Cost: a deliberate first-ever
  `anon` grant, column-scoped so `email`, `user_id`, `created_by` and `weight` stay withheld.
- **Prizes deferred.** Secret Box / rank-ups have no data model and no design; the sidebar
  renders `0` with the button *visibly disabled* rather than hiding rows the design shows.
- **Both reputation scales render.** Spec B.3.2 wants hoa-thị stars at 10/20/50 Kudos received;
  the Thể lệ panel already models Hero badges on *distinct senders* at 1-4/5-9/10-20/>20.
  Different denominators, both shown — the user chose "both" over collapsing them.
- **Hearts get the full rules**, including a stored `weight` column so un-hearting claws back
  exactly what was credited.
- **Image paths never reach a client.** Left open by the plan; resolved by having one
  `server-only` module read the paths *and* sign them, so there is no path → owner → sender walk
  to defend against and `kudo_images` stays author-only.

## What went wrong, and what it cost

- **A `<p>` inside a `<p>` cost a hydration mismatch on every highlight card.** `bodyHtml` comes
  from Tiptap and always arrives wrapped in `<p>`; nesting it in another `<p>` makes the browser
  hoist the inner element, so the hydrated DOM stops matching the server string. Only visible by
  actually loading the page — no test caught it, and `kudo-post-card.tsx` had got it right while
  `highlight-kudo-card.tsx` had not. **Lesson: open the page. Typecheck and unit tests are blind
  to invalid HTML nesting.**

- **`preventDefault()` inside a React `onWheel` handler does nothing.** React registers its root
  `wheel` listener with `passive: true`, so wheel-zoom on the Spotlight canvas silently did
  nothing while the page scrolled underneath. The `reviewer` caught it by reading the installed
  `react-dom-client.development.js` rather than reasoning from memory. Fix is a native listener
  with `{ passive: false }` via a ref. **Lesson worth keeping: React's synthetic events are not
  a transparent wrapper over DOM events.**

- **A stale `useState` index survived a prop change and crashed the board.** The carousel held
  `currentIndex`; a filter change shrinks `items` but `HighlightSection` reconciles the same
  instance, so the index pointed past the end and the card threw on `undefined.hashtagLabels`.
  HIGH severity — it took the whole page down. Found by `reviewer`, not by me and not by 123
  component tests. **The generalizable smell: state derived from a prop that can shrink.**

- **I wrote a regression test that would have passed either way.** After fixing the carousel I
  reverted the clamp to check the tests actually failed. They did, with the exact predicted
  `TypeError`. Cheap, and the only thing that makes a regression test evidence rather than
  decoration.

- **I nearly forged a green in the evidence artifact.** My first `temper-results.json` recorded
  the deliberate negative-control run as `status: "fail"` — which the validator correctly reads
  as *shipping over a red test*. Moving it into the summary of the run it validates was right;
  had I instead relabelled it `pass` to clear the gate, the artifact would have been a lie.

- **Two files breached the 200-line rule and I only noticed by measuring.** `spotlight-cloud.tsx`
  (273) and `kudos-board.tsx` (306). Splitting them into hooks improved both — the layout and
  gesture concerns genuinely wanted separating.

- **I re-hit the two-remote gotcha the awards journal already documents.** `gh pr create` resolved
  to `upstream` (`sun-asterisk-internal/...`), which needs SAML SSO, and failed. The branch and
  PRs live on `origin` (the fork); `--repo hungpv-2151/agentic-coding-hands-on` works.
  **Reading the last journal first would have saved a failed subagent run.**

## What went right

- **Reading the prior migrations' comments before writing a line.** They named the exact four
  side doors that unmask an anonymous sender. Every one is now a permanent assertion in
  `verify-anon-read-masking.sql` (13 total), so a future migration that quietly re-opens one
  fails a test instead of shipping.

- **Refusing to widen `kudos` RLS for realtime.** The obvious implementation
  (`postgres_changes` on `public.kudos`) returns nothing, and the obvious fix would have streamed
  `sender_id` for every anonymous Kudo to every browser. A trigger broadcasting only `{kudoId}`
  gets the same liveness with nothing to leak — and the payload's key set is now pinned by an
  assertion so it cannot grow silently.

- **Verifying the realtime capability before designing around it.** The plan carried a documented
  polling fallback; checking `pg_proc` for `realtime.send` took one query and made the fallback
  unnecessary.

- **Proving the heart rules as `authenticated` with a real JWT claim**, not as superuser. The
  no-self-heart rule is an RLS policy, so testing it any other way would prove nothing.

- **The parallel UI agents coordinated without being told to.** The carousel agent noticed a
  sibling had already extracted `components/hero-badge.tsx` mid-flight and imported it instead of
  keeping a local duplicate.

- **Letting the risk gate block me.** It fired on migrations + the `anon` widening and refused to
  seal. Setting `humanSignedOff: true` myself would have defeated the only thing the gate does;
  the user's sign-off is now recorded against a change that opens company praise data to
  anonymous readers.

## Carried forward

- **Signed-in UI was never clicked in a browser.** `/login` is Google OAuth only, so there is no
  scriptable local sign-in. The heart toggle, real sidebar numbers and compose modal are proven
  at the RLS layer instead — stronger for the *rules*, but not the same as watching the button
  work. Logged as a `Defer` finding in `inspection-verdict.json` and called out in PR #5.
- **Secret Box, prize grants, rank-up tracking** — a whole feature with no model and no design.
  `getRecentPrizeRecipients()` returns `[]` from a real call site, so only its body changes.
- **Kudo detail (`QJd9jB9PDt`)** — `/kudos/[id]` is a stub; four things link to it.
- **The second sidebar leaderboard** spec `D` names is unbuilt; the design shows one list.
- **`next/image` warns** about `kudos-kv-logo.svg` width/height despite `h-auto` being present —
  Next's heuristic does not see it through Tailwind responsive variants. Dev-only, no impact.
- **`set-active-plan.cjs` is not installed** in this environment (`MODULE_NOT_FOUND`), so no plan
  is ever registered active. The plan files remain authoritative; worth installing or dropping
  from the workflow.
