# Project Changelog

All notable changes to this project are recorded here, most recent first.

## 2026-07-31 (later)

### feat: Profile page (`/profile`)

Branch: `main` (pending commit)

- New "Profile bản thân" screen (MoMorph screenId `3FoIx6ALVb`, Figma node `362:5037`) — **one route,
  two faces.** No `?id` renders the signed-in viewer's own profile; `?id={profileId}` renders another
  Sunner's, which is where the board's own links already point (`app/kudos/use-board-interactions.ts`
  → `openProfile`). Replaces the `ComingSoon` stub that had stood at `/profile` since the 2026-07-22
  homepage entry. Self view: keyvisual hero (avatar, name, department, Hero tier badge, hoa-thị
  stars), a 6-slot badge collection (all greyed — the Secret Box that awards them is deferred, same
  treatment as the board sidebar), a personal statistics card, and a KUDOS section with a
  Received/Sent dropdown over an infinite-scroll feed. Other-Sunner view: the same hero and badge row
  (heading switches to a neutral, non-possessive form), but the whole statistics card is REPLACED by
  a write-Kudo bar (`ProfileWriteBar` → the existing `KudoModalContainer`, that person pre-selected as
  recipient) and the KUDOS section offers Received only.
- **Sent is self-only, for a privacy reason.** `public.kudos_feed` masks `sender_id` when a Kudo is
  anonymous, but `public.profile_kudos_stats.kudos_sent` counts those Kudos because it reads the base
  table — so rendering "Đã gửi (25)" beside 20 visible cards on a stranger's profile would publish how
  many Kudos that person sent anonymously. Other profiles therefore offer no Sent option and no sent
  count at all (`ProfileView.counts.sent` is `null`, never `0`) — the leak is closed by removing the
  surface, not by adjusting the number.
- **A new database object.** `supabase/migrations/20260731152000_create_own_sent_kudos_feed.sql` adds
  `public.own_sent_kudos_feed` — a definer view (`security_invoker = false`) whose column list is
  IDENTICAL to `public.kudos_feed`, so the existing row mapper (`board-kudo-mapper.ts`) works
  unchanged. Two differences from `kudos_feed`: the filter `where sender_id =
  public.current_profile_id()` lives INSIDE the view — that is the security boundary, deliberately
  not in application code, so one Sunner cannot request another's sent list — and sender fields are
  not masked, because every row in it belongs to whoever is reading. `anon` is explicitly revoked
  (the predicate would return zero rows for it anyway, but the revoke says the decision out loud
  rather than leaving it to that accident); `authenticated` gets select only. This exists because a
  `.eq("sender_id", me)` filter against `kudos_feed` silently drops the caller's own anonymous Kudos.
- `utils/profile/profile-view.ts` is the ONE place that relaxes `utils/kudos/board-stats.ts`'s rule
  against taking a profile id from a request — this page legitimately needs another person's counters
  for their badge tier and stars. Justified on three grounds the module's own comment spells out:
  `profile_kudos_stats` carries counts, not identities; it is already granted to `authenticated`; and
  `/profile` is session-gated. The stats CARD itself stays caller-only.
- New modules: `app/profile/{page,profile-screen,use-profile-interactions,actions,profile-directions}`,
  `app/profile/components/*` (5 presentational components: hero, badge row, stats card, write bar,
  KUDOS section header), `types/profile.ts`,
  `utils/profile/{profile-target,profile-view,profile-feed,profile-badges}.ts`,
  `locales/{vi,en}/profile.json` + a new `getProfileMessages()` (`utils/i18n.ts`).
- **Shared code extended, backward compatible:** `KudoModalContainer` gained an optional
  `presetRecipient` prop (defaults to `null`; existing call sites — homepage FAB, board write bar —
  pass nothing and are unaffected); `BoardFeedLoader`'s `filters` prop became a `loadPage(cursor)`
  callback so the board and the profile feed share one infinite-scroll implementation instead of two
  that could drift apart; `AllKudosSection`'s `eyebrow`/`title` became optional so the profile page
  can supply its own section header (`ProfileKudosHeader`, which also carries the direction dropdown)
  instead of rendering a duplicate one.
- Malformed or unknown `?id` → 404 (`getProfileTarget`'s UUID check runs before any query — an
  unvalidated id reaching a `uuid` column would otherwise 500); a self `?id` canonicalizes to the self
  view rather than showing a stranger's version of your own page.
- `npx tsc --noEmit`, `npm run lint` (0 errors, 1 harmless warning), `npx vitest run` (709 tests / 49
  files, was 584/37), and `npm run build` all pass — `/profile` lists as dynamic in the build output,
  the same reason `/kudos` does (a TTL-bounded signed image URL on any card with an attachment). New
  SQL evidence script
  `plans/260731-1423-profile-page/evidence/verify-own-sent-feed-is-caller-scoped.sql` (7/7 assertions)
  proves the view is definer, column-identical to `kudos_feed`, `anon`-revoked, and that two different
  caller sessions get disjoint "sent" results. Reviewer verdict: SEALED, 0 critical.

**Impact:** additive — new private route replacing a stub, no gate change (`/profile` stays absent
from `PUBLIC_ROUTES`, unchanged). One new migration (the 10th in this repo) and one new grant
decision layered on the existing Kudos schema; no existing table, view, or policy was altered.
`KudoModalContainer`, `BoardFeedLoader`, and `AllKudosSection` are now shared by three call sites
(homepage, board, profile) instead of two — a future change to any of the three now needs to consider
all of them.

**Known limitations:** the profile page's signed-in interactive behavior (heart toggle, Secret Box
button, a real submit through the pre-filled compose modal) inherits the same not-browser-verified gap
as the board and the compose modal before it — this project is Google OAuth-only with no scriptable
local sign-in. What *was* verified: `tsc`/lint/tests/build all green, and the SQL evidence script
proving the new view's caller-scoping live against a local database. Badge unlocking, the Secret Box,
and moderation status (`ProfileKudoStatus`) remain unbuilt, matching the same deferrals already
recorded for the Kudos Live Board.

**Docs:** `docs/system-architecture.md` updated — Components table (the former "Auth-guarded stub"
row replaced with the real Profile page entry), a new "Profile page" subsection under "Data layer"
covering `own_sent_kudos_feed` and the `profile-view.ts` relaxation, the Project layout `utils/`
group, and the Test infrastructure total (709/49). `docs/features/kudos.md` — one cross-reference
added noting `/profile` as a second consumer of `profile_kudos_stats` and of the new view.
`docs/deployment.md` — a short note that a 10th migration now ships; the file's existing pre-deploy
checklist (verified against an earlier commit) is left otherwise untouched.

## 2026-07-31

### feat: Kudos Live Board (`/kudos`)

Branch: `feat/kudos-live-board` (pending commit)

- New "Sun* Kudos - Live board" (MoMorph screenId `MaZUn5xHXZ`, Figma node `2940:13431`) replaces the
  `ComingSoon` stub at `/kudos`. **Public to read, signed-in to interact**, VN default with EN
  available. Five sections: hero + write bar (reuses `KudoModalContainer` unchanged) + Sunner search;
  a HIGHLIGHT KUDOS carousel of the 5 most-hearted Kudos with hashtag/department filters that narrow
  the whole page; an interactive SPOTLIGHT word cloud (d3-cloud, pan/zoom); an infinite-scroll ALL
  KUDOS feed; a personal stats sidebar. `/kudos/[id]` (Kudo detail) ships as the new `ComingSoon`
  stub, keeping card/Spotlight links honest.
- **`anon` was granted read access it never had.** The Viết Kudo plan's stance was "signed-out
  visitors get nothing"; this plan reverses that for the board on a locked decision (MoMorph test
  case `71b3ef43`) — the board is meant to run signed-out on a screen at the event. New migration
  `20260731105000_grant_public_kudos_board_reads.sql` grants `anon` select on the masked
  `kudos_feed`/`profile_kudos_stats` views plus `departments`/`kudo_hashtags`, and column-scoped
  grants on `hashtags` (never `created_by`) and `profiles` (never `email`/`user_id`).
- **Anonymity re-verified against a public reader, not just a signed-in one.** Four side doors stay
  closed: `kudos` (author-only RLS, unchanged), `kudo_images` (author-only, unchanged),
  `hashtags.created_by` (withheld by column grant), `storage.objects.owner` (owner-only, unchanged) —
  plus a new one, `kudo_hearts.weight` (withheld — it would leak the admin special-day calendar by
  inference). The rewritten `kudos_feed` (now 21 columns) masks every sender field together —
  name, avatar, department, and both reputation counters — because a small department plus an exact
  Kudos count fingerprints a "masked" sender on its own.
- **Realtime uses a masked broadcast, not `postgres_changes` on `kudos`.** That table's author-only
  RLS makes a plain subscription useless, and widening it would stream `sender_id` for every
  anonymous Kudo to every browser. A new trigger (`20260731105100_broadcast_new_kudos.sql`) calls
  `realtime.send()` with only `{ kudoId }`; the client re-fetches through `kudos_feed`. Heart-count
  changes use plain `postgres_changes` on `kudo_hearts` instead — safe, since a heart row names the
  hearter, not the sender.
- **Image paths never reach a client.** `utils/kudos/signed-image-urls.ts` (`server-only`) reads
  paths from `kudo_images` and signs them with the service-role client in one module; `kudos_feed`
  exposes `image_count` only.
- New tables/views: `departments` (~50-code catalog, FK'd from `profiles.department`, previously
  free text), `kudo_hearts` (composite PK — one heart per user per Kudo — with a frozen `weight`
  column so un-hearting claws back exactly what was credited), `heart_special_days` (admin config, no
  client grants), `profile_kudos_stats` (definer view), and the extended `kudos_feed`. Two
  deliberately different reputation scales render on the same card: Hero badge tiers key on
  **distinct senders** (1-4/5-9/10-20/>20), hoa-thị stars key on **total Kudos received** (10/20/50,
  spec B.3.2) — `utils/kudos/board-hero-tier.ts`.
- **Keyset pagination** (`utils/kudos/board-feed-cursor.ts`), not offset — a live feed shifts every
  offset as Kudos arrive mid-scroll.
- **Deferred on purpose:** Secret Box, prize grants, rank-up tracking, and the "Mở quà" dialog have no
  data model or design — the sidebar renders those rows as `0` with the button visibly disabled. The
  second sidebar leaderboard the spec names is not built (the design shows one list). All locked
  decisions, not oversights — see `clarifications.md`.
- **Three bugs found and fixed during tempering:** a hydration mismatch on every highlight card
  (`bodyHtml` was rendered inside a `<p>`; Tiptap output already contains one, and a nested `<p>` is
  invalid HTML — fixed to a `<div>`); a HIGH-severity carousel crash where a stale `currentIndex`
  survived a filter change and indexed past the shortened `items` array (fixed by clamping during
  render, two regression tests added, confirmed to fail without the fix); a MEDIUM wheel-zoom no-op
  where `preventDefault()` inside a React `onWheel` handler was silently ignored because React
  registers that listener `{ passive: true }` (fixed with a native `{ passive: false }` listener,
  re-verified by dispatching a real wheel event).
- 9 migrations apply cleanly from scratch, with and without `SUPABASE_EXTRA_SEEDS`; `npm run lint`
  and `npx tsc --noEmit` clean. 584 tests passing across 37 files (was 383/21). New evidence:
  `evidence/verify-anon-read-masking.sql` (13 assertions) and `evidence/verify-heart-clawback.sql` (7
  assertions, run as the `authenticated` role) — both re-run live during review, not re-trusted from
  the plan. Signed-out board browser-verified at 1440px, 0 console errors.

**Impact:** widens the public read surface for the first time in this repo — `anon` now reads Kudos,
profiles (display columns only), and hashtags, none of which it could before. No route or gate
change (`/kudos` was already in `PUBLIC_ROUTES`, just rendering a stub); the widening is entirely at
the database grant layer. The compose modal, its schema, and its write-side RLS are unchanged.

**Known limitations:** Secret Box/prizes/rank-up and the second leaderboard remain unbuilt (see
above); Kudo detail (`/kudos/[id]`) is still a stub; signed-in UI (heart toggle, real sidebar
numbers, the write bar's actual submit) was not browser-verified — this project is Google OAuth-only
with no scriptable local sign-in — and is instead proven at the RLS layer by
`verify-heart-clawback.sql` running as `authenticated`.

**Docs:** `docs/system-architecture.md` updated — intro paragraph, Components table (new Kudos Live
Board row, Public stubs row repointed to `/kudos/[id]`), Test infrastructure total (584/37), and a
new "Kudos Live Board" subsection under "Data layer" covering the `anon` grants, the four
(now five) anonymity side doors, the masked-broadcast realtime design, departments/hearts/the two
reputation scales, signed image URLs, keyset pagination, deferred scope, and the three tempering
bugs. `docs/features/kudos.md` updated — retitled to cover both the compose modal and the board, new
"The Kudos Live Board" section (sections, reputation display, anonymity, deferred scope), local setup
extended with the board's dev seed (`zz-kudos-live-board.sql`) and seed-order note, evidence scripts
extended with the two new SQL scripts, "what was not verified" extended to the board.

## 2026-07-30 (later)

### fix: profiles identity model + login domain restriction

Branch: `feat/viet-kudo-modal` (pending commit)

**Reported bug:** "first Google login leaves `department` empty, so you cannot search or select a
Kudo recipient." **The stated cause was wrong, and getting that straight mattered for the fix.**
`department` is display-only — it is selected and rendered by recipient search, but never filters
anything. Proven on a fresh local DB: backfilling `department` on the first Sunner's row still
returned 0 search results; removing the search's exclude-self clause instead returned 1. The real
cause: `public.profiles` was keyed 1:1 on `auth.users.id`, so it only ever contained people who had
already logged in, and `utils/kudos/search-profiles.ts` excludes the caller from recipient search —
so the very first Sunner to sign in searched a directory containing only themselves, which
exclude-self then emptied out.

- **`public.profiles` is now a roster, not a mirror of `auth.users`**
  (`supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql`, rewritten): its own
  `id uuid primary key default gen_random_uuid()`; new `user_id uuid unique references
  auth.users(id)`, NULL until first sign-in; `email extensions.citext not null unique` as the natural
  key. A roster row with no `user_id` is now a valid Kudo recipient — that is the fix. `handle_new_user`
  links an incoming login to its existing roster row by email (preserving `department`, which Google
  never supplies) and only inserts when no roster row matches.
- New `public.current_profile_id()` translates `auth.uid()` to a roster id. **Every RLS policy and
  `submit_kudo` now compare against it instead of `auth.uid()`** — those are no longer the same value.
  `verify_kudo_image_paths` and the Storage SELECT policy still use `auth.uid()` directly, correctly
  — storage ownership is an auth identity, not a roster id.
- The `public.profiles` column grant now also withholds `user_id`, for the same reason it already
  withheld `email` — it maps a roster row to an auth identity.
- **Login restricted to `@sun-asterisk.com`, in three layers:** `app/login/actions.ts` passes Google
  `hd` + `prompt=select_account` (a UI hint, not the guard); `app/auth/callback/route.ts` re-checks
  server-side after the code exchange and on failure signs out, deletes the just-created `auth.users`
  row via a new service-role client (`utils/supabase/admin.ts`, backed by the existing
  `SUPABASE_SECRET_KEY`), and redirects to `/?auth_error=domain`; `public.is_allowed_sunner_email()` +
  the `profiles_email_is_sunner` CHECK constraint hold even if application code is bypassed. Shared
  TypeScript definition: `utils/auth/sunner-domain.ts`. The SQL predicate (`like
  '_%@sun-asterisk.com'`) and the TypeScript predicate were found to diverge once — an earlier bare
  `'%@...'` predicate accepted an empty local part that the TypeScript side rejected — fixed by adding
  the leading underscore.
- New first-ever toast in this repo (`components/toast.tsx`, `role="alert"`, 8s auto-dismiss paused
  on hover/focus) plus `app/(home)/components/auth-error-toast.tsx`, which strips the query param via
  `history.replaceState` so a refresh doesn't re-fire it. Copy under `authError` in
  `locales/{vi,en}/home.json`. The homepage now reads `searchParams` as a Promise (Next 16).
- Dev seed (`supabase/seeds/dev/sunner-roster.sql`) now seeds 10 roster rows with departments, only 3
  of which get `auth.users` rows, so the link-on-login path is exercised locally.
- 383 tests passing across 21 files (was 366/19); `npm run lint`, `tsc --noEmit`, and `next build`
  all clean.

**Impact:** schema change to the first migration this repo shipped, not additive — `profiles.id` is
no longer `auth.users.id`, which every RLS policy and the `submit_kudo` RPC had to be updated for.
Login is newly restricted to Sun* addresses; a rejected sign-in now dead-ends back on the homepage
with an explanatory toast instead of silently landing signed-in on a non-Sun account (it couldn't
have before — this is a new restriction, not a regression fix).

**Docs:** `docs/system-architecture.md` updated — "Data layer" gains a "Roster identity model"
subsection and a "Login domain restriction" subsection, the GRANT-vs-RLS section notes the
`user_id` withholding, Components table gains the Toast row, test count corrected to 383/21.
`docs/features/kudos.md` updated — local-setup/roster notes and the login restriction/rejection UX.
`docs/features/login.md` updated — domain restriction, the three enforcement layers, rejection UX,
and the `SUPABASE_SECRET_KEY` dependency.

## 2026-07-30

### feat: "Viết Kudo" modal + this repo's first database layer

Branch: `feat/viet-kudo-modal` (pending commit)

- New Kudos submission form (MoMorph screenId `ihQ26W78P2`, Figma node `520:11602`) on the public
  homepage: recipient autocomplete, a required "Danh hiệu" title, a Tiptap rich-text body with
  `@`-mention autocomplete, 1–5 hashtags (curated catalog + free-text), 0–5 image uploads, an
  anonymous toggle, and a real submit that persists to Supabase. Reachable from two places that call
  the same `openKudoModal()` in `app/(home)/components/home-floating-actions.tsx`: the FAB's "Viết
  KUDOS" button (wiring the stub left by the 2026-07-28 Rules-panel feature) and the Rules panel
  footer's own "Viết KUDOS" button. A signed-out click routes to `/login` instead of opening the
  modal (test case ID-1) rather than letting a visitor fill in a form the Server Action would only
  reject. Bilingual VN/EN via new `locales/{vi,en}/kudos.json` + `getKudosMessages()`.
- **This repository's first database schema.** Supabase had been auth-only (zero migrations) until
  four new migrations under `supabase/migrations/`: `profiles` (+ `on_auth_user_created` trigger
  mirroring `auth.users`, `pg_trgm` GIN index for recipient search), `hashtags`, `kudos`,
  `kudo_hashtags`, `kudo_images`, `kudo_mentions`, the `kudos_feed` read view, a private
  `kudo-images` Storage bucket, and the `submit_kudo` RPC (one transaction across four tables). Dev
  seeding: `supabase/seeds/common/hashtags.sql` (loaded on every reset) and
  `supabase/seeds/dev/sunner-roster.sql` (opt-in via `SUPABASE_EXTRA_SEEDS`, so the recipient/mention
  autocompletes have something to search locally without real sign-ins).
- New deps: Tiptap 3.29.2 (`@tiptap/react`, `core`, `pm`, `starter-kit`, `extension-mention` —
  `extension-link` deliberately not added, `StarterKit` already bundles a link mark),
  `sanitize-html` (server-side stored-XSS boundary for the Kudo body), `server-only`.
- 366 tests passing across 19 files (was 169/14) — new suites cover the modal, its a11y behavior,
  HTML sanitization, and input validation; `npm run lint` and `tsc --noEmit` clean. Two new Vitest
  shims: `server-only` aliased to its no-op build (so a client component importing a Server Action
  doesn't pull the real guarded module into jsdom), and a shared `mockRouter` export from the
  `next/navigation` mock.
- **"Danh hiệu" was built as a required field despite having no spec item or test case among the 26
  MoMorph specs / 57 test cases on the frame** — the design shows it with a red asterisk, and MoMorph
  design data is authoritative per this project's rules. Flagged for the design owner to add the
  missing spec/test-case rows (see `docs/features/kudos.md`).
- **Four anonymity defects were found and fixed before this branch is considered done** — all four
  are the same class of bug: something derived from `sender_id` leaking through a path the feed view
  itself doesn't cover. Found by testing the migrations against the local stack rather than by
  reading the SQL:
  1. `kudos_feed` was drafted as an *invoker* view; invoker semantics inherit the caller's RLS on
     `kudos` (author-only select), so the "feed" would have returned nothing but the caller's own
     Kudos. Corrected to `security_invoker = false` (definer).
  2. RLS policies existed with no table-level `GRANT`s, so every authenticated insert failed
     outright (`permission denied for table`) — a GRANT and a policy are both required, one gates
     table access, the other gates row visibility.
  3. The Storage object-path scheme put the uploader's uid in the path
     (`${auth.uid()}/…`), which would have leaked into every signed URL and unmasked an anonymous
     sender via their own attachment. Corrected to random paths, ownership tracked through
     `storage.objects.owner` instead.
  4. Found during review by deliberately hunting for one more of the same class:
     `hashtags.created_by` de-anonymised a sender who invented a new tag while sending anonymously,
     reachable via `kudos_feed → kudo_hashtags → hashtags.created_by` with a table-wide grant.
     Closed with a column-level GRANT withholding `created_by` — demonstrated live (the join returned
     the sender's uid next to a `null` `sender_id`) before and after the fix.
- **Adversarial review found one more of the same class and three mediums, all fixed pre-merge**
  (see `plans/reports/reviewer-260730-0933-kudo-modal.md`):
  - **H1 — `profiles.email` was readable company-wide**, despite the app never rendering one and a
    comment in `search-profiles.ts` claiming otherwise. Confirmed live before the fix. Closed with a
    column-level GRANT exposing only `id, full_name, avatar_url, department, created_at` (and
    narrowing `update` to the three display fields) — the same instrument as defect 4 above, since
    RLS restricts rows, not columns.
  - **M1** — a lost (not rejected) server response could have stripped images off a Kudo that had
    actually committed; now only a *definite* server rejection triggers image cleanup.
  - **M2** — mention-search debounce state was module-scoped, so two concurrent editors would have
    cancelled each other's timers; moved into a per-instance closure.
  - **M3** — a stale "not fully wired yet" comment and an untested Rules-panel → modal handoff; three
    tests added, including the signed-out → `/login` redirect (previously only checked in a browser).
- **Not verified in a browser:** the modal was never rendered against a real signed-in session, and
  no real end-to-end submit was exercised — this project is Google OAuth-only and no credentials
  were available in the test environment (three attempts to fake a session were correctly refused;
  see `plans/260730-0831-viet-kudo-modal/evidence/browser-verification.md`). The database/RPC layer
  is instead proven directly by two SQL evidence scripts
  (`evidence/verify-kudos-rls.sql`, `evidence/verify-submit-rpc.sql`) and the component layer by the
  Vitest suite. **A human should open the modal once while signed in before this ships.**

**Impact:** additive — new modal on an existing public route, no routing/gate change. But this is
the first feature to add persistence: every later Kudos screen (Live Board, View Kudo, `/kudos`
itself) inherits this schema, its RLS/grant shape, and in particular the storage-read constraint
below.

**Known limitations / open questions for the design owner:** no destination URL for the "Tiêu chuẩn
cộng đồng" (Community Standards) link in the editor toolbar; whether the anonymous-name field is
required and its max length is assumed (optional, 50 chars) rather than specified; whether a Sunner
can send a Kudo to themselves is assumed **no** (enforced by `kudos_no_self`); title/body max lengths
(100/5000 chars) are assumed, not spec'd. Full list in
`plans/260730-0831-viet-kudo-modal/clarifications.md` → "Open questions for the design owner". The
Storage SELECT policy is owner-only by design (see `docs/system-architecture.md` → "Data layer") —
the future Live Board / View Kudo read path must mint signed URLs server-side rather than widen it.

**Docs:** `docs/system-architecture.md` updated — new "Data layer" section (tables, the anonymity
model, GRANT-vs-RLS with the two column-level grants, storage, Server Actions boundary, `submit_kudo`
RPC, new deps), Components table (new Kudo modal row), i18n section (`kudos.json` /
`getKudosMessages`, the error-key convention), Test infrastructure (366/19 total, two new shims).
New `docs/features/kudos.md` — screen entry points, fields, local setup (including the demo Sunner
roster seed), evidence scripts, and the open design questions above.

## 2026-07-29

### feat: Awards page (`/awards`)

Branch: `feat/awards-page` (pending commit)

- New `/awards` route — "Hệ thống giải thưởng SAA 2025" (MoMorph screenId `zFYDgyj_pD`, Figma node
  `313:8436`) — replaces the `ComingSoon` stub. `app/awards/page.tsx` is an async Server Component
  composing the shared `SiteHeader`/`SiteFooter` around a hero, a sticky category nav, six award
  detail cards (ring image alternating left/right), and the Sun* Kudos block. Stays a **public**
  route (`PUBLIC_ROUTES` in `proxy.ts`, no gate change); bilingual VN/EN via the existing
  `NEXT_LOCALE` cookie pipeline. Only the category nav (`app/awards/components/award-category-nav.tsx`)
  is a Client Component — it drives a scroll-spy via `IntersectionObserver`.
- New locale bundle + loader: `locales/{vi,en}/awards.json` and `getAwardsMessages()`
  (`utils/i18n.ts`), following the established per-locale-per-feature JSON pattern; typed by a new
  `AwardsMessages` in `types/i18n.ts`.
- `types/awards.ts` expanded: `AWARD_SLUGS` — a frozen `as const` tuple of the six award slugs
  (`top-talent`, `top-project`, `top-project-leader`, `best-manager`, `signature-2025-creator`,
  `mvp`) — is now the single source of truth driving the `AwardSlug` type, the image lookup table's
  key set, and the test suite, plus new `AwardPrize`, `AwardQuantity`, `AwardDetail` types. These six
  ids are load-bearing: `app/(home)/components/awards-section.tsx` deep-links `/awards#${slug}` from
  the homepage award grid, so the card `id`s must equal `AWARD_SLUGS` exactly — pinned by tests from
  four independent directions.
- `components/kudos-section.tsx` — the Sun* Kudos promo block, promoted out of
  `app/(home)/components/` and now shared by both `/` and `/awards`.
- `utils/award-name-images.ts` — the award-name raster lookup table extracted out of a duplicate in
  `awards-section.tsx`, now shared by the homepage grid and the awards detail cards. The extraction
  also corrected a wrong dimension for Top Talent (declared 221×35, the actual raster is 222×36) —
  this was already live on the homepage, not new to this branch.
- `getUser()` on both `/awards` (`app/awards/page.tsx`) and `/` (`app/(home)/page.tsx`) is now
  wrapped in `try/catch`, mirroring `proxy.ts`'s existing "public routes still render on an auth
  outage" intent — previously a Supabase outage could 500 either public page.
- **Two HIGH findings from adversarial review fixed before merge** (see
  `plans/reports/reviewer-260729-1559-awards-page.md`):
  - The global `scroll-behavior: smooth` that had been added to `app/globals.css` was removed rather
    than kept. Next.js 16 no longer neutralises a global `scroll-behavior` during SPA route
    transitions unless `<html data-scroll-behavior="smooth">` is present, so the global rule would
    have animated every in-app `<Link>` navigation site-wide, not just in-page jumps on `/awards`.
    The per-card `scroll-mt-[120px] lg:scroll-mt-[72px]` offset is the only scroll-offset mechanism
    that remains.
  - The scroll-spy's band constant (`SPY_BAND_TOP_PX` / `SPY_ROOT_MARGIN` in
    `award-category-nav.tsx`), previously 96px, is now 128px — below 96 the spy highlighted the
    *previous* award instead of the one just scrolled/jumped to, on any viewport under `lg` (where
    the card's `scroll-mt` is 120px).
- **Three follow-ups landed on request after review**, each previously deferred:
  - `app/not-found.tsx` — a localized 404 (new `locales/{vi,en}/not-found.json` +
    `getNotFoundMessages()`), styled to match `app/coming-soon.tsx`. Closes MoMorph test case ID-14.
    `not-found.tsx` rather than the experimental `global-not-found.tsx`, since this app has a single
    root layout and no top-level dynamic segment. Note `/_not-found` moves from static to dynamic in
    the build output because it reads the locale cookie. Reach is bounded by `proxy.ts`: signed-out
    visitors on an unknown path outside a public prefix are still sent to `/login` before routing
    reaches the 404 — that redirect is untouched.
  - `app/layout.tsx` — the root layout is now `async` and sets `<html lang>` from `getLocale()`,
    replacing the hardcoded `lang="en"`. Fixes WCAG 3.1.1 for the site's Vietnamese-default copy.
  - `locales/{vi,en}/home.json` — the homepage grid previously repeated Best Manager's summary under
    `signature-2025-creator` and `mvp`. It faithfully transcribed the Figma design, which contains
    that duplication (nodes `I2167:9080;214:1022` and `I2167:9081;214:1022`); the replacements are
    condensed from each award's authoritative long description in `locales/*/awards.json` rather than
    newly authored. **The design remains the divergent source and still needs an upstream fix.**
    A first attempt at this rotated the assignments by one (find-and-replace on a string that
    occurred three times), which a distinctness check did not catch — `utils/home-awards-copy.test.ts`
    now asserts each summary mentions its own award.
- 169 tests passing across 14 files (`npx vitest run`); `tsc --noEmit`, `eslint`, and `next build`
  all clean.

**Impact:** additive — new public route, no auth/gate change. `components/kudos-section.tsx` and
`utils/award-name-images.ts` are now shared dependencies of both `/` and `/awards`, so a homepage
change to either now needs to consider the awards page too. One of the two pre-merge review fixes
(the `scroll-behavior` removal) would otherwise have changed navigation feel on every route in the
app, not just this one.

**Known limitations:** page performance is unmeasured — an earlier attempt produced invalid numbers
(background-tab rAF throttling) and they were withdrawn rather than replaced, so scroll smoothness
across the six blurred cards has no data behind it. The homepage Figma design still contains the
duplicated award summaries the code now diverges from, pending an upstream correction. Signature and
MVP cards render 24–48px shorter than the design (separate `<p>` elements reflow better than the
design's hard-broken single text node), and the hero cannot reproduce Figma's 1.45× non-uniform
raster stretch without distorting the artwork. `public/assets/icons/` holds 11 SVGs unreferenced at
runtime (3 new, 8 pre-existing) — glyphs are inlined in `components/icons.tsx`; a separate chore.

**Docs:** `docs/system-architecture.md` updated — Components table (new Awards page row, Public
stubs row corrected), Project layout (`types/awards.ts` expansion, new `utils/award-name-images.ts`,
new assets), i18n section (`awards.json`/`getAwardsMessages`), Test infrastructure (169/14 total),
and a new "Awards page" subsection under Homepage documenting the anchor contract and the
scroll-offset/scroll-spy invariant. `docs/features/` — no new per-feature doc added, consistent with
how the homepage and rules-panel features were handled (route-owned, not a standalone screen with
its own env/setup story).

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
