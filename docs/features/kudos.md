# Feature: Kudos — "Viết Kudo" modal + Kudos Live Board (SAA 2025)

**Branches shipped on:** `feat/viet-kudo-modal` (the write path, see
`docs/project-changelog.md` → 2026-07-30 entries — the modal itself, then a same-day fix for the
recipient-search bug and login domain restriction) and `feat/kudos-live-board` (the read path, see
the 2026-07-31 entry). Both implemented, reviewed, hardened.

MoMorph: [Viết Kudo](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/ihQ26W78P2) ·
screenId `ihQ26W78P2` · Figma node `520:11602` (compose modal) — and
[Live board](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ) · screenId
`MaZUn5xHXZ` · Figma node `2940:13431` (`/kudos`)

## Purpose

Two features sharing one schema: a Kudos submission form — "Gửi lời cám ơn và ghi nhận đến đồng
đội" — that lets a signed-in Sunner thank a colleague: pick a recipient, give the Kudo a title, write
a rich-text body with `@`-mentions, attach up to 5 hashtags and 5 images, optionally send
anonymously, and submit; and, since 2026-07-31, the **Kudos Live Board** at `/kudos` — a public
"Sun* Kudos - Live board" showing everyone's Kudos, previously a `ComingSoon` stub. The compose form
is a **modal on the public homepage (`/`)**, not its own route; the board is the actual `/kudos`
route. Kudo detail (`/kudos/[id]`), View Kudo, edit, and admin frames remain out of scope — `/kudos/[id]`
ships as a `ComingSoon` stub so the board's links stay honest (see "The Kudos Live Board" below).

This feature pair also shipped **this repository's first database schema** (compose modal) and its
**first public (signed-out) read path** (board) — Supabase had been auth-only before the compose
modal. The full data-layer write-up (tables, the anonymity model, GRANT-vs-RLS, storage, the
`submit_kudo` RPC, and the board's `anon` grants/realtime/hearts) lives in
`docs/system-architecture.md` → "Data layer"; this doc stays scoped to the screens themselves.

## Entry points

Three triggers open the compose modal; the first two on the homepage call the same
`openKudoModal()` in `app/(home)/components/home-floating-actions.tsx`, the third is the board's own
write bar reusing the same `KudoModalContainer` unchanged:

| Trigger | Component | Signed-out behavior |
|---|---|---|
| FAB "Viết KUDOS" button (homepage) | `app/(home)/components/floating-action-button.tsx` | Redirects to `/login` (test case ID-1) instead of opening the modal |
| Rules panel ("Thể lệ") footer "Viết KUDOS" button (homepage) | `components/rules-panel-footer.tsx` | Same — closes the Rules panel first, then redirects |
| Write bar (`/kudos` board hero) | `app/kudos/components/board-hero.tsx` | Same redirect-to-`/login` pattern — the board itself is public to read, but composing still requires a session |

Only one dialog is ever mounted at a time: the Rules panel and the Kudo modal share the same
`useModalDialog` focus-trap primitive, and two live instances would fight over restoring focus on
unmount. The FAB's "Viết KUDOS" button was, until this feature, a dead `href="#"` link with a
comment marking exactly this modal as the thing to wire it to — see the 2026-07-28 Rules-panel
changelog entry and `plans/260730-0831-viet-kudo-modal/clarifications.md` → "Resolved without
asking".

Redirecting rather than opening the modal for a signed-out visitor is a UX choice, not the security
boundary — the Server Action (`app/(home)/components/kudo-modal/actions.ts`) re-checks
`auth.getUser()` itself regardless of how the request arrived, because `proxy.ts` does not guard `/`
(it is a public route). See `docs/system-architecture.md` → "Data layer" → "Server Actions boundary".

## Fields (compose modal)

| Field | Required | Notes |
|---|---|---|
| Recipient ("Người nhận") | Yes | Debounced (250ms) autocomplete over `public.profiles`, self excluded. Cannot be the signed-in user (`kudos_no_self` constraint + a server-side check). |
| **Danh hiệu (title)** | Yes | **Present in the design (placeholder "Dành tặng một danh hiệu cho đồng đội", two hint lines) but absent from all 26 MoMorph specs and 57 test cases on this frame.** Built as required per the locked decision in `clarifications.md` — MoMorph design data is authoritative even where the spec export is silent. Max 100 characters (assumed, not spec'd — see "Open questions" below). |
| Body | Yes | Tiptap rich-text editor — bold/italic/strikethrough/ordered-list/link/quote toolbar plus `@`-mention autocomplete. Max 5000 characters, measured on the plain-text projection (an empty editor serializes to `<p></p>`, which is not empty HTML). Sanitized server-side before persisting. |
| Hashtags | Yes, 1–5 | "+ Hashtag" opens a dropdown of the seeded catalog; typing a new value creates one. At 5, the add control hides (matching the design) and a "Tối đa 5 hashtag" message is also wired for any path that could still reach a 6th — the plan's decision reconciles two test cases (ID-16, ID-53) that disagreed on which behavior to expect. |
| Images | No, 0–5 | `.jpg`/`.png` only, 5MB each, validated client-side before upload and re-checked server-side (MIME allowlist + bucket size limit). Uploaded browser → Supabase Storage directly, not through the Server Action (see "Data layer" for why). |
| Anonymous toggle | No | Checking it reveals an optional "anonymous name" field (falls back to a localized "Một người ẩn danh" when blank). Its required-ness, and max length, are **not spec'd** — see "Open questions" below. |

Every visible string is bilingual (`locales/{vi,en}/kudos.json`, loaded via `getKudosMessages()`).
Field-level *validation error messages* are the one exception to "JSON holds the copy": the shared
validator (`utils/kudos/validate-kudo-input.ts`, run identically client-side and inside the Server
Action) returns error **keys** like `"titleTooLong"`, not sentences — so the server never needs to
know the caller's locale. The modal looks each key up in `kudos.json`'s `errors` block to render it.

## Sign-in restriction (added 2026-07-30)

Only `@sun-asterisk.com` Google accounts can hold a session at all — an out-of-domain sign-in is
rejected in `app/auth/callback/route.ts` after the OAuth code exchange, sent back to `/` signed out
with `?auth_error=domain`, and shown a red, auto-dismissing toast ("Chỉ tài khoản email
@sun-asterisk.com mới được đăng nhập.") explaining why. See `docs/system-architecture.md` → "Data
layer" → "Login domain restriction" for the three enforcement layers, and `docs/features/login.md`
for the full write-up. This matters here because it's also what keeps `public.profiles` (the
recipient/`@`-mention directory) free of accounts outside the company.

## The Kudos Live Board (`/kudos`, read path, added 2026-07-31)

**Public to read, signed-in to interact.** Anyone can load `/kudos` and see everything below;
composing a Kudo, hearting one, and the personal stats sidebar all require a session (the write bar
redirects to `/login`, hearts render `[disabled]`, the sidebar shows `—` instead of `0`). This is a
schema-level change, not just a route one — the board's read access rests on `anon` grants that did
not exist before this feature. See `docs/system-architecture.md` → "Data layer" → "Kudos Live Board"
for the full grant list, the anonymity model extended to a public reader, and the realtime design.

Five sections, top to bottom:

| Section | What it shows | Signed-out |
|---|---|---|
| Hero + write bar + Sunner search | Page heading, the "Viết Kudo" write bar (third entry point above), a search box over the roster | Write bar redirects to `/login`; search itself is read-only and works |
| HIGHLIGHT KUDOS | A carousel of the 5 most-hearted Kudos, with hashtag and department filter dropdowns that re-filter the whole page (both this carousel and the feed below) | Fully visible, filters usable |
| SPOTLIGHT | An interactive word cloud (d3-cloud) of hashtags, pannable and zoomable (wheel or drag) | Fully visible and interactive |
| ALL KUDOS | Infinite-scroll feed of every Kudo, cards with hashtags, image galleries, hero badges/hoa-thị stars, and a heart button | Feed renders and scrolls; heart button disabled |
| Sidebar | Personal stats — Kudos received/sent, hearts received, Secret Box (deferred, see below) | `—` in every field rather than a misleading `0`; requires sign-in for real numbers |

**Reputation on each card:** a Hero badge (tier by distinct senders — 1-4/5-9/10-20/>20, from the Thể
lệ rules panel) and a separate hoa-thị star count (tier by total Kudos received — 10/20/50, spec
B.3.2). Both render together; they answer different questions ("how many different people have
thanked this person" vs. "how many Kudos total") and neither replaces the other.

**Anonymous Kudos on the board:** exactly as in the compose modal, a masked card shows only the
alias (or "Một người ẩn danh") for the sender — no avatar, no department, no Hero badge, no hoa-thị
stars for that side of the card. The recipient is always named; masking is one-sided because a Kudo
is public praise of *its recipient*.

**Deferred, on purpose:** Secret Box, prize grants, rank-up tracking, and the "Mở quà" dialog have no
data model or design yet — the sidebar renders those rows as `0` with the button visibly disabled
rather than hiding them. The second sidebar leaderboard the spec mentions is not built (the design
shows one list, so one ships). Kudo detail (`/kudos/[id]`) is a `ComingSoon` stub — clicking a card,
"Xem chi tiết", or a Spotlight node all navigate there honestly rather than dead-ending.

## Local setup

```bash
npx supabase start              # boots local Supabase, applies all 9 migrations
# populate .env.local as in docs/features/login.md (Supabase URL/key, Google OAuth creds)
npm run dev                      # Next.js dev server on :3000
```

**`public.profiles` is a roster, not a mirror of `auth.users`** (rewritten 2026-07-30 — see
`docs/system-architecture.md` → "Data layer" → "Roster identity model"). A roster row can exist
before its owner ever signs in; a real deployment gets its initial rows from an HR-style import.
Locally there is no such import, so a fresh stack has an empty roster and the recipient/`@`-mention
autocompletes have nothing to find until you seed one:

```bash
SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql" npx supabase db reset
```

`supabase/config.toml`'s `[db.seed] sql_paths` loads `./seeds/common/*.sql` (the official hashtag
catalog) on every reset unconditionally; `./seeds/dev/*.sql` only loads when `SUPABASE_EXTRA_SEEDS`
is set — this keeps fabricated colleagues and demo Kudos out of any real environment. It runs two
files in this order (the seed glob is alphabetical, and the order is load-bearing):

1. `supabase/seeds/dev/sunner-roster.sql` — 10 roster rows with departments, only 3 with a matching
   `auth.users` row (inserted directly, so `on_auth_user_created` links them to their existing roster
   row on first "sign-in" rather than duplicating it) — exercises both halves of the roster model.
2. `supabase/seeds/dev/zz-kudos-live-board.sql` — demo Kudos, hearts, and hashtags for the board to
   render locally (22 Kudos in the verified run). Named with a `zz-` prefix on purpose: it needs the
   roster to already exist, and the glob sorts alphabetically — without the prefix it can run first
   and silently seed nothing.

## Evidence scripts

The anonymity/RLS/RPC guarantees this feature pair depends on are proven by query against the local
stack, not just by reading the SQL. With `npx supabase start` running:

```bash
# Compose modal (write path)
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -f plans/260730-0831-viet-kudo-modal/evidence/verify-kudos-rls.sql

psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -f plans/260730-0831-viet-kudo-modal/evidence/verify-submit-rpc.sql

# Live Board (read path)
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -f plans/260730-1211-kudos-live-board/evidence/verify-anon-read-masking.sql

psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -f plans/260730-1211-kudos-live-board/evidence/verify-heart-clawback.sql
```

(`54322` is the local Postgres port `supabase start` prints; confirm with `npx supabase status` if
it differs on your machine.) The first two prove the auth trigger, forged-sender rejection, the
self-Kudo constraint, conditional sender masking, that the base `kudos` table leaks nothing broadly,
the hashtag/image ceilings, and the `submit_kudo` RPC's transactional atomicity. The board pair
proves (13 assertions) that an `anon` session can read the masked feed but cannot recover an
anonymous sender through `kudos`, `hashtags.created_by`, `kudo_images`, `storage.objects`,
`kudo_hearts.weight`, a privileged function, or the realtime broadcast payload — and (7 assertions,
run as the `authenticated` role with a real JWT claim) that a special-day heart credits exactly what
it should and claws back exactly that much on withdrawal, regardless of what day the withdrawal
happens.

## What was not verified

**Neither the compose modal nor the board's signed-in behavior (heart toggle, real sidebar numbers)
was ever rendered against a real signed-in session, and no real end-to-end submit was exercised.**
This project is Google OAuth-only, and no OAuth credentials were available in the
implementation/test environment — three attempts to fake a session were tried and correctly refused
(a disabled-by-design password grant, a hand-minted JWT, and a forged `auth.sessions` row). Full
detail in `plans/260730-0831-viet-kudo-modal/evidence/browser-verification.md` and
`plans/260730-1211-kudos-live-board/evidence/browser-verification.md`. What *was* verified for each:
for the compose modal — the homepage renders with the new code, the console is clean, the FAB
control is a real button (not a dead link), a signed-out click redirects to `/login`, and
`npm run build` compiles cleanly; for the board — the signed-out board at 1440px with 0 console
errors, hashtag/department filters narrowing the whole page (22 → 4 Kudos in the verified run), the
Spotlight word cloud settling and its pan/zoom working, and every signed-in-only control (heart
button, write bar, Secret Box) correctly disabled rather than hidden. The database/RPC/RLS layer for
both is covered by the evidence scripts above; the component/validation layer by the Vitest suite.
**A human should open both the modal and the board once while signed in before further changes
ship.**

## Open questions for the design owner

From the compose modal, carried verbatim from `plans/260730-0831-viet-kudo-modal/clarifications.md`
(the Live Board's own design gaps — Secret Box, the second leaderboard, the Hero/hoa-thị dual
display — were all resolved as locked decisions rather than left open; see
`plans/260730-1211-kudos-live-board/clarifications.md`):

1. What URL should the "Tiêu chuẩn cộng đồng" (Community Standards) toolbar link point at? It
   renders this iteration with no destination wired.
2. Is the anonymous-name field required when anonymous is enabled, and what is its max length?
   Built as optional, max 50 chars, falling back to "Một người ẩn danh" when blank — an assumption,
   not a spec value.
3. Should a Sunner be able to send a Kudo to themselves? Assumed **no**, enforced by a
   `kudos_no_self` database check constraint.
4. Is there a max length for "Danh hiệu" and for the Kudo body? No spec value given; built as 100
   and 5000 characters respectively.

Also open: the design shows "Danh hiệu" as a required field with no corresponding spec item or test
case among the 26 specs / 57 test cases downloaded from this frame — the design owner should add the
missing rows.

## Related docs

- `docs/system-architecture.md` → "Data layer" — the full schema: the anonymity model and why
  `kudos_feed` must be a definer view, GRANT-vs-RLS and the column-level grants, storage, the
  Server Actions boundary, the `submit_kudo` RPC, the roster identity model, the login domain
  restriction, and (→ "Kudos Live Board") the `anon` read grants, the four side doors that still
  keep anonymity closed, the masked-broadcast realtime design, hearts, and keyset pagination. See
  also (→ "Profile page", added 2026-07-31) `public.own_sent_kudos_feed` — a second definer view,
  column-identical to `kudos_feed`, that answers a Sunner's own Sent list without the masking that
  makes `kudos_feed` unusable for that query — and the `/profile` page's read of
  `profile_kudos_stats` for a viewed Sunner's Hero tier and hoa-thị stars. `/profile` has no
  standalone entry in this doc: it introduces no env var or setup step beyond what this page already
  covers, only new consumers of the schema documented here.
- `docs/features/login.md` — the login screen's own write-up, including the domain restriction.
- `docs/project-changelog.md` — 2026-07-30 entries (the compose modal, then the same-day
  recipient-search/login-domain fix) and the 2026-07-31 entry (the Kudos Live Board).
- `plans/260730-0831-viet-kudo-modal/clarifications.md` — compose modal decision log, design/spec
  gaps, and the deviations found while building the schema.
- `plans/260730-1211-kudos-live-board/clarifications.md` — Live Board decision log (public read
  access, hearts, departments, the two reputation scales, Secret Box deferral).
- `plans/260730-0831-viet-kudo-modal/evidence/browser-verification.md` and
  `plans/260730-1211-kudos-live-board/evidence/browser-verification.md` — what was and wasn't
  verified at runtime for each feature.
- `plans/reports/reviewer-260730-0933-kudo-modal.md` and
  `plans/reports/reviewer-260731-1128-kudos-live-board-final-gate.md` — adversarial review findings
  and resolutions for each feature.
