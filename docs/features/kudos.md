# Feature: "Viết Kudo" modal (SAA 2025)

**Branch shipped on:** `feat/viet-kudo-modal` · **Status:** implemented, reviewed, hardened (see
`docs/project-changelog.md` → 2026-07-30 entries — the modal itself, then a same-day fix for the
recipient-search bug and login domain restriction described below)

MoMorph: [Viết Kudo](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/ihQ26W78P2) ·
screenId `ihQ26W78P2` · Figma node `520:11602`

## Purpose

A Kudos submission form — "Gửi lời cám ơn và ghi nhận đến đồng đội" — that lets a signed-in Sunner
thank a colleague: pick a recipient, give the Kudo a title, write a rich-text body with `@`-mentions,
attach up to 5 hashtags and 5 images, optionally send anonymously, and submit. It is a **modal on
the existing public homepage (`/`)**, not a new route — `/kudos` remains the `ComingSoon` stub it was
before this feature (the Kudos Live Board / View Kudo / detail-page work is explicitly out of scope,
see `plans/260730-0831-viet-kudo-modal/plan.md` → "Out of scope").

This feature also shipped **this repository's first database schema** — Supabase had been auth-only
until now. The full data-layer write-up (tables, the anonymity model, GRANT-vs-RLS, storage, the
`submit_kudo` RPC) lives in `docs/system-architecture.md` → "Data layer"; this doc stays scoped to
the screen itself.

## Entry points

Both triggers call the same `openKudoModal()` in
`app/(home)/components/home-floating-actions.tsx`:

| Trigger | Component | Signed-out behavior |
|---|---|---|
| FAB "Viết KUDOS" button | `app/(home)/components/floating-action-button.tsx` | Redirects to `/login` (test case ID-1) instead of opening the modal |
| Rules panel ("Thể lệ") footer "Viết KUDOS" button | `components/rules-panel-footer.tsx` | Same — closes the Rules panel first, then redirects |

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

## Fields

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

## Local setup

```bash
npx supabase start              # boots local Supabase, applies the 4 new migrations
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
catalog) on every reset unconditionally; `./seeds/dev/*.sql`
(`supabase/seeds/dev/sunner-roster.sql`) only loads when `SUPABASE_EXTRA_SEEDS` is set — this keeps
fabricated colleagues out of any real environment. It seeds 10 roster rows with departments, and
gives only 3 of them a matching `auth.users` row (inserted directly, so `on_auth_user_created` links
them to their existing roster row on first "sign-in" rather than creating a duplicate) — this
exercises both halves of the roster model: recipients who have never logged in, and the
link-by-email path for those who have.

## Evidence scripts

The anonymity/RLS/RPC guarantees this feature depends on are proven by query against the local
stack, not just by reading the SQL. With `npx supabase start` running:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -f plans/260730-0831-viet-kudo-modal/evidence/verify-kudos-rls.sql

psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -f plans/260730-0831-viet-kudo-modal/evidence/verify-submit-rpc.sql
```

(`54322` is the local Postgres port `supabase start` prints; confirm with `npx supabase status` if
it differs on your machine.) The first script proves the auth trigger, forged-sender rejection, the
self-Kudo constraint, conditional sender masking, that the base `kudos` table leaks nothing broadly,
and the hashtag/image ceilings. The second proves the `submit_kudo` RPC's transactional atomicity,
hashtag upsert/case-convergence, and that anonymity survives the RPC path end to end.

## What was not verified

**The modal was never rendered against a real signed-in session, and no real end-to-end submit was
exercised.** This project is Google OAuth-only, and no OAuth credentials were available in the
implementation/test environment — three attempts to fake a session were tried and correctly refused
(a disabled-by-design password grant, a hand-minted JWT, and a forged `auth.sessions` row). Full
detail in `plans/260730-0831-viet-kudo-modal/evidence/browser-verification.md`. What *was* verified:
the homepage renders with the new code, the console is clean, the FAB control is a real button (not
a dead link), a signed-out click redirects to `/login`, and `npm run build` compiles cleanly. The
database/RPC layer is covered by the evidence scripts above; the component/validation layer by the
Vitest suite. **A human should open the modal once while signed in before this ships.**

## Open questions for the design owner

Carried verbatim from `plans/260730-0831-viet-kudo-modal/clarifications.md`:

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

- `docs/system-architecture.md` → "Data layer" — the full schema, the anonymity model and why
  `kudos_feed` must be a definer view, GRANT-vs-RLS and the two column-level grants, storage, the
  Server Actions boundary, the `submit_kudo` RPC, the roster identity model, and the login domain
  restriction.
- `docs/features/login.md` — the login screen's own write-up, including the domain restriction.
- `docs/project-changelog.md` — 2026-07-30 entries: the modal feature itself (four anonymity
  defects found and fixed during implementation and review), and the same-day fix for the
  recipient-search bug plus the login domain restriction.
- `plans/260730-0831-viet-kudo-modal/clarifications.md` — full decision log, design/spec gaps, and
  the deviations found while building the schema.
- `plans/260730-0831-viet-kudo-modal/evidence/browser-verification.md` — what was and wasn't
  verified at runtime.
- `plans/reports/reviewer-260730-0933-kudo-modal.md` — adversarial review findings and resolutions.
