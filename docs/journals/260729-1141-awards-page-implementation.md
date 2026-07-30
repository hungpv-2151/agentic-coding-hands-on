---
date: 2026-07-30
component: /awards route · homepage award grid · site-wide scroll behavior
branch: feat/awards-page
status: pushed, PR #3 open
plan: plans/260729-1141-awards-page/
design: momorph zFYDgyj_pD (figma 313:8436)
---

# Awards Page ("Hệ thống giải thưởng SAA 2025") — implementation

## What was built

`/awards` from MoMorph frame `zFYDgyj_pD`, replacing the `ComingSoon` stub: hero keyvisual,
a sticky left category nav (6 items, scroll-spy + click-to-jump), six full-detail award cards
in alternating image/content order, and the shared Sun* Kudos promo block. Bilingual VN/EN.

Nine commits, two tracks run concurrently per the MoMorph rules — a background `implementer`
on the pixel-perfect UI while the orchestrator did content extraction, types and i18n — then
integration, `tester`, `reviewer`, and three follow-ups the user asked for after reviewing the
deferred list. Final: **169 tests / 14 files**, `tsc`/`eslint`/`next build` all clean, evidence
gate SEALED (`plans/260729-1141-awards-page/evidence/inspection-verdict.json`). Nine commits pushed
to `origin/feat/awards-page`; PR #3 open against `main`
(https://github.com/hungpv-2151/agentic-coding-hands-on/pull/3).

One gotcha worth knowing for anyone checking that: this repo has two remotes, and a bare
`gh pr list` resolves to `upstream` (`sun-asterisk-internal/...`), where the branch does not exist —
so it returns empty and looks like no PR was opened. The branch and the PR both live on `origin`
(the fork); query with `--repo hungpv-2151/agentic-coding-hands-on`.

Key files: `app/awards/page.tsx` + `app/awards/components/{awards-hero,award-category-nav,
award-card-detail,award-meta-row}.tsx`, `types/awards.ts`, `locales/{vi,en}/awards.json`,
`utils/award-name-images.ts` (extracted), `components/kudos-section.tsx` (promoted from
`app/(home)/components/`), `app/not-found.tsx` (added on request), `app/layout.tsx` (now async,
reads locale for `lang`).

## Decisions

- **Route stays `/awards`, public.** Test cases ID-0/ID-1 specify `/he-thong-giai` gated by
  auth — superseded by the earlier-locked homepage plan; no `proxy.ts` change.
- **Auto-translate copy** into `locales/{vi,en}/awards.json`; award-name graphics stay VN.
- **Scroll-spy + click**, not click-only, so the highlight follows manual scrolling honestly.
- **Mobile stacks below `lg`**; the 6-item nav becomes a horizontally-scrollable sticky strip.
- **`KudosSection` promoted, not copied.**
- **Follow-ups completed on the user's explicit call, 2026-07-30**, after being logged as "not
  done" at close: a localized 404 (`app/not-found.tsx`), `<html lang>` following the locale
  cookie, and the homepage duplicate-blurb fix — even though the duplication traces to the
  source Figma design, not the code (see below).

## What went wrong, and what it cost

**Figma text extraction returned the wrong string for 4 of 6 cards.**
`query_by_type(itemType:"TEXT")` returns each node's `itemName` — the *layer name* — which on
an instanced component is the MASTER's default text, not the instance override. Four award
cards would have shipped with title "Top Talent", quantity "10 Đơn vị", prize "7.000.000"
copy-pasted onto Top Project, Top Project Leader, Best Manager and Signature — six identical
awards with the wrong prize money, on a page whose entire content *is* prize money. The specs
CSV was harvested the same wrong way, which is why the CSV disagreed with the rendered design
in six places (documented in `clarifications.md` as the "open discrepancy" and later confirmed
correct against the design nodes). `get_node_context(screenId, nodeId).character` returns the
real override; a single-card `get_design_item_image` render is the cross-check. Caught before
any copy was written to the locale bundle.
→ *`itemName` on a TEXT node is not the content. Read `.character`, or render the node.*

**Next 16 changed what `scroll-behavior: smooth` does, and I didn't check first.** A global
`html { scroll-behavior: smooth }` was added so the awards page's category-nav jumps would
animate. Under Next 15, Next neutralised that rule during SPA route transitions; as of 16 it
doesn't, unless `<html data-scroll-behavior="smooth">` is set. Nobody set it. The rule as
written would have made every `<Link>` navigation on every route in the site — `/`, `/awards`,
`/kudos`, `/login`, `/profile`, `/todo`, `/prelaunch` — animate a multi-second scroll-to-top on
route change, a site-wide regression caused by a change scoped to one page. The reviewer caught
it by reading `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md:972-994` —
which is exactly what `AGENTS.md` at the repo root tells every session to do before writing
Next.js code, and I didn't do it before adding the rule. Fixed by removing the global rule
entirely rather than adding the attribute: the nav already calls `scrollIntoView({ behavior:
"smooth" })` explicitly per click, so the global rule was never load-bearing.
→ *"This is NOT the Next.js you know" is not decoration at the top of AGENTS.md. Read the
version-upgrade doc before touching a global CSS/HTML behavior, not after a reviewer flags it.*

**I rotated three summaries while "fixing" them, and my own check couldn't see it.** The
homepage grid duplicated Best Manager's blurb under `signature-2025-creator` and `mvp` in both
locales (traced to the design itself — two Figma instances share one text node — not a code
bug, per `clarifications.md`). Asked to fix it anyway on 2026-07-30, the first attempt used a
textual replace-first on a string that occurred three times. That **rotated the assignment by
one**: Best Manager got Signature's summary, Signature got MVP's, MVP kept the original. The
verification I ran asserted "all six summaries are now distinct" — which a rotation satisfies
perfectly, because a permutation is still six distinct values. Only opening the page in a
browser and reading which award said what caught it. Refixed with a per-slug structural edit;
`utils/home-awards-copy.test.ts` now asserts each summary contains an award-*specific* phrase
(identity, not distinctness), and I mutation-verified it by reintroducing the rotation — 2 tests
fail.
→ *Distinctness cannot detect a permutation. When the fix is "assign the right value to each
of N slots," the test has to check identity per slot, not uniqueness across the set.*

**Two numbers in two files had to agree, and nothing said so — until a reviewer proved it.**
Award cards rest at `scroll-mt-[120px]` on mobile, `72px` at `lg`+; the scroll-spy called a card
active if its top was `<= SPY_BAND_TOP_PX (96)`. At `lg`, 72 ≤ 96, fine. Below `lg`, 120 > 96,
so the spy resolved to the *previous* card — wrong immediately on load for anyone landing on
`/awards#best-manager` from a homepage deep link, where there's no click and so no suppression
window to mask it. A stale comment in `award-category-nav.tsx` claiming the offset came from
`scroll-padding-top` on `<html>` pointed a future reader at the wrong mechanism entirely (the
real offset is per-element `scroll-mt-*`, added specifically to avoid the global blast radius
from the H-1 bug above). Fixed by raising the band constant to 128 (≥ both offsets) and writing
the invariant down next to the constant, not just in a comment that could drift again.
→ *When a value in file A must stay ≥ a value in file B, write the invariant as a comment at
both sites, or the next edit to either one silently breaks the other.*

## What went right

- **Retracting bad tester findings instead of shipping them.** Three suspicions — a "hash
  overshoot", a `backdrop-blur` perf hit, a "4.47 MB hero image" — were all artifacts of
  measuring in a background browser tab, where Chrome throttles `requestAnimationFrame` to
  ~1 fps. Re-measured on the foreground tab (62 fps) and withdrew all three, explicitly, rather
  than leaving them in the report as unresolved doubt. The retraction is more useful than the
  original claim would have been.
- **Copy verified against the authoritative source, not the stale CSV.** A second agent
  independently re-derived every field from the live MoMorph frame and diffed it against the
  shipped bundle: zero discrepancies across six quantities, eight prize entries, all notes and
  descriptions in both locales.
- **The reviewer's one piece of pushback rested on a premise that turned out false, and that
  got written down rather than argued away.** The reviewer wanted the homepage duplicate-blurb
  fix landed on this branch since "the correct copy now exists." True, but the Figma design
  *itself* carries the duplication — there was no correct short copy to draw from, only the six
  long descriptions. When the user asked for the fix anyway, it was done by condensing the
  authoritative long descriptions rather than inventing new copy, with the design noted as still
  divergent and needing an upstream correction.
- **Two-track execution held again** — no file contention between the background UI subagent
  and the orchestrator's content/type/i18n work, because ownership was stated up front in
  `plan.md` before either track started.

## Carried forward

- Category nav still `preventDefault()`s the click — no URL hash, no shareable/bookmarkable
  section position, no back/forward between sections. Nobody has made this call.
- VN nav labels ("About SAA 2025", "Awards Information", "Sun* Kudos") ship untranslated while
  the rest of `home.json` is translated — pre-existing, not determined whether intentional.
- 11 unreferenced SVGs in `public/assets/icons/` (3 new from this branch, 8 pre-existing) —
  flagged for a separate cleanup, not touched here.
- `aria-current="true"` on spy items vs `"location"`, which would read less like a duplicate
  "current page" claim — reviewer's suggestion, not acted on.
- Homepage duplicate-blurb fix is a code-level patch over a design-level defect; the Figma
  nodes `I2167:9080;214:1022` / `I2167:9081;214:1022` still need the upstream correction.
- Performance on the six blurred/blended cards remains unmeasured — the tester's only valid
  path (foreground tab, production build) was never run.
