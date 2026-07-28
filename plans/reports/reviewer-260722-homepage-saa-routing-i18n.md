# Reviewer Report — SAA 2025 Homepage (feat/homepage-saa)

Scope: pending working-tree diff — `proxy.ts`, `lib/launch.ts`, `app/auth/callback/route.ts`,
`app/login/actions.ts`, `app/prelaunch/{page,countdown}.tsx`, `app/(home)/**` (new), `app/awards`,
`app/kudos`, `app/profile`, `lib/i18n/home-dictionary.ts`, `app/coming-soon.tsx`, `.env.example`.
~1050 LOC across ~20 files, all under the 200-line standard (max: account-menu.tsx at 199).

## Overall Assessment
Routing/gate rewrite is correct and matches the plan's gate matrix exactly — traced all branches
(before/unset/after × auth/unauth × `/`, `/login`, `/prelaunch`, protected, public) and found no
bypass, no open-redirect regression, no auth-check gap. The one real gap is **task completeness**:
the homepage i18n dictionary was authored bilingual per spec but the page never wires most of it
in, and — because the cookie the switcher writes is shared across the whole site — this is
reachable today, not hypothetical.

## Critical Issues
None found.

## High Priority

### 1. Home dictionary mostly unwired → reachable mixed-language homepage
`plans/260722-1418-homepage-saa/phase-04-routing-i18n-logic.md:40` and
`phase-05-integration-test-review.md:12` explicitly require "VN/EN bundles for every homepage
string" wired into the page. `lib/i18n/home-dictionary.ts:37-115` does contain full EN/VI content
for `hero` (event date/place/livestream), `awards` (title + 6 cards), `kudos`, and `footer`. But
`app/(home)/page.tsx:49-64` only threads through `t.hero.comingSoon`, `t.hero.{days,hours,minutes}`,
`t.account`, and `t.fab` — `<RootFurtherContent />`, `<AwardsSection />`, `<KudosSection />`,
`<SiteFooter />` are all called with **zero props**, so they fall back to their own hardcoded
Vietnamese defaults (`app/(home)/components/awards-section.tsx:77-79`,
`kudos-section.tsx:26-30`, `site-footer.tsx:33-34`, `root-further-content.tsx:29-32`) regardless of
locale. `award-card.tsx:54` ("Chi tiết") is hardcoded inline with no prop path to localize at all.

This isn't just "homepage ships VN-only" (the framing in the task brief) — it's reachable *today*
as a mixed-language render: `/login`'s locale switcher (`app/login/actions.ts` `setLocale`,
wired via `app/login/locale-switcher.tsx`) already writes the shared `NEXT_LOCALE` cookie that
`getHomeMessages()` reads (`lib/i18n/home-dictionary.ts:125`). Repro: set locale to EN on
`/login`, then land on `/` (public after launch). Result: FAB flips to "Rules"/"Write KUDOS" and
account menu flips to "Log out" (both correctly wired), while the hero date/venue/livestream line,
"Hệ thống giải thưởng" section, "Sun* Kudos" block, and footer copyright stay hardcoded
Vietnamese. That's a half-wired i18n state beyond what's already disclosed, and it will surprise
whoever picks this up next assuming the EN translations are live because they exist in the file.

**Fix:** either wire the remaining sections (`t.hero`, `t.awards`, `t.kudos`, `t.footer`) into their
components in `page.tsx`, or — cheaper given explicit scope pressure — trim the dictionary to only
the keys actually wired and leave a one-line TODO/plan note that hero/awards/kudos/footer
localization is deferred, so the unused translations don't silently rot out of sync with future
copy changes.

## Medium Priority
None.

## Low Priority

### 2. Notification bell has no interaction
`clarifications.md:6` records: "Bell opens an empty/placeholder panel." `site-header.tsx:109-119`
renders the bell button with no `onClick` — clicking it does nothing (not even an empty panel).
Cosmetic gap against a recorded decision, not a functional bug.

### 3. `/todo` orphaned
`app/todo/page.tsx` still exists, still auth-guarded correctly, but nothing in the new homepage
links to it (old post-login destination was replaced by `/`). Not broken, just dead code — fine to
leave or delete in a follow-up per YAGNI.

## Edge Cases Found / Verified Clean
- **Gate matrix, full trace** (`proxy.ts:63-90`): before/unset → everything (incl. `/`, `/login`)
  → `/prelaunch` for both auth states; after → `/prelaunch`→`/`; authed `/login`→`/`; unauth
  protected route→`/login`; public routes (`/`,`/awards`,`/kudos`) render for everyone. Matches
  plan Success Criteria exactly, no bypass found.
- **Open redirect** (`app/auth/callback/route.ts:13-17`): default changed `/todo`→`/`, validation
  regex (`nextParam.startsWith("/") && !/^\/[/\\]/.test(nextParam)`) untouched — still rejects
  `//evil.com` and `/\evil.com` payloads. No regression.
- **`/profile` defense-in-depth** (`app/profile/page.tsx:9-17`): re-checks `getUser()` server-side
  independent of the proxy gate, redirects unauth to `/login`. Correct.
- **No Supabase leakage**: grepped `app/(home)/**` — only `app/(home)/page.tsx` imports
  `@/utils/supabase/server`; every presentational component (`site-header`, `account-menu`,
  `hero-countdown`, `floating-action-button`, etc.) is clean, auth flows only through props.
- **FAB `z-100` utility** (`floating-action-button.tsx:107`): verified by compiling
  `app/globals.css` through the project's actual `@tailwindcss/postcss` — Tailwind v4's dynamic
  z-index utilities do generate `.z-100 { z-index: 100 }` (confirmed via direct postcss build, not
  guessed). **Not a bug** — the flagged concern is resolved, FAB will render above the `z-20` header
  and other content.
- **Hero countdown hydration** (`hero-countdown.tsx:80-89`): SSR seed + client re-derive on mount,
  `suppressHydrationWarning` on the digit span only — correct pattern, matches the established
  `prelaunch/countdown.tsx` precedent. Garbage/missing `NEXT_PUBLIC_EVENT_AT` → `remainingFrom`
  returns `0` → `toTimeParts` → `00/00/00`, no crash. Verified.
- **Server action as prop** (`page.tsx:42` `onLogout={logout}` → `account-menu.tsx:190`
  `onLogout?.()`): valid Next.js pattern — `"use server"` actions passed to Client Components
  serialize as action references, not a live closure-over-server-context bug.
- **Route matcher (`matchesRoute`, `proxy.ts:95-98`)**: segment-safe (`/awards` doesn't
  false-match `/awardsFoo`), verified against `PUBLIC_ROUTES`/`AUTH_ROUTES`.
- **Account menu gold tint** (hover/focus vs. permanent "current route" highlight) — per task
  brief, judgment call, not re-reported as a defect.

## Positive Observations
- Gate rewrite is genuinely careful: comments call out the two-instant model
  (`LAUNCH_AT` vs `EVENT_AT`) and the risk of conflating them; `lib/launch.ts:26-33` keeps them
  fully separate functions.
- `redirectPreservingCookies` correctly carries refreshed Supabase cookies onto gate redirects —
  prevents session loss on the bounce.
- Defensive double-check in `prelaunch/page.tsx:27-32` (re-verifying `launchAt` isn't null even
  though `status==="before"` implies it) — good "don't trust the invariant" instinct, explicitly
  commented.
- All new files stay well under the 200-line budget; kebab-case throughout; no secrets in the
  `.env.example` diff (only instructional comments + example ISO instants).

## Recommended Actions
1. (High) Decide and execute on Finding #1: either wire `t.hero/t.awards/t.kudos/t.footer` into
   their components, or trim the dictionary + document the deferral, so the codebase doesn't carry
   translated strings that silently never render.
2. (Low) Either wire the bell to an empty placeholder panel (per clarifications.md) or drop the
   `hasNotification` dot until it does something, so behavior matches the recorded decision.
3. (Low, optional) Delete `app/todo/*` if truly superseded, or leave a comment noting it's an
   intentional legacy route.

## Metrics
- Files reviewed: ~24 (9 modified, ~15 new)
- LOC: ~1050 (feature diff only)
- Type Coverage / Lint: build+tsc+lint reported green (not independently re-run; trusted per brief)
- Test Coverage: 0% — no test files exist for `proxy.ts`/`lib/launch.ts`/routing in the repo
  (only prior plan/report markdown documenting manual test cases). Not a blocker for this review
  but flagging since Phase 05's own success criteria calls for tester sign-off.
- Critical: 0 · High: 1 · Medium: 0 · Low: 2

## Unresolved Questions
- Is the mixed-language homepage (Finding #1) acceptable for this iteration's demo, or should it be
  fixed before merge? Given the plan explicitly calls for full bilingual wiring, recommend a product
  call on whether to finish the wiring now or explicitly re-scope it out.

**Status:** DONE_WITH_CONCERNS
**Summary:** Routing/security gate rewrite is correct and safe (no bypass, no open-redirect
regression, `/profile` defense-in-depth intact, no Supabase leakage). One High finding: the
homepage i18n dictionary is authored bilingual per plan but mostly unwired, producing a reachable
mixed-language render today via the existing `/login` locale-switcher cookie — broader than the
disclosed "language switch not wired" framing. Two Low polish items (bell placeholder, orphaned
`/todo`).
**Concerns/Blockers:** High finding #1 above — recommend a decision before merge, not a hard block.
