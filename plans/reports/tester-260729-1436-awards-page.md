# Tester Report — Awards Page (`/awards`)

Date: 2026-07-29 · Branch `feat/awards-page` · No commit made.
Plan: `plans/260729-1141-awards-page/` · MoMorph frame `zFYDgyj_pD` (Figma `313:8436`).

## Test Results Overview

| Gate | Command | Exit | Result |
|---|---|---|---|
| Unit/integration | `npx vitest run` | 0 | **157 passed / 13 files**, 0 failed, 0 skipped |
| Types | `npx tsc --noEmit` | 0 | clean |
| Lint | `npx eslint .` | 0 | clean |
| Build | `npm run build` | 0 | compiled 2.4s, 11/11 static pages, 0 warnings |

Suite duration 3.09s. Baseline was 80 tests → **+77 added**. No `.only`, no `.skip`, no snapshots.

### Tests added

| File | Cases | Status |
|---|---|---|
| `app/awards/components/awards-hero.test.tsx` | 9 | NEW — component had zero tests |
| `app/awards/components/award-meta-row.test.tsx` | 10 | NEW — component had zero tests |
| `utils/award-name-images.test.ts` | 28 | NEW — extracted util had zero tests |
| `components/kudos-section.test.tsx` | 7 | NEW — shared component had zero tests |
| `app/awards/awards-page.test.tsx` | 17 | NEW — page composition + locale e2e |
| `app/awards/components/award-category-nav.test.tsx` | 11 → 17 | +6 edge cases appended |

No source file was modified. Only test files added/edited.

### On testing `app/awards/page.tsx` — I did render it, and here is why that is honest

The async Server Component IS tested (17 cases). Three modules are faked, each a real
process boundary rather than behaviour under test:

- `next/headers` `cookies()` — the request-scoped store. Driving it **is** the locale test;
  no page logic is stubbed.
- `@/utils/supabase/server` — a network call to the auth service.
- `next/navigation` — the router/pathname context the App Router injects.

The real hero, six cards, category nav, Kudos panel, header and footer all render. The page is
invoked as `render(await AwardsPage())`. This buys the assertions no per-component test can make:
anchor ids vs. nav hrefs, nav labels vs. card titles, ring alternation, divider-on-all-but-last,
heading tree across the whole document, locale reaching every region at once.

**Verified non-vacuous by mutation** (source reverted byte-exact after each, md5-confirmed):

| Mutation | Tests that failed |
|---|---|
| `imageSide` forced to `"left"` | 1 (`alternates the ring side…`) |
| `best-manager` → `best-managers` in `locales/vi/awards.json` | 9 across 3 files |
| dropped `removeEventListener("scroll", …)` cleanup | 2 (incl. the new unmount test) |

Note: the new unmount test originally asserted "no console.error", which **cannot fail** — React 19
removed the unmounted-setState warning. Rewritten to count `getBoundingClientRect` reads before vs.
after unmount; it now genuinely catches a leaked listener (proven above).

## The 15 MoMorph test cases

| ID | Area | Verdict | Evidence |
|---|---|---|---|
| ID-0 | Direct URL, authenticated | **SUPERSEDED** | Asserts `/he-thong-giai`; locked route is `/awards`. Authenticated render verified: page test *renders identically whether or not there is a session*. |
| ID-1 | Unauthenticated → login redirect | **SUPERSEDED** | Route is genuinely public, **not** "fixed" to match. `proxy.ts:17` `PUBLIC_ROUTES` includes `/awards`; cookie-less `curl` → **200**. Page test renders in full with `user: null`. |
| ID-2 | From main menu | **PASS** | Header nav → `/awards`, `aria-current="page"` on it and not on siblings (page test). Keyboard tab path: logo → About → Awards → Kudos → Notifications → VN → Profile → category nav. |
| ID-3 | Overall layout | **PASS** | DOM order header → hero(title) → nav+cards → Kudos → footer. Nav is `position: sticky` (measured), 178px left column at `lg`+, pinned strip below. |
| ID-4 | Title block | **PASS** | Caption above a rule, then gold `<h1>`. Casing settled against the authoritative node `313:8454` = **"Sun\* Annual Awards 2025"** — the implementation matches the *design*; the test case's lowercase wording is the deviation (see D-4). |
| ID-5 | Menu list, 6 items in order | **PASS** | Page test asserts nav labels == award titles in frozen `AWARD_SLUGS` order. |
| ID-6 | All 6 award figures | **PASS** (documented deviation) | Every figure matches the brief exactly (parity test + page test read them off the shipped bundle). Top Talent unit is **"Cá nhân"**, not the test case's "Đơn vị" — confirmed correct against design nodes `I313:8467;214:3532` and `I313:8469;214:3532`; the `Đơn vị` strings in the frame are un-overridden master-component defaults on other card instances. Matches `clarifications.md`. |
| ID-7 | Award image 336×336 | **PASS** | Measured in browser: all six rings exactly `336x336`. |
| ID-8 | Sun\* Kudos banner | **PASS** | Title, "Phong trào ghi nhận", body, "Chi tiết" all present. The encouragement line lives inside the description paragraph (design node `I335:12023;313:8423` composes it that way), preserved by `whitespace-pre-line` — now pinned by a test. |
| ID-9 | Click each menu item | **PASS** | Measured per click: card top lands at **72–73px**, exactly one active, `color` + `border-bottom` both gold `rgb(255,234,158)`. MVP lands at 432px because the document is bottom-clamped — correct, and the highlight still reads MVP. |
| ID-10 | Hover highlight | **PASS** | Measured: `rgb(255,255,255)` → `rgb(255,234,158)` + `gold/10` background. Class-level guard test added. |
| ID-11 | Active-state exclusivity | **PASS** | `activeCount === 1` across all clicks in browser; unit tests cover click, scroll, and the click-settle suppression window. |
| ID-12 | "Chi tiết" → Kudos page | **PASS** (destination is a stub) | `href="/kudos"`, navigation lands on `/kudos` → renders "Sun\* Kudos / Coming soon." The stub is per-plan scope, not a defect of this page. |
| ID-13 | Invalid section id | **PASS** | Two unit tests: inert for a slug with no card (no throw, no console output), and correct spying when only some cards exist. Plus a page test proving no nav entry can dangle. 0 console errors in browser. |
| ID-14 | Failed navigation | **PARTIAL** | Happy path is sound (`/kudos` = 200). But there is **no custom `app/not-found.tsx`** — `/awards/nope` → Next's stock 404, and an unknown top-level path → **307 to `/login`**, never a friendly 404. See D-1. |

## Defects found

| # | Sev | Where | Finding |
|---|---|---|---|
| D-1 | MED | project-wide (no `app/not-found.tsx`) | No custom 404. ID-14's "friendly 404" is unmet: `/awards/nope` → stock Next 404; unknown top-level paths → `307 /login` (`proxy.ts:87`), which reads as "log in" rather than "no such page". Pre-existing, not introduced here, but it is what blocks ID-14. |
| D-2 | MED | `locales/{vi,en}/home.json` → `awards.cards`; same in `app/(home)/components/awards-section.tsx:19-21` | **Homepage** award grid shows Best Manager's blurb three times: `best-manager`, `signature-2025-creator`, `mvp` share one description, in *both* locales. Only 4 of 6 are distinct. Pre-existing (plan 260722), but the correct per-award copy now exists in `locales/{vi,en}/awards.json` — the fix is a copy-across. Not fixed here (homepage copy, outside this branch's scope). |
| D-3 | LOW | `public/assets/icons/icon-nav-target.svg`, `icon-prize.svg`, `icon-quantity.svg` | Three new SVGs added to `public/` are **never served** — the glyphs ship inline via `components/icons.tsx`, which only mentions the filenames in provenance comments. Dead assets. |
| D-4 | LOW | `locales/{vi,en}/home.json` → `awards.caption` | Homepage eyebrow is `"Sun* annual awards 2025"`; awards page is `"Sun* Annual Awards 2025"`. Design node `313:8454` says title case, so the **homepage** is the one adrift. Two casings for the same string across adjacent surfaces. |
| D-5 | LOW | repo root: `awards-1440-full.jpeg`, `awards-stacked-full.jpeg`, `awards-mobile-390.jpeg`, `awards-stacked-780.jpeg` | 884 KB of untracked verification screenshots sitting in the repo root; they will be swept into a `git add .`. Delete or gitignore before commit. |
| D-6 | LOW | `components/site-nav.tsx` | Three `<nav>` landmarks on `/awards`; only the category nav is named. Header and footer navs have no `aria-label`, so AT users hear three indistinguishable "navigation" landmarks. Also two elements carry `aria-current="page"` (header + footer both mark the active route). Pre-existing. |
| D-7 | LOW | `components/icons.tsx` (`IconTarget`, `IconDiamond`, `IconLicense`) | Purely decorative inline SVGs lack `aria-hidden="true"`, unlike `account-menu.tsx`'s `PersonIcon`/`ChevronIcon` which set it — so the intent exists but is applied inconsistently. |
| D-8 | INFO | `app/awards/components/award-card-detail.tsx:86-96` | The next/image aspect-ratio warning (3 of 6 graphics, dev only) **is** the documented false positive. Verified: rendered ratios track natural ratios to 3 decimals (e.g. 6.1678 vs 6.1667); the warning fires because rounded `img.width` shrank while `img.height` rounded back to the declared value. The source comment says "4 decimals" — it is 3. Cosmetic doc nit only. |

### Suspicions raised and then retracted (do not act on these)

- **"Hash navigation overshoots / does not scroll."** False. My first measurements ran in a
  **background** browser tab, where Chrome throttles `requestAnimationFrame` to ~1 fps, so every
  smooth scroll was sampled mid-animation. Re-measured on the foreground tab (62 fps confirmed):
  in-page anchor click → **72px**, `location.hash =` assignment → **73px**, fresh load of
  `/awards#best-manager` → settles at **72px** at both 750px and 1440px viewports. No defect.
- **"`backdrop-blur-[32px]` + `mix-blend-screen` tank scroll performance."** Unproven and withdrawn.
  The A/B (effects on vs. forced off) returned an identical 1 fps — i.e. the harness, not the CSS,
  was the bottleneck. I have **no** valid performance measurement for this page; see Unresolved.
- **"The 4.47 MB `hero-keyvisual-bg.png` is a payload defect."** No. `next/image` serves it as a
  92 KB webp; total image weight for `/awards` is **126 KB**. Raw source file size only.

## Cross-surface regression checks (the two refactors)

- **`KudosSection` moved** `app/(home)/components/` → `components/`: both importers point at the new
  path, no stale reference anywhere in `app/ components/ utils/`. Homepage renders it live —
  `kudos-logo` visible, `h2`s = `["Hệ thống giải thưởng", "Sun* Kudos"]`, 0 console errors.
- **`award-name-images.ts` extracted**: homepage grid renders all **6** graphics, each visible with
  ratio matching its natural ratio, no horizontal overflow. All 6 `/awards#slug` deep links present
  and every one resolves to a real anchor (asserted for both locales in the page test).
- New `utils/award-name-images.test.ts` reads each PNG's IHDR header and asserts the declared
  `width`/`height` equal the raster's true intrinsic size — the thing next/image actually checks.
  All six match (222×36, 232×35, 232×64, 232×30, 232×54, 116×52).

## Coverage

No coverage provider is installed (`@vitest/coverage-*` absent; `npm run test:coverage` would
prompt to install). I did not add one — that is a dependency decision, not mine to make on a branch
I must not commit. Coverage was instead reasoned structurally: every module under `app/awards/`,
plus `components/kudos-section.tsx` and `utils/award-name-images.ts`, now has direct tests, and the
page itself is rendered end to end. Nothing in the awards feature is now untested.

**Deliberately not tested, with reasons:**

- Pixel-exact typography/colour tokens — Tailwind class assertions would restate the source, not
  verify it. Covered by browser measurement instead (ring 336×336, gold `rgb(255,234,158)`).
- Mobile layout at 390px in vitest — jsdom has no layout engine; media queries cannot be
  exercised honestly. Verified in-browser at 750px (below `lg`: sticky strip, `overflow-x: auto`,
  `scrollWidth 1209 > clientWidth 670`), and the orchestrator covered 390px.
- `SiteHeader`/`SiteFooter`/`LocaleSwitcher`/`AccountMenu` internals — shared chrome owned by
  earlier plans. They render for real inside the page test but are not separately specified here.
- A test for D-2 (duplicate homepage descriptions) — it would fail today, and I will not land a red
  test or weaken it. It belongs with the copy fix; the assertion to add is
  `new Set(cards.map(c => c.description)).size === 6`.

## Recommendations (priority order)

1. Fix D-2 — copy the six real descriptions from `locales/*/awards.json` into `home.json`, and land
   the uniqueness assertion above with it.
2. Add `app/not-found.tsx` (localized, styled) to close ID-14. Consider whether an unknown path
   should 404 rather than `307 → /login` in `proxy.ts:87` — leaking "this route exists but you're
   not allowed" vs. "no such page" is also a small information-disclosure question.
3. Delete D-5's four root JPEGs and D-3's three unused SVGs before committing.
4. Add `aria-label` to the header/footer navs (D-6) and `aria-hidden="true"` to the three
   decorative glyphs (D-7).
5. Install `@vitest/coverage-v8` and set an 80% threshold so this is measured, not argued.

## Unresolved questions

1. **Performance is unmeasured.** My throughput numbers were invalid (background-tab rAF
   throttling) and I withdrew them. If scroll smoothness on the six blurred/blended cards matters,
   it needs a real profile on a foreground tab against a **production** build — the dev build's
   double-rendering makes any dev measurement meaningless. I did not do this.
2. **Should the category nav write the hash to the URL?** It calls `preventDefault()`, so clicking a
   section never updates the URL — the position is not shareable or bookmarkable, and back/forward
   do not step between sections. Probably deliberate (no history spam), but it is a product choice
   nobody has recorded in `clarifications.md`.
3. **VN nav labels are English.** `home.nav` in the `vi` bundle ships "About SAA 2025" / "Awards
   Information" / "Sun* Kudos" untranslated while `generalStandards` *is* translated
   ("Tiêu chuẩn chung"). Test case ID-2 says the menu item reads "Hệ thống giải". Intentional design
   choice, or an unfinished translation pass? Pre-existing either way.
4. **ID-12's destination.** `/kudos` is a "Coming soon" stub, so ID-12's "trang Sun\* Kudos được mở
   với thông tin chi tiết" is only half satisfied. Confirming that is expected scope.
