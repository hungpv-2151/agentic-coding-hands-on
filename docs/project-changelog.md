# Project Changelog

All notable changes to this project are recorded here, most recent first.

## 2026-07-28

### feat: "Thể lệ" (Rules) panel

Branch: `feat/homepage-saa` (pending commit)

- New shared modal panel showing the Kudos programme rules (MoMorph screen `b1Filzi9i6`, Figma
  node `3204:6051`): three sections — Hero badge tiers for Kudos receivers
  (`components/rules-hero-tier-list.tsx`), the 6 collectible icons for Kudos senders
  (`components/rules-badge-grid.tsx`), and "Kudos Quốc Dân" — plus a footer offering "Đóng" and
  "Viết KUDOS" (`components/rules-panel-footer.tsx`). Assembled by `components/rules-panel.tsx`
  and typed by the new `types/rules.ts` (`RulesPanelContent`, `RulesHeroTier`, `RulesBadge`).
  Badge/hero-tier artwork is keyed by `slug` into `BADGE_ART`/`HERO_ART` maps in the respective
  components; a locale entry whose `slug` has no map entry renders the caption without artwork.
- The homepage floating action button's "Thể lệ" option (`app/(home)/components/floating-action-button.tsx`)
  changed from a dead `href="#"` link to a real button raising `onRulesClick`; its local icon copies
  were replaced by the shared `IconClose`/`IconPen` (`components/icons.tsx`). A new
  `app/(home)/components/home-floating-actions.tsx` owns the panel's open/close state so
  `app/(home)/page.tsx` stays a server component while still threading localized copy from
  `getHomeMessages()` down as `rulesContent`.
- New `utils/use-modal-dialog.ts` (`useModalDialog`) — **first modal-dialog primitive in this
  codebase**: wires `role="dialog"`/`aria-modal` semantics, Escape-to-close, body-scroll lock, and
  focus move-in/trap/restore-on-unmount onto a ref. `RulesPanel` is the first consumer; intended to
  be reused by future modals rather than each reimplementing focus/scroll handling.
- New `rules` copy block in `locales/{vi,en}/home.json`, typed in `types/i18n.ts`, flowing through
  the existing `getHomeMessages()` pipeline — no new i18n mechanism.
- **First test infrastructure in this repo:** Vitest + React Testing Library + jsdom
  (`vitest.config.ts`, `vitest.setup.ts`), scoped to `{app,components,utils,types,styles}/**/*.{test,spec}.{ts,tsx}`
  (excludes `.claude/**` so the agent kit's own Node test scripts aren't swept in). New npm scripts
  `test` (`vitest run`), `test:watch` (`vitest`), `test:ui` (`vitest --ui`), `test:coverage`
  (`vitest --coverage`). 43 tests passing, covering the rules panel components plus dialog a11y
  behavior (`components/rules-panel-a11y.test.tsx`).

**Impact:** additive — new modal panel + first reusable dialog primitive + first test harness for
the repo. No routing or gate changes; one pre-existing dead link (`href="#"`) on the FAB became a
real interactive control.

**Docs:** `docs/system-architecture.md` updated — Project layout table (test infra scripts,
`utils/use-modal-dialog.ts`), Components table (new Rules panel row), and a new "Modal dialogs"
subsection under Homepage documenting `useModalDialog` as the shared pattern for future modals.
`docs/features/` — no new per-feature doc added this pass (see `docs/features/login.md`'s existing
scope; this feature is homepage-owned, not a standalone route/screen with its own env/setup story).

## 2026-07-27

### refactor: shared active-nav component, homepage i18n threading, asset consolidation

Branch: `feat/homepage-saa` (pending commit)

- Fixed the header/footer active-nav-link bug (an always-truthy `link.href ? ... : ...` check never
  fell to the inactive branch) by extracting active-link detection into a new shared client
  component, `components/site-nav.tsx` (`usePathname()`, exact-match `pathname === item.href`),
  used by both `site-header.tsx` and `site-footer.tsx`. Header active state: gold text + underline +
  text-shadow glow. Footer active state: `bg-gold/10` pill + white text + `box-shadow: 0 0 6px 0
  rgba(250,226,135,1), 0 4px 4px 0 rgba(0,0,0,.25)`. Deleted the now-dead `types/navigation.ts` —
  the nav-item type lives as `SiteNavItem`, exported from `site-nav.tsx` itself. Footer also dropped
  a VN-only duplicate `/awards` link.
- Homepage i18n threading: `app/(home)/page.tsx` now calls `getHomeMessages()` instead of pinning to
  `homeMessages.vi` — the `NEXT_LOCALE` cookie now drives header nav/account menu, hero, awards,
  kudos, "Root Further" content, footer, and the FAB. New `rootFurther` copy (VN + EN) added to
  `types/i18n.ts` and `locales/{vi,en}/home.json`. Award-name graphics remain Vietnamese-only (baked
  into images, no EN raster exists) — the unconditional `vi` pin is gone, but bilingual parity isn't
  yet 100%.
- Asset consolidation: all raster images moved to `public/assets/images/`, all SVGs to
  `public/assets/icons/` — replacing the prior split across `public/{home,login,prelaunch}/`. Three
  byte-identical duplicate files were flattened; every code reference was rewritten to `/assets/...`.
  Added `user-profile-icon.svg`; the shared `IconUserProfile` glyph (`components/icons.tsx`) is now
  used by the account-menu profile button.
- Header right-cluster reordered to Notice → Language → Profile (16px gap); account-menu profile
  button restyled (`border-bronze`, `p-[10px]`, `rounded`), white when signed out / `#FAE287` when
  signed in.
- Verified: `tsc --noEmit`, `eslint`, and `next build` all pass; adversarial review found 0
  Critical/High findings.

**Impact:** UI fix + refactor, no routing or gate changes. Active-nav highlighting now actually
works (previously a no-op bug on both header and footer); homepage nav/hero/etc. now respect the
locale cookie instead of always rendering Vietnamese; every image/icon reference's path changed.

**Docs:** `docs/system-architecture.md` updated — Project layout table (new `site-nav.tsx`, dropped
`navigation.ts`, new `public/assets/{images,icons}` row), Components table (shared header/footer row
now covers `site-nav.tsx`), i18n section and Homepage section (homepage no longer pins to `vi`).
`docs/features/login.md` not touched — no nav/asset references there to update; its pre-existing
`/todo` staleness note (see the 2026-07-22 entry below) is unrelated and still open.

## 2026-07-23

### refactor: shared header/footer + layered project reorganization

Branch: `feat/homepage-saa` (pending commit)

- Whole-codebase structural reorg, **zero behavior change**: `lib/` deleted and split into four
  new root folders — `components/` (shared, variant-driven `site-header.tsx` / `site-footer.tsx`,
  `locale-switcher.tsx`, `language-selector.tsx`, `icons.tsx`), `locales/{vi,en}/{login,home,prelaunch}.json`
  (raw i18n string tables), `styles/` (`theme.css` Tailwind v4 `@theme` design tokens, `fonts.ts`
  shared `next/font` instances), `types/` (domain types), and `utils/` (`i18n.ts` loaders,
  `launch.ts`, `locale-actions.ts`, alongside the existing `utils/supabase/`).
- `/login` and `/` now render from the **same** `components/site-header.tsx` /
  `components/site-footer.tsx` (`variant: "login" | "home"`) instead of separate per-screen
  headers/footers; the homepage's static language button is now the same functional
  `LocaleSwitcher` used on login (homepage body copy stays Vietnamese-only, unchanged).
- Inline arbitrary Tailwind colors swapped to named `@theme` tokens (value-identical); 9
  module-scope Montserrat font loads consolidated into one shared `styles/fonts.ts` instance.
- Verified: `tsc --noEmit`, `eslint`, and `next build` all green; reviewer APPROVE-WITH-NITS.

**Impact:** refactor only — no route, gate, or rendering behavior changed. Purely file-location
and de-duplication.

**Docs:** `docs/system-architecture.md` updated (new "Project layout" section documenting the
root folders; component table, i18n section, and launch-gate references repointed from `lib/*` to
`components/`, `locales/`, `styles/`, `types/`, `utils/`). `docs/features/login.md` updated
(i18n source path only).

## 2026-07-22

### feat: SAA 2025 public homepage + site-open gate rewrite

Branch: `feat/homepage-saa` (pending commit)

- New public homepage at `/` (`app/(home)/page.tsx` + `app/(home)/components/*`), built from
  MoMorph/Figma ("Homepage SAA", node `2167:9026`): header (logo/nav/notification bell/locale
  switcher/account menu), hero (ROOT FURTHER + a ticking ceremony countdown + CTAs), "Root Further"
  editorial content, 6 award cards, Sun* Kudos block, footer, and a floating action button.
  Vietnamese-only this iteration (`lib/i18n/home-dictionary.ts`) — full bilingual support deferred,
  some editorial content (award titles baked into images, "Root Further" copy) has no EN
  translation yet.
- New env var `NEXT_PUBLIC_EVENT_AT` — the awards-ceremony instant the homepage hero counts down
  to. **Separate from** `NEXT_PUBLIC_LAUNCH_AT` (the site-open gate): the site can be open while the
  ceremony countdown is still ticking toward a later date. `getEventAt()` added to `lib/launch.ts`;
  documented in `.env.example`.
- New public stub routes `/awards`, `/kudos` ("coming soon", `app/coming-soon.tsx`) and an
  auth-guarded stub `/profile`, all linked from the new homepage.
- **Gate model rewritten** (`proxy.ts`, `lib/launch.ts`) — this changes prior login/prelaunch
  behavior from the 2026-07-21 entry below:
  - **Before** `NEXT_PUBLIC_LAUNCH_AT`: `/prelaunch` now blocks the **entire site for everyone**,
    authenticated or not — every route redirects there, including `/login` (previously the
    countdown itself required a session; now it renders with no auth check at all, since it has to
    block signed-out visitors too).
  - **After** launch: `/prelaunch` retires and redirects to `/` (was `/todo`); `/`, `/awards`, and
    `/kudos` are public; `/login` is reachable; every other route requires a session as before.
    `POST_LAUNCH_PATH` changed `/todo` → `/`.
  - Post-login destination (OAuth callback's default `next`, and `signInWithGoogle`'s `redirectTo`)
    changed `/todo` → `/`. `/todo` itself is untouched and still reachable by a signed-in user who
    navigates there directly — it's just no longer where anyone gets sent automatically.
- `app/prelaunch/page.tsx` auth guard removed (renders for signed-out visitors now);
  `app/prelaunch/countdown.tsx` redirects to `/` at zero (was `/todo`).

**Impact:** behavior change to every route via the rewritten gate — pre-launch now shuts out
`/login` entirely (not just protected routes), and the post-launch/post-login landing page moved
from `/todo` to `/`. `/todo` itself is unchanged and still works as a direct, signed-in-only page.

**Docs:** `docs/system-architecture.md` updated (routing/gate sections rewritten for the two-instant
model + public homepage + stub routes; a new "Site-open gate vs. homepage ceremony countdown"
section documents the `LAUNCH_AT`/`EVENT_AT` split). `docs/features/login.md` was **not** updated in
this pass — it still describes `/todo` as the default post-login destination and needs a follow-up;
`docs/system-architecture.md` is the current source of truth for post-login routing in the interim.

**Verification:** see `plans/reports/tester-260722-1621-saa-homepage-verification.md` and
`plans/reports/reviewer-260722-homepage-saa-routing-i18n.md`.

## 2026-07-21

### feat: pre-launch countdown gate

Branch: `main` (pending commit)

- New `/prelaunch` route: a countdown screen gated the same way as `/todo` (requires a signed-in
  session). Client component `app/prelaunch/countdown.tsx` renders LED-style DAYS/HOURS/MINUTES
  tiles (2-digit zero-padded, days never truncate), ticks every second, and auto-redirects to
  `/todo` once the configured instant passes.
- `lib/launch.ts` adds a pure `getLaunchStatus()` helper (`"unset" | "before" | "after"`) reading
  the single env var `NEXT_PUBLIC_LAUNCH_AT` (an absolute ISO-8601 instant) — shared by `proxy.ts`
  (server-side gating) and `app/prelaunch/page.tsx` (rendering decision).
- `proxy.ts` extended beyond its existing auth gating to add a launch gate:
  - Signed-out → only `/login` is reachable; every other route 307s to `/login` (this replaces the
    prior `/todo`-only protected-route allowlist with default-deny for all routes but `/login`).
  - Signed-in + before launch (or `NEXT_PUBLIC_LAUNCH_AT` unset/unparseable) → confined to
    `/prelaunch`; all other routes 307 to `/prelaunch`. On `"unset"`, `/prelaunch` itself renders a
    plain 403 fallback (no bespoke design exists for that state yet).
  - Signed-in + after launch → `/prelaunch` and `/login` bounce to `/todo`; the rest of the app
    resumes normal (pre-existing) auth-gate behavior.
- `.env.example` documents `NEXT_PUBLIC_LAUNCH_AT` with an example UTC+7 instant.
- VN/EN copy via a new `lib/i18n/prelaunch-dictionary.ts`, following the existing
  `login-dictionary.ts` pattern (no i18n framework, `NEXT_LOCALE` cookie).

**Impact:** behavior change to every route, not just `/todo` — `proxy.ts`'s signed-out gate went
from an allowlist of protected routes to default-deny (only `/login` reachable while signed out).
Existing `/todo` and `/login` auth-redirect behavior is unchanged once the launch gate resolves to
`"after"`.

**Verification:** `tsc --noEmit`, `eslint`, and `next build` all clean; signed-out gate verified at
runtime; code review found no Critical/High findings; a hydration-mismatch risk in the countdown
digits (server-seeded vs. client-seeded clock) was found and fixed with a targeted
`suppressHydrationWarning` plus an immediate mount-time correction tick.

### fix: language dropdown flags + z-index stacking

Branch: `feat/login-page-supabase`

- `app/login/components/language-selector.tsx` now shows a flag icon for both locale options
  (VN and EN) on the trigger and in the dropdown, matching the MoMorph design — EN previously
  rendered as text only (`public/login/en-flag.svg` added).
- `app/login/components/login-header.tsx` header raised from `z-10` to `z-30` so the dropdown
  (absolutely positioned inside the header's stacking context) paints above the hero `<main>`
  (`z-10`) instead of underneath it; the dropdown was previously unclickable.

### refactor: remove dev email/password login, Google-only auth

Branch: `feat/login-page-supabase`

- Deleted `app/login/dev-email-signin.tsx` and removed `signInWithEmail` / `EmailSignInState`
  from `app/login/actions.ts` — only `signInWithGoogle` and `setLocale` remain.
- Removed the dev form usage from `app/login/page.tsx`; Google is now the sole sign-in method,
  in both UI and code.
- `supabase/config.toml` → `[auth.email] enable_signup` reverted to `false` (was `true` to support
  the dev fallback's transparent sign-up-then-sign-in). `skip_nonce_check = true` stays under
  `[auth.external.google]` — still required for local Google sign-in.
- Docs updated: `docs/features/login.md` (auth methods, local run steps) and
  `docs/system-architecture.md` (component table, removed the now-stale "Server Action security
  note" about `signInWithEmail`'s prod gate).

## 2026-07-20

### feat: SAA 2025 login page with Supabase auth

Branch: `feat/login-page-supabase`

**Shipped:**

- Pixel-faithful `/login` screen (SAA 2025 design) with VN/EN copy driven by a lightweight
  dictionary (`lib/i18n/login-dictionary.ts`) and a `NEXT_LOCALE` cookie — no i18n framework.
- Google OAuth sign-in via Supabase (`@supabase/ssr`): `signInWithGoogle` server action →
  `app/auth/callback/route.ts` exchanges the code for a session → redirect to `/todo`.
- Dev-only email/password fallback (`signInWithEmail`) so the full
  login → session → redirect → logout loop is testable locally without Google credentials. Hidden
  from the UI outside development and rejected server-side in production.
- Minimal protected `/todo` page: shows the signed-in user's email and a logout button; re-checks
  the session server-side independent of the route guard (defense in depth).
- `proxy.ts` (Next.js 16 renamed `middleware.ts` → `proxy.ts`) refreshes the Supabase session
  cookie on every request and redirects unauthenticated users off `/todo`, authenticated users off
  `/login`.
- Supabase local config (`supabase/config.toml` `[auth.external.google]`) and `.env.example`
  documenting the required `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

**Post-review security hardening** (adversarial review, see
`plans/reports/reviewer-260720-1823-login.md`):

- **Open-redirect fix (CWE-601):** `app/auth/callback/route.ts` now validates the `next` query
  param — must start with a single `/` and not match `/[/\\]` — before redirecting, closing an
  authority-confusion payload (e.g. `next="@evil.com"`) that could send users off-origin after a
  valid OAuth code exchange.
- **Prod-gated dev action:** `signInWithEmail` (`app/login/actions.ts`) now returns an error
  immediately when `NODE_ENV === "production"`, instead of relying solely on the UI hiding the
  form. Server Actions are directly invokable regardless of what renders, so the gate had to move
  server-side.
- Fixed a login/signup fall-through bug where a failed `signInWithPassword` call unconditionally
  attempted `signUp`, which could redirect on signup calls that returned no session; the action now
  only redirects when a session actually comes back.
- Route matching in `proxy.ts` made segment-safe (`pathname === r || pathname.startsWith(r + "/")`)
  so future sibling routes (e.g. `/todoist`) aren't misclassified as protected/auth routes.
- Corrected a misleading comment in `proxy.ts` (guard fails *closed* for protected routes, not
  "open" as previously commented) and added `console.error` logging when `getUser()` fails.

**Verification:** `npm run build`, `tsc --noEmit`, and `eslint` all clean; manual UI/Playwright
smoke test passed (VN/EN switching, protected-route redirect, dev sign-in form). See
`plans/reports/tester-260720-1823-login.md` and `plans/reports/reviewer-260720-1823-login.md`.

**Known limitations:** real Google OAuth and real Supabase session flows were not exercised
end-to-end in review (no live Supabase instance / OAuth credentials in the test environment).
