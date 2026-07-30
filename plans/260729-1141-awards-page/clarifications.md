# Clarifications — Awards Page (`/awards`)

MoMorph: [Hệ thống giải](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/zFYDgyj_pD)
· screenId `zFYDgyj_pD` · Figma node `313:8436`
Source data: 23 specs + 15 test cases downloaded from the frame.

## Session 2026-07-29

- Q: Test cases ID-0/ID-1 specify URL `/he-thong-giai` with unauthenticated → `/login` redirect, but the codebase already has `/awards` as a PUBLIC route with 3 inbound link sites. Which wins? → A: Keep `/awards`, public. Test cases ID-0/ID-1 are SUPERSEDED by the locked routing decision in plan 260722-1418-homepage-saa. No `proxy.ts` change.
- Q: The design's award descriptions are long VN paragraphs plus quantity/prize strings. How should EN be handled? → A: Auto-translate everything into a new `locales/{vi,en}/awards.json` bundle. Consistent with the locked decision in plan 260727-1436 ("auto-translate everything; award-name graphics stay VN"). The ring graphics carry English words already, so nothing is stranded.
- Q: Spec C says nav click → smooth scroll + gold active state; test ID-11 only checks click. Should the active state follow manual scrolling too? → A: Scroll-spy + click. `IntersectionObserver` in a Client Component updates the active item on scroll; click still jumps. Satisfies ID-9/ID-10/ID-11 and keeps the highlight honest.
- Q: The Figma frame is desktop-only (1200px two-column). What should small screens do? → A: Stack below `lg` — cards go single-column full-width; the 6-item nav becomes a horizontally-scrollable sticky strip beneath the header. Keeps the page's only jump-navigation usable on phones.

## Resolved without asking (scout-first)

- Anchor slugs are already fixed by `app/(home)/components/awards-section.tsx`, which deep-links `/awards#${slug}`: `top-talent`, `top-project`, `top-project-leader`, `best-manager`, `signature-2025-creator`, `mvp`. The page MUST use exactly these ids.
- Header nav highlighting needs no work: `SiteNav` uses `usePathname`, so `variant="home"` on `/awards` highlights "Awards Information" on its own.
- `KudosSection` (`app/(home)/components/kudos-section.tsx`) is already fully props-driven and matches the awards-page Kudos block → promote it to shared `components/` rather than copying it.
- Sticky-header hash offset uses `scroll-padding-top` on `html` (or `scroll-margin-top` per target) — the documented Next 16 mechanism for `scrollIntoView`-based hash navigation (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`).

## Open discrepancy (flagged, not blocking)

- Spec `D.1` text and test ID-6 say Top Talent quantity is "10 **Đơn vị**"; the rendered design image shows "10 **Cá nhân**". Per MoMorph rule "MCP design data is authoritative", the frame image/node wins → use "Cá nhân", confirmed against node `313:8467` during implementation.

## Post-review reconciliation, 2026-07-29

- Q: Tester D-2 / reviewer flag — homepage `home.json` duplicates Best Manager's blurb under `signature-2025-creator` and `mvp`, in both locales. Is this a code bug to fix on this branch? → A: No. Root cause traced to the **source Figma design itself** — nodes `I2167:9080;214:1022` and `I2167:9081;214:1022` both carry the identical text "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm". The code faithfully transcribes the design. This is an upstream design/content defect, not a code fix — raise with the design owner, do not patch `home.json` to diverge from the design node. **→ SUPERSEDED 2026-07-30: the user reviewed this and asked for the fix anyway; see "Follow-ups completed on request" below. The root-cause finding still stands — the design is the divergent source and still needs correcting.**
- Q: Reviewer H-1 — global `scroll-behavior: smooth` regresses SPA navigation site-wide under Next 16. Add `data-scroll-behavior="smooth"` to `<html>` (reviewer's suggested one-liner), or remove the global rule? → A: Removed the global rule entirely. `app/globals.css` now carries no `scroll-behavior`/`scroll-padding-top` at all, just an explanatory comment; in-page smoothness is opted into per-interaction via `scrollIntoView({ behavior: "smooth" })` in `award-category-nav.tsx`. Simpler than carrying a site-wide attribute for one page's need.
- Q: Reviewer H-2 — scroll-spy band constant (96) sat below the mobile `scroll-mt-[120px]`, mis-highlighting the previous card below `lg`. Fix? → A: Raised `SPY_BAND_TOP_PX`/`SPY_ROOT_MARGIN` to 128 (≥ both the 72px desktop and 120px mobile offsets), matching the reviewer's proposed fix exactly.

## Unresolved questions carried forward (not decided, not blocking)

- Should the category nav write the clicked slug to the URL hash? Currently `preventDefault()`s, so position is not shareable/bookmarkable and back/forward don't step between sections. Nobody has made this call.
- ~~Is the mobile `scroll-mt-[120px]` value measured or estimated?~~ **RESOLVED — it was measured, and 120px is correct.** The reviewer's "~56px" figure assumed single-line nav items. In the real pinned strip all six labels wrap, so `getBoundingClientRect().height` is **104px** at 390px CSS width (verified in-browser). 120px clears that with 16px to spare; the reviewer's suggested 72px would park the card *behind* the strip. The responsive variant must therefore stay: 72px is right at `lg`+ (side column, no overlay), 120px below it.
- `aria-current="true"` (spy items) vs `aria-current="location"` — reviewer's suggestion, not acted on.
- VN nav labels ("About SAA 2025", "Awards Information", "Sun* Kudos") ship untranslated while other `home.json` strings are translated. Pre-existing, intentional or unfinished — not determined here.

## Follow-ups completed on request, 2026-07-30

The user reviewed the three deferred items and asked for all three. Delivered:

- Q: Custom localized 404 (MoMorph ID-14 was PARTIAL)? → A: Shipped `app/not-found.tsx` +
  `locales/{vi,en}/not-found.json` + `getNotFoundMessages()`, styled after `app/coming-soon.tsx`.
  `not-found.tsx` not `global-not-found.tsx` (single root layout, no top-level dynamic segment).
  ID-14 now PASSES. Caveat recorded: `proxy.ts` still sends signed-out visitors on unknown paths
  outside a public prefix to `/login`, so the 404 is reached under `/awards/…`, `/kudos/…`, or when
  signed in. `/_not-found` is now dynamic rather than static because it reads the locale cookie.
- Q: `<html lang>` following the locale? → A: `app/layout.tsx` is now async and reads `getLocale()`.
  Verified in-browser: `lang="vi"` by default, `lang="en"` with the cookie set, on both a normal
  route and the 404.
- Q: Homepage duplicate blurbs, given the duplication exists in the Figma design itself? → A: Fixed
  anyway, on the user's explicit call. The replacements are **condensed from the first sentence of
  each award's authoritative long description** in `locales/*/awards.json` (real design content),
  not newly authored, and restyled to the one-line "Vinh danh …" / "Honoring …" form the other five
  cards use. **The design remains the divergent source and still needs an upstream correction** —
  the code now intentionally disagrees with nodes `I2167:9080;214:1022` and `I2167:9081;214:1022`.

### Self-inflicted bug caught during verification

The first attempt at the homepage fix used a textual replace-first on a string that occurred three
times, which **rotated the assignments by one**: `best-manager` got Signature's summary, Signature
got MVP's, MVP kept the original. It passed a "all six now distinct" check — distinctness is the
wrong assertion for a rotation. Caught in browser verification, refixed with a per-slug structural
edit, and pinned by `utils/home-awards-copy.test.ts`, which asserts each summary contains an
award-specific phrase (mutation-verified: reintroducing the rotation fails 2 tests).

