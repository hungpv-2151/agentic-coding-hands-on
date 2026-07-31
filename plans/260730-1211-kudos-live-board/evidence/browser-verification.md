# Browser verification — Kudos Live Board

Verified 2026-07-31 against `next dev` at 1440×1000, database reset from scratch with
`SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql" npx supabase db reset` (22 demo Kudos).

## Signed out — `/kudos`

Console: **0 errors**, 1 warning (see "Known warning" below).

| Checked | Result |
|---------|--------|
| Route reachable without a session | ✅ renders fully — the public-read decision works end to end |
| Hero, write bar, Sunner search | ✅ `heading "Hệ thống ghi nhận và cảm ơn"`, write-bar button carries the exact TC 0578e8ef placeholder |
| HIGHLIGHT KUDOS + both filters | ✅ `button "Hashtag"`, `button "Phòng ban"` |
| Carousel arrow disabled at the first slide | ✅ `button "Kudos trước" [disabled]` |
| SPOTLIGHT total | ✅ `22 KUDOS` — matches the seeded row count exactly |
| ALL KUDOS feed with cards, hashtags, Copy Link | ✅ |
| Heart disabled for a signed-out visitor | ✅ every heart renders `[disabled]` |
| Sidebar shows `—`, not a misleading `0` | ✅ all five rows |
| "Mở Secret Box" visibly disabled, not hidden | ✅ `button "Mở Secret Box" [disabled]` |
| Leaderboard empty state (TC d662780b) | ✅ `Chưa có dữ liệu` |
| Vietnamese default locale | ✅ |

## Anonymity, as rendered

The seed makes every fifth Kudo anonymous. On such a card the DOM carries **only** the
alias for the sender — no name, no department, no Hero badge, no hoa-thị stars:

```
- article:
  - paragraph: Một đồng đội        ← sender: alias only
  - paragraph: Bùi Văn Nam         ← recipient: correctly still named
```

Masking is one-sided by design: a Kudo is public praise of its recipient.
The database-level proof is `verify-anon-read-masking.sql` (13 assertions).

## Filters narrow the whole page (spec B.1)

`/kudos?hashtag=Cống hiến`:

- SPOTLIGHT total fell from **22 KUDOS → 4 KUDOS**
- all 6 rendered cards (highlight + feed) carry `#Cống hiến` — 6 of 6
- both sections re-filtered from one URL change, so the ordering is recomputed by the
  database rather than re-sorted client-side

## SPOTLIGHT interactive canvas (d3-cloud)

Evaluated 3s after load, under the `Cống hiến` filter:

```json
{ "cloudWordCount": 2,
  "sampleWords": ["Bùi Văn Nam", "Nguyễn Văn An"],
  "stillLoading": false,
  "gTransform": "translate(578.5 274) scale(1)" }
```

Loading state clears, words are placed, and the pan/zoom transform group is live —
confirming the layout runs client-side only and the three states (loading / empty /
interactive, TC d035e3b8) are all reachable.

## Wheel zoom on the Spotlight canvas — verified working after a fix

Dispatched a cancelable `wheel` event at the canvas:

```json
{ "transformBefore": "translate(578.5 274) scale(1)",
  "transformAfter":  "translate(578.5 274) scale(1.24)",
  "scaleChanged": true,
  "wheelDefaultPrevented": true }
```

`wheelDefaultPrevented: true` is the load-bearing assertion — it proves the listener is
**non-passive**, so the page does not scroll underneath the canvas while zooming. See the
third bug below for why that needed fixing.

## Bugs found and fixed during this pass

**1. Hydration mismatch on every highlight card** (found here). `highlight-kudo-card.tsx`
rendered `bodyHtml` inside a `<p>`. Tiptap always wraps its output in `<p>` tags, and a
`<p>` inside a `<p>` is invalid HTML — the browser's parser hoists the inner element out,
so the hydrated DOM stopped matching the server's string and React discarded and
re-rendered the tree. Changed to a `<div>` (which `kudo-post-card.tsx` already used
correctly), with a comment explaining why. Console errors went 1 → 0.

**2. Carousel crash when a filter narrows the highlights** (found by the reviewer, HIGH).
`highlight-carousel.tsx` held `currentIndex` in state, and the component is not remounted
when `items` changes — `HighlightSection` reconciles the same instance. Page to the fourth
card, then filter down to two, and `items[currentIndex]` was `undefined`; the card then
read `kudo.hashtagLabels.slice(...)` and threw a render-time `TypeError`, taking the whole
board down. Fixed by clamping during render (React's documented way to adjust state when
props change).

Two regression tests were added, and **confirmed to fail without the fix** — temporarily
reverting the clamp produced exactly the predicted
`TypeError: Cannot read properties of undefined (reading 'id')`.

**3. Wheel zoom silently did nothing** (found by the reviewer, MEDIUM).
`use-canvas-pan-zoom.ts` called `preventDefault()` inside a React `onWheel` handler. React
registers its root `wheel` listener with `{ passive: true }` — confirmed in the installed
`react-dom-client.development.js` — and `preventDefault()` in a passive listener is
ignored, so zooming appeared dead while the page scrolled beneath the canvas. Fixed by
attaching a native listener with `{ passive: false }` via a ref; verified above.

## Known warning (not a defect)

`next/image` warns that `kudos-kv-logo.svg` has "width or height modified, but not the
other". The element already carries `h-auto` alongside a responsive width, which is
exactly the fix Next's own message prescribes; the heuristic does not recognise
`h-auto` through Tailwind's responsive variants. Dev-only, no layout impact.

## Not verified in the browser

Signed-in behaviour — the heart toggle, real sidebar numbers, and the compose modal —
was not exercised through the UI: `/login` is Google OAuth only, so there is no
scriptable sign-in path in a local browser session. That path is covered instead by
`verify-heart-clawback.sql`, which runs its 7 assertions **as the `authenticated` role
with a real JWT claim**, so the RLS refusals (no self-heart, one per user, no hearting
on another profile's behalf) and the special-day clawback are proven against the actual
policies rather than mocked.
