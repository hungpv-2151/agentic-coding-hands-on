# Reviewer Report — Awards Page (`/awards`)

Branch `feat/awards-page` (all work uncommitted in the working tree — `git diff main...HEAD` is
empty; reviewed via `git diff` + untracked files).
Plan: [260729-1141-awards-page](../260729-1141-awards-page/plan.md) · Tester:
[tester-260729-1436](./tester-260729-1436-awards-page.md)

## Scope

- **New:** `app/awards/page.tsx`, `app/awards/components/{awards-hero,award-category-nav,award-card-detail,award-meta-row}.tsx`,
  `utils/award-name-images.ts`, `locales/{vi,en}/awards.json`, 6 test files
- **Modified:** `types/awards.ts`, `types/i18n.ts`, `utils/i18n.ts`, `app/globals.css`,
  `components/icons.tsx`, `vitest.setup.ts`, `app/(home)/page.tsx`, `app/(home)/components/awards-section.tsx`
- **Moved:** `app/(home)/components/kudos-section.tsx` → `components/kudos-section.tsx`
- ~1,000 LOC source + ~1,100 LOC tests. Every source file is under 200 lines.

## Overall assessment

Strong work. The composition is right, the layering is right, the copy is **exactly** right, and the
tests are the least vacuous I have reviewed on this repo — `award-name-images.test.ts` parses real PNG
IHDR chunks, `award-category-nav.test.tsx` installs synthetic geometry so the real resolver runs
rather than being stubbed, and `awards-page.test.tsx` renders the actual async Server Component.
Security is clean: no injection surface, no secrets, no `dangerouslySetInnerHTML`, no auth gate.

Two genuine defects, both in the **scroll mechanics** — the one area where three separate pieces
(`globals.css`, the per-card `scroll-mt-*`, and the spy's band constant) have to agree numerically and
one pair does not. One of them regresses **every route in the site**, not just `/awards`.

---

## Findings

### H-1 · HIGH · `app/globals.css:29-38` + `app/layout.tsx:16-19` — global smooth scroll regresses SPA navigation site-wide

`html { scroll-behavior: smooth }` is now set globally. **This is a Next 16 breaking change the diff
did not account for.** From `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md:972-994`:

> In **previous versions of Next.js**, if you had set `scroll-behavior: smooth` globally on your
> `<html>` element via CSS, Next.js would override this during SPA route transitions […]
> In **Next.js 16**, this behavior has changed. By default, Next.js will **no longer override** your
> `scroll-behavior` setting during navigation.
> **If you want Next.js to perform this override** (the previous default behavior), add the
> `data-scroll-behavior="smooth"` attribute to your `<html>` element.

`app/layout.tsx:16-19` has no `data-scroll-behavior` attribute.

**Failure scenario:** a visitor scrolled halfway down the homepage clicks "Awards Information" in the
header. Under Next 15 the scroll-to-top would be instant. Now the browser animates the whole page
back to the top while the route transitions — every `<Link>` navigation on `/`, `/awards`, `/kudos`,
`/login`, `/profile`, `/todo`, `/prelaunch` is affected. On the homepage (hero + Root Further + a
6-card grid + Kudos) that is a multi-second animated scroll before the new page settles. This is a
cross-route side effect of a change made for one page, and it is the exact class of blast radius the
per-card `scroll-mt-*` decision was chosen to avoid.

**Fix (one line):**

```tsx
// app/layout.tsx
<html lang="en" data-scroll-behavior="smooth" className={...}>
```

That restores the Next 15 behaviour: instant on route change, smooth for in-page hash jumps — which
is what the CSS comment says it wants. Alternatively scope the rule to the awards page rather than
`html`, but the attribute is the documented mechanism and cheaper.

### H-2 · HIGH · `app/awards/components/award-card-detail.tsx:63` vs `award-category-nav.tsx:37` — scroll-spy highlights the wrong item below `lg`

Two constants have to agree and do not:

- the card parks at `scroll-mt-[120px]` on small screens, `lg:scroll-mt-[72px]` at `lg`+
- the spy's band line is a single `SPY_BAND_TOP_PX = 96`

`resolveActive` picks *the last card whose `top <= 96`*. At `lg` the clicked card rests at 72 (≤ 96 →
correct). Below `lg` it rests at **120 > 96**, so the last qualifying card is the **previous** one.

**Proven, not inferred.** I ran a throwaway spec (since deleted) that reuses the existing
`mountCards` geometry harness and models the post-`scrollIntoView` resting position for each
breakpoint. Both assertions passed:

- `scroll-mt` 72px → after the 700 ms suppression window expires, highlight stays on `best-manager` ✓
- `scroll-mt` 120px → highlight reverts to `top-project-leader` while the visitor is looking at
  `best-manager` ✗

**Two reachable failure scenarios on a phone or tablet:**

1. Tap "Best Manager" in the sticky strip → it highlights correctly, then the *first subsequent
   scroll of any distance* (even 1px) re-resolves and drags the gold back to "Top Project Leader".
2. Arrive from the homepage grid at `/awards#best-manager`. No click, so no suppression window at
   all: `IntersectionObserver`'s initial callback fires on `observe()`, resolves against the 120px
   resting position, and the strip highlights the wrong award **immediately on load**.

This defeats test cases ID-9 and ID-11 for the entire sub-`lg` breakpoint. It slipped through because
the tester measured ID-9 in a desktop viewport only ("card top lands at 72–73px") and because
`mountCards` in `award-category-nav.test.tsx:22-58` models scroll positions but never the
scroll-margin offset the browser actually applies on arrival.

**Fix — raise the band above the largest offset, one constant pair:**

```ts
const SPY_ROOT_MARGIN = "-128px 0px -70% 0px";
const SPY_BAND_TOP_PX = 128;
```

128 works for both breakpoints: after a jump the target rests at 72 or 120, both `<= 128`, and the
*next* card's top is a full card-height further down, so it cannot also qualify. Add a regression test
that asserts the highlight survives a settle at 120px.

### M-1 · MEDIUM · `app/awards/page.tsx:25-28` — unguarded `getUser()` lets an auth outage 500 a public page

```ts
const { data: { user } } = await supabase.auth.getUser();
```

`proxy.ts:43-55` wraps the identical call in `try/catch` with an explicit comment — *"If Supabase is
unreachable we treat the user as unauthenticated — fail closed for protected routes […] public routes
still render."* The page defeats that intent: `getUser()` rejects on a network failure (which is
precisely why the proxy guards it), the rejection propagates out of the async Server Component, and
the visitor gets a 500 instead of the page.

Auth state here is used for nothing but `hasNotification` and which profile glyph the header shows.
The brief says auth "must never gate content" — it doesn't gate it deliberately, but it gates it
*accidentally* on the failure path.

This is **pre-existing precedent** (`app/(home)/page.tsx:22-25` is identical), so it is not a
regression from this branch — but `/awards` is a public marketing page carrying prize money, and it
is worth fixing in both places:

```ts
let user = null;
try {
  ({ data: { user } } = await supabase.auth.getUser());
} catch {
  // Public route: an auth outage must not take the content down.
}
```

### M-2 · MEDIUM · `app/awards/components/award-category-nav.tsx:122-124` — comment documents a mechanism that isn't there

```
// `scrollIntoView` honours `scroll-padding-top` on <html>, which is how the
// sticky-header offset is applied — see next/link, "Scroll offset with
// sticky headers". No manual offset arithmetic here.
```

`scroll-padding-top` was deliberately *not* used (`globals.css:33-36` says so explicitly, and
`award-card-detail.tsx:56-60` explains the per-element alternative). The offset comes from
`scroll-mt-*` on the target. Two files now disagree about how the page works, and this is the file a
maintainer touching `SPY_BAND_TOP_PX` reads — i.e. this comment is a contributing cause of H-2. Point
it at `scroll-margin-top` on the `<article>` targets and name the 128px invariant.

### M-3 · MEDIUM (simplification, judgment call) · `award-category-nav.tsx:88-105` — the `IntersectionObserver` is very nearly redundant

You asked whether the three-mechanism design is doing too much. The structure is **sound** — I found
no leak, no stale closure, no perf problem (see "Affirmed" below). But note what the callback does:

```ts
const observer = new IntersectionObserver(resolveActive, {...});
```

`resolveActive` takes no arguments and ignores the entries entirely. So the observer is not being used
as an observer — it is being used as an *event source* that happens to fire on band crossings. And
every band crossing is caused by a scroll, which the rAF-throttled `scroll` listener already catches.

Deleting the observer and replacing it with `resolveActive()` once on mount gives byte-identical
behaviour for all scroll-driven cases, drops ~10 lines, and removes the `MockIntersectionObserver`
harness from `vitest.setup.ts:23-63` plus the setup-file-imported-as-a-module coupling in
`award-category-nav.test.tsx:6`.

The one thing you'd lose: re-resolution after a layout shift that moves cards *without* a scroll —
late font load, an image settling, a viewport resize. That is real but narrow, and a `resize`
listener covers the part of it that matters. My read: **two mechanisms (rAF scroll + initial resolve,
optionally + resize) instead of three.** Not a defect; your call, and the current version is
defensible if the layout-shift case is what you were buying. If you keep it, say so in the comment
at :66-68 — "used purely as an extra tick source, entries deliberately ignored" — because the current
comment explains *why entries are ignored* but not *why the observer is still here*.

### L-1 · LOW · `docs/` not updated

`docs/project-changelog.md` and `docs/system-architecture.md` are untouched. Per
`.claude/rules/documentation-management.md` a shipped feature requires a changelog entry and an
architecture refresh. The `/awards` route, the new `awards` locale bundle, the `AwardsMessages`
contract, and the `components/kudos-section.tsx` promotion all belong in the architecture doc.
**Docs impact: minor.**

### L-2 · LOW · `award-card-detail.tsx:81` — name graphic `alt` duplicates the heading

`alt={award.title}` on the stylised name raster, two DOM nodes away from
`<h2>{award.title}</h2>` (:110). A screen reader announces "Top Talent" twice per card, six times
per page. The graphic is decoration over the ring — the accessible name already exists as the
heading, so `alt=""` is the correct value.

Consistent with `app/(home)/components/award-card.tsx:34`, so this is an existing convention rather
than a new mistake — but the homepage card has no `<h2>` carrying the same string, so the redundancy
is new here. Fix both or neither; I'd fix both.

### L-3 · LOW · `award-category-nav.tsx:11-12, 148` — `whitespace-pre-line` capability is unused

The JSDoc promises "`\n` is honoured so two-line items match the design", and the class list carries
`whitespace-pre-line`. No `title` in either locale bundle contains `\n`; nav labels are the award
titles verbatim (`page.tsx:43-46`). Dead capability + a comment describing behaviour nothing
exercises. YAGNI — drop both, or add the `\n` to the two long titles if the design really wraps them.

### L-4 · LOW · `award-card-detail.tsx:136` — `SectionRule` bypassed for the trailing rule

`SectionRule()` is defined at :27 and used twice (:122, :124), then the trailing divider at :136
inlines the identical `<div className="h-px w-full bg-divider" />`. Same file, same markup, two
spellings. Use `<SectionRule />`; `awards-page.test.tsx:148-151` (which reads
`lastElementChild.className`) keeps passing.

### L-5 · LOW · `<html lang="en">` with Vietnamese default content

`app/layout.tsx:17` hardcodes `lang="en"` while `DEFAULT_LOCALE` is `"vi"`. Pre-existing (WCAG 3.1.1),
but this branch adds ~4 KB of Vietnamese prose to a new route, so a screen reader now reads six long
Vietnamese paragraphs with English phonemes. Out of scope to fix properly (needs the layout to read
the cookie), but worth a ticket.

### L-6 · LOW · `award-card-detail.tsx:46`, `awards-hero.tsx:26-27`, `kudos-section.tsx:26-30` — Vietnamese defaults in component props

`prizeSeparatorLabel = "Hoặc"` and friends. Unreachable in production (the page always passes the
locale bundle) and consistent with every other component here, so this is convention, not a bug. Flagging
only because a future caller that forgets a prop silently ships Vietnamese to an English visitor. The
existing tests would not catch it.

---

## The six decisions you asked me to scrutinise

**1 · `awardsVi as AwardsMessages` in `utils/i18n.ts:49-50` — right call, keep it.**
The cast is narrower than it looks. TS `as` still requires structural comparability, so a missing or
misshapen key is a *compile* error; the only thing the cast relaxes is literal narrowing on `slug`.
`awards-locale-parity.test.ts:15-18` then pins exactly that with `toEqual([...AWARD_SLUGS])`, so a
typo, a rename, a reorder, or a seventh award all fail the suite. Widening `AwardDetail.slug` to
`string` would be strictly worse: it costs you exhaustiveness on `AWARD_NAME_IMAGES: Record<AwardSlug,
AwardNameImage>` (`award-name-images.ts:22`) and the compile-time guarantee on `AwardCategoryNavItem.slug`
— i.e. you'd trade a checked cast at one boundary for an unchecked assumption at six call sites.
Confining it to the loader is the correct shape.

**2 · Scroll offset placement — right in principle, wrong in the numbers.**
`node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md:970` blesses this exactly:
*"Alternatively, you can use `scroll-margin-top` on individual target elements instead of setting a
global offset."* Your reasoning ("only `/awards` has a sticky element to clear") is sound and the
docs back it. But the execution left two problems: the global `scroll-behavior` you kept is *itself*
the site-wide side effect you were avoiding (**H-1**), and the mobile value doesn't agree with the
spy's band line (**H-2**).

**3 · Scroll-spy design — mechanically sound, one mechanism more than it needs.**
Verified clean on everything you asked about:
- **No leak.** `award-category-nav.test.tsx:262-293` proves detachment by counting geometry reads
  after unmount rather than by spying on a warning React 19 no longer emits. Good test.
- **No stale closure.** `targets` and `resolveActive` are rebuilt per effect run; the one value that
  must survive re-renders (`suppressUntilRef`) is correctly a ref, not state.
- **No perf problem.** 6 `getBoundingClientRect()` per animation frame, all reads with no interleaved
  writes, so no layout thrash. `setActiveSlug` is called on every resolve but React bails out via
  `Object.is` when the slug is unchanged, so there is no wasted render.
- **The tail clamp (`:74-78`) is justified** — a short final card genuinely never reaches the band.
- **The 700 ms suppression is justified** and correctly refreshed by the newest click, which
  `:237-260` pins.
- `items` in the dep array (`:112`) is a fresh array on every RSC payload, so the effect re-runs on
  each server render. Harmless (disconnect + re-observe), but a `items.map(i => i.slug).join()` dep
  would be free if you care.

The one over-build is the observer itself — see **M-3**.

**4 · `utils/award-name-images.ts` — right home.**
`utils/` at root already holds `i18n.ts`, `launch.ts`, `supabase/`; a frozen lookup table plus a pure
getter is exactly that category. `types/` can't hold it (it exports values), and a new `data/`
directory for one file is YAGNI. The extraction itself is a clean DRY win — the table was duplicated
in `awards-section.tsx`, and it also quietly **fixed** a wrong entry (Top Talent was declared 221×35;
the raster is 222×36), which `award-name-images.test.ts:44-50` now prevents from regressing by reading
the PNG header. That test is excellent.

**5 · `KudosSection` promoted to `components/` — correct, and complete.**
Matches the established shared-component convention (`site-header`, `site-footer`, `rules-panel*` all
live there). Verified both consumers import `@//components/kudos-section` and no stale copy or import
remains under `app/(home)/components/`.

**6 · Both loaders in `app/awards/page.tsx:31-34` — acceptable as-is.**
Zero runtime cost: both bundles are static ESM imports already in the module graph, and
`getHomeMessages()` only re-reads the same cookie. The mild smell is conceptual — `home.json` is now
a de-facto shared-chrome bundle that a second page depends on, so a homepage copy edit can silently
change `/awards`. If a third page needs the chrome, extract `locales/{vi,en}/common.json` for
`nav`/`account`/`footer`/`kudos`. Not now — that's speculative for two consumers.

---

## Shipped copy — verified correct

I had a second agent independently re-derive the values from the authoritative MoMorph frame
`zFYDgyj_pD` (the `.momorph/` files on disk are for a *different* screen — the "Thể lệ" rules modal —
and contain no award data, so they were fetched live) and diff every field NFC-normalised against
`locales/vi/awards.json`. **Zero discrepancies.** All six quantities, all eight prize entries, all
notes, all descriptions including paragraph splits, and all five labels match the design nodes.

| Award | Quantity | Prize | Note |
|---|---|---|---|
| Top Talent | 10 Cá nhân | 7.000.000 VNĐ | cho mỗi giải thưởng |
| Top Project | 02 Tập thể | 15.000.000 VNĐ | cho mỗi giải thưởng |
| Top Project Leader | 03 Cá nhân | 7.000.000 VNĐ | cho mỗi giải thưởng |
| Best Manager | 01 Cá nhân | 10.000.000 VNĐ | **none** ✓ |
| Signature 2025 - Creator | 01 Cá nhân hoặc tập thể | 5.000.000 + 8.000.000 VNĐ | cá nhân / tập thể |
| MVP | 01 Cá nhân | 15.000.000 VNĐ | **none** ✓ |

Best Manager's and MVP's missing notes were confirmed as genuinely *absent* nodes in those instances,
not hidden ones — the omission is right, not an extraction miss. Six places where the spec CSV
disagrees with the JSON all resolve in the JSON's favour against the design node (the CSV is the
stale artifact). **EN bundle:** faithful, consistently British-English, no `slug` translated,
`prizes`/`description` array lengths and note presence match VN per-index
(`awards-locale-parity.test.ts:20-38` pins this). Money format correctly localised
(`7.000.000 VNĐ` → `7,000,000 VND`).

One documentation nit, no code impact: `phase-02-awards-content-i18n.md:53` states the caption as
`"Sun* annual awards 2025"` (the stale spec casing). The shipped `"Sun* Annual Awards 2025"` matches
design node `313:8454` — **the code is right, the plan text is wrong.**

## The load-bearing contract — verified

The six card `id`s match the homepage deep links exactly, and it is pinned from four independent
directions, which is the right amount for a contract that fails silently:

- `awards-page.test.tsx:99-102` — DOM ids `toEqual([...AWARD_SLUGS])`
- `awards-page.test.tsx:241-251` — every `home.json` card slug (both locales) resolves to an
  `article#id` on the rendered awards page
- `awards-page.test.tsx:104-115` — the inverse: no nav `href` dangles
- `awards-locale-parity.test.ts:15-18` — both bundles carry exactly the frozen list, in order

Confirmed live against the running dev server: anonymous `curl /awards` → **200**, all six
`article id="…"` present in the HTML.

## Security — clean

- **Auth bypass:** none. `proxy.ts:17` lists `/awards` in `PUBLIC_ROUTES`; the page reads `user` only
  for `hasNotification` and `isAuthenticated` (`page.tsx:55-56`) and branches on nothing else.
  `awards-page.test.tsx:88-97` asserts the anonymous and signed-in renders are identical. The only
  auth-related concern is the availability one in **M-1**, which is the opposite of a bypass.
- **Injection:** no `dangerouslySetInnerHTML`, no `innerHTML`, no `eval` anywhere in the diff. All
  copy is JSX text children; React escapes it. The one dynamic selector is
  `CSS.escape(...)` in tests only. `document.getElementById(item.slug)` takes a value from the frozen
  union, never from user input.
- **Secrets:** none in the new files. No `process.env` reads added.
- **Data leaks:** no PII, no session token, no user field reaches the DOM — `isAuthenticated` is
  coerced to a boolean at `page.tsx:29`. No stack traces surfaced.
- **Input validation:** there is no external input on this route (no params, no search params, no
  form, no Server Action), so there is no boundary to validate. `getLocale()` allowlists the cookie
  (`utils/i18n.ts:56` — anything that isn't `"en"` falls back to `"vi"`), so a poisoned `NEXT_LOCALE`
  cannot select an arbitrary bundle.

## Accessibility & semantics

Good: one `<h1>` (hero) and six `<h2>`s with no skipped levels, asserted at
`awards-page.test.tsx:125-134`. `<article id={slug}>` per card is correct semantics for the anchors.
Second `<nav>` landmark carries a localised `aria-label`. Decorative art is `alt=""` throughout
(keyvisual, ring background, Kudos panel art) with the Root Further logo correctly named. Keyboard
path works — real anchors with real `href`s, `Enter` activation covered at
`award-category-nav.test.tsx:295-311`, and the mobile `overflow-x-auto` strip scrolls with focus since
every child is focusable. `prefers-reduced-motion` honoured in both places it matters (CSS at
`globals.css:41-45`, JS at `award-category-nav.tsx:125-126`) and tested.

Nits: **L-2** (duplicated `alt`), **L-5** (`lang="en"`), and `aria-current="true"` on the spy items
vs `aria-current="page"` in the header nav — both valid, but `"location"` is the more idiomatic value
for a scroll-spy and would read less like a second "current page" claim. Preference, not a defect.

`text-divider` (`#2e3940`) on `bg-ink` (`#00101a`) for the "Hoặc" separator word
(`award-meta-row.tsx:77`) is roughly 1.6:1 — well under 4.5:1. It's design-faithful and the word is
structural rather than informational (the two prize blocks are legible independently), so I'd leave
it; noting it so the choice is on the record.

## Test quality

Non-vacuous, and I checked specifically for tests that would pass with the behaviour removed:

- `award-name-images.test.ts:44-50` reads the real PNG IHDR bytes — cannot pass on a wrong dimension.
- `award-category-nav.test.tsx:262-293` counts geometry reads instead of watching for a React 19
  warning that no longer exists, and explicitly proves the wiring was live *before* unmount so the
  zero afterwards means "detached", not "never attached". This is the right instinct.
- `award-category-nav.test.tsx:341-352` asserts on class lists — normally a smell, but for a
  hover-only requirement (ID-10) the class list genuinely is where the behaviour lives, and the
  comment says so.
- `award-meta-row.test.tsx:71` distinguishes an empty-string note from a missing one — a real edge
  case, not padding.
- `awards-page.test.tsx:234-239` (negative locale-leak assertions) and `:241-251` (the homepage
  contract) are the two that would catch the expensive mistakes.
- Mocking in `awards-page.test.tsx:25-50` is limited to three genuine process boundaries
  (`next/headers`, the Supabase network call, the router context) with the reasoning written down.
  The hero, cards, nav, Kudos, header and footer all render for real.

**The one gap:** no test models the position a card actually rests at *after* `scrollIntoView`
honours `scroll-mt-*`. `mountCards` (`:22-58`) moves the scroll position but never applies the
scroll-margin, which is exactly the blind spot **H-2** hides in. Adding a `settleOn(index, offset)`
helper to that harness closes it.

Minor: `mockIntersectionObservers` (`vitest.setup.ts:56`) is a module-level array cleared only in
`award-category-nav.test.tsx`'s own `beforeEach`; other files that render the nav push into it and
never clear. Immaterial (vitest isolates per file), but it means the array is not a reliable
"observers for this test" signal outside that one spec.

## Positive observations

- Every source file under 200 lines; `award-card-detail.tsx` (139) split into `award-meta-row.tsx`
  (81) is the right seam, not an arbitrary one.
- The `mm:` node-id comments make the design provenance checkable rather than asserted.
- `AWARD_SLUGS` as a frozen `as const` tuple driving the type, the image table's key set, the parity
  test, and the page test is one source of truth doing four jobs.
- Reusing `award-bg.png` and `hero-keyvisual-bg.png` with different crops instead of exporting new
  rasters, with the reasoning written down at `awards-hero.tsx:17-21`.
- The `next/image` aspect-ratio false positive is diagnosed to the exact line in
  `next/dist/client/image-component.js` rather than suppressed. Correct call, correctly documented.
- Comments consistently explain *why* (the `-mt-2`/`top-0` reasoning at
  `award-category-nav.tsx:132-136`, the DOM-order note at `award-card-detail.tsx:39-40`), which is
  what makes the two stale ones (**M-2**) stand out.

## Recommended actions

1. **H-1** — add `data-scroll-behavior="smooth"` to `<html>` in `app/layout.tsx`. One line; fixes a
   site-wide regression.
2. **H-2** — raise `SPY_ROOT_MARGIN`/`SPY_BAND_TOP_PX` to 128, and extend `mountCards` with the
   post-jump resting offset so the mobile case is pinned.
3. **M-2** — correct the `scroll-padding-top` comment; state the "band line ≥ largest `scroll-mt`"
   invariant next to the constants so the two files can't drift again.
4. **M-1** — wrap `getUser()` in `try/catch` on `app/awards/page.tsx` and `app/(home)/page.tsx`.
5. **M-3** — decide on the observer: delete it (simpler, identical scroll behaviour) or document why
   it stays.
6. **L-1** — changelog + architecture entries before merge.
7. **L-2/L-3/L-4** — three small cleanups; batch them with the above.
8. **L-5** — separate ticket (`lang` needs the layout to read the locale cookie).

Nothing here blocks a merge except **H-1**, which is one line and affects every route.

## Not re-litigated

ID-0/ID-1 superseded ✓ · no `app/not-found.tsx` (tester D-1) ✓ · homepage `home.json` duplicate
blurbs (D-2) ✓ · three unreferenced SVGs matching the 8 pre-existing orphans (D-3) ✓ ·
`next/image` dev aspect-ratio false positive ✓ · `award-category-nav.test.tsx` over 200 lines ✓.
All reviewed, all agreed with. Two notes on those calls:

- **D-2 is now cheap and I'd take it in this branch.** The correct per-award descriptions exist in
  `locales/{vi,en}/awards.json` as of this diff. Leaving the homepage showing Best Manager's blurb
  under `signature-2025-creator` and `mvp` means a visitor who clicks through from a *wrong* summary
  to the right detail page sees the contradiction — and this branch is the one that makes the right
  copy available. The tester declined only to avoid landing a red test, which is the correct instinct
  for a tester and not a reason to ship the mismatch.
- The three orphan SVGs matching 8 pre-existing orphans is an *observed pattern*, not a convention
  anyone chose. Worth deleting all 11 in a separate chore rather than growing the set.

## Unresolved questions

1. **Is the mobile `scroll-mt-[120px]` value itself right?** The pinned strip measures roughly 56px
   (`py-2` + `p-4` + 20px line-height), so 120px overshoots by ~64px and leaves a visible dead band
   above the card even once **H-2** is fixed. Was 120 measured, or estimated? If estimated, ~72px
   works at both breakpoints and lets you drop the responsive variant entirely.
2. **`aria-current="true"` vs `"location"`** on the spy items — deliberate, or default?
3. **Does the design wrap any nav label to two lines?** If yes, the `\n` is missing from the bundle
   (**L-3**); if no, `whitespace-pre-line` and its JSDoc should go.
