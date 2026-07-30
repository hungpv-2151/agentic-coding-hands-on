# Adversarial Review — Viết Kudo modal (`feat/viet-kudo-modal`)

Scope: DB layer (4 migrations + seeds), server boundary (actions.ts + utils/kudos/*),
client (kudo-modal/*, rich-text-editor/*, home-floating-actions/floating-action-button/page.tsx).

Verification performed (not just read): `npm test` (364/364 green), `npm run lint` (clean),
`npx tsc --noEmit` (clean), live queries against the running local Supabase stack
(`docker exec supabase_db_agentic-coding-live-demo psql ...`) re-running
`evidence/verify-kudos-rls.sql` plus isolated re-runs of individual statements, and reads of
`node_modules/next/dist/shared/lib/get-img-props.js` / `node_modules/next/dist/docs/...` for
Next-16-specific behavior (Image component blob:/data: handling, Server Action body-size cap).

## Critical

None confirmed.

## High

### H1 — `profiles.email` is readable by any authenticated user via direct table grant, contradicting the app's own stated intent

`supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql:69`:
```sql
grant select, update on public.profiles to authenticated;
```
This is a **table-wide** grant with no column list, combined with the select policy
`using (true)` (line 76-78 same file). `utils/kudos/search-profiles.ts:18` deliberately
restricts its own query to `"id, full_name, avatar_url, department"` with the comment *"no
email, no anything the UI does not render"* — but that restriction lives only in the app's own
query, not in the database grant. Any signed-in Sunner can bypass the app entirely and query
the column directly through the same supabase-js client the browser already holds.

**Confirmed empirically** — ran as Bob against the live local stack:
```sql
select id, full_name, email from public.profiles limit 5;
```
returned all 10 seeded profiles' real email addresses, no error.

This is the exact class of bug the team already fixed once in this same migration set — see
`kudos_hashtags_images.sql:132-143`, which uses a **column-level** `grant select (id, label,
slug, is_official, created_at)` specifically to withhold `hashtags.created_by` from the same
`authenticated` role. The identical discipline was not applied to `profiles.email`.

**Fix**: `grant select (id, full_name, avatar_url, department, created_at) on public.profiles to authenticated;` (drop the blanket `select`), and give the owner their own `select (email)` via the existing "editable only by its owner" policy scope, or a narrower dedicated policy, if the profile owner needs to read their own email back.

**Failure scenario**: any employee opens devtools, calls `supabase.from('profiles').select('email')` with their own session, and gets the full company email roster in one request — a low-friction internal enumeration/phishing-prep vector that the code comments show was explicitly meant to be prevented.

## Medium

### M1 — Orphan-image cleanup can delete images that actually belong to a successfully-committed Kudo

`app/(home)/components/kudo-modal/actions.ts:141-147`:
```ts
if (error || !kudoId) {
  console.error("[kudos] submit_kudo failed:", error?.message);
  await discardOrphanedImages(imagePaths);
  return { ok: false, errors: { form: "submitFailed" } };
}
```
`submit_kudo` is atomic in Postgres (one function call, one transaction — confirmed), but the
`supabase.rpc(...)` call across the network is not. If the RPC **commits successfully on the
server** but the response is lost before reaching the Next.js server (timeout, connection
reset, worker recycle under a serverless host), `error` is truthy on the caller's side even
though the Kudo row and its `kudo_images` rows were persisted. `discardOrphanedImages` then
deletes the very storage objects those `kudo_images.storage_path` rows point at, leaving a
successfully-sent Kudo with permanently broken image references and no repair path (nothing re-checks storage existence later).

Low-probability (needs a mid-flight network failure after commit), but it is a real data-integrity gap without an idempotency key or a post-hoc reconciliation job. Worth a comment acknowledging the tradeoff at minimum; a stronger fix is an idempotency token passed into `submit_kudo` so a retried/duplicate call is safe, or a periodic sweep that only deletes storage objects with no matching `kudo_images` row older than N minutes (rather than deleting on the client's say-so).

### M2 — Module-scoped debounce state in the mention-suggestion is shared across all editor instances

`components/rich-text-editor/mention-suggestion.ts:113-114`:
```ts
let timer: ReturnType<typeof setTimeout> | undefined;
let latest = 0;
```
These live at **module** scope, not inside `createMentionSuggestion`'s closure per-call. Every
Tiptap editor that uses this suggestion shares one `timer`/`latest` pair. Today this is inert
because `home-floating-actions.tsx` only ever mounts one `KudoModalContainer` at a time
(`{kudoOpen && <KudoModalContainer .../>}`), so only one editor instance exists. But it is a
latent cross-talk bug: if a second Tiptap instance using this suggestion is ever mounted
concurrently (an edit-Kudo screen, a second modal, a future page), typing `@` in one editor
would clear the other editor's pending search and could resolve the wrong editor's promise with
results meant for it — the "newer wins" guard operates on a single global counter, not
per-instance.

**Fix**: move `timer`/`latest` inside `createMentionSuggestion`'s function body (or into `render()`'s closure) so each editor gets its own debounce state.

### M3 — Test claims wiring "not fully wired yet" that is actually wired, and never asserts the real behavior

`app/(home)/components/home-floating-actions.test.tsx:178-214`, test *"Should close the panel
when Viết KUDOS button is clicked"*:
```ts
// "Viết KUDOS" closes the panel temporarily (not fully wired yet)
...
await user.click(writeKudosButton);
// Panel should close
expect(screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")).not.toBeInTheDocument();
```
The comment is stale: `onWriteKudos={openKudoModal}` (`home-floating-actions.tsx:74`) is fully
wired to open `KudoModalContainer` when `isAuthenticated` (which this test sets to `true`).
The test only checks that the rules-panel content disappears; it never asserts that the Kudo
modal actually appears (e.g. `screen.getByText("Gửi lời cám ơn và ghi nhận đến đồng đội")`).
Grepped the whole test tree — no test anywhere exercises the Rules-panel → Kudo-modal path end
to end, only the direct-FAB path (`kudo-modal.test.tsx`, `kudo-modal-a11y.test.tsx`). Given
this is one of the two reachability requirements from `clarifications.md` ("Rules panel 'Viết
Kudo' button **AND** a direct FAB action"), the acceptance criterion is only half-covered by
tests, and the stale comment could mislead the next person touching this file into thinking the
path is still a stub.

**Fix**: update the assertion to also check the Kudo modal's dialog appears, and drop/rewrite the stale comment.

## Low / Worth Considering

- **Mentions as a weak de-anonymization signal**: `kudo_mentions` is globally readable to
  `authenticated` (by design — mentions carry no sender identity per the migration comment).
  If a sender self-mentions inside an anonymous Kudo's body, `kudo_mentions` links that Kudo's
  `id` (visible via `kudos_feed`, unmasked) to the sender's own `profile_id` — a soft
  probabilistic signal, not a hard leak. Inherent to the feature as specified, not an
  implementation bug; flagging for awareness only.
- **`kudoHtmlToText` intentionally re-introduces literal `<`/`>`** into `body_text`
  (`utils/kudos/sanitize-kudo-html.ts:84-93`, documented and correct for its stated purpose —
  length validation against what the sender actually typed). Safe today because nothing renders
  `body_text` as HTML. There's no comment warning future consumers (the out-of-scope Live
  Board / View Kudo screens) against ever doing `dangerouslySetInnerHTML={{__html: body_text}}`.
  Worth a one-line comment for defense in depth; not a defect in shipped code.
- **Two-dialog focus handoff**: `home-floating-actions.tsx`'s `openKudoModal()` calls
  `setRulesOpen(false)` and `setKudoOpen(true)` together, so `RulesPanel` unmounts and
  `KudoModalContainer` mounts in the same commit. Both use `useModalDialog`, which restores
  focus on unmount and traps it on mount; React runs all unmount cleanups before mount effects
  in one commit, so this is very likely correct, but it is untested (M3) and worth a manual
  check per the plan's own residual-risk note.

## Investigated and Found Already Closed (the specific hunts the task asked for)

- **4th anonymity leak via `hashtags.created_by`**: this is exactly the vector the task's
  question 1 pointed at (a sender inventing a novel hashtag on an anonymous Kudo writes their
  uid into `hashtags.created_by`, joinable via `kudo_hashtags`). Read the migration expecting
  to find it open — the table-wide grant pattern used everywhere else in the file would leave
  it open. It is not: `kudos_hashtags_images.sql:140-143` uses a **column-level** grant that
  withholds `created_by` from `select`. Verified live against the running local stack (not just
  by reading the SQL): both `select h.created_by from public.hashtags` and the join
  `kudos_feed → kudo_hashtags → hashtags.created_by` as a non-owner return `ERROR: permission
  denied for table hashtags`, while the legitimate catalog columns (`id, label, is_official`)
  remain readable (11 rows). Closed, with regression coverage already in
  `evidence/verify-kudos-rls.sql` §9/§9b.
- **`next/image` + `blob:` object-URL previews** (`image-field.tsx:42`): suspected this would
  break, since Next's Image Optimization API normally fetches `src` server-side and `blob:`
  URLs are only resolvable inside the originating browser tab. Checked
  `node_modules/next/dist/shared/lib/get-img-props.js:270` — Next explicitly special-cases any
  `src` starting with `data:` or `blob:` by forcing `unoptimized = true`, so it renders as a
  plain `<img src="blob:...">` with no optimization round-trip. Not a bug.
- **Double-entity-encoding bypass of `kudoHtmlToText`'s decoder**: traced the "ampersand last"
  ordering (`sanitize-kudo-html.ts:84-93`) against an input of literal `&amp;lt;` — confirmed
  it does NOT collapse to `<` (the `&lt;` regex doesn't match inside `&amp;lt;` before the
  final `&amp;→&` pass runs). Comment's reasoning is correct.
- **RLS + GRANT model, broadly**: re-ran `evidence/verify-kudos-rls.sql` live. Confirmed:
  forged `sender_id` rejected, self-Kudo rejected (both RLS and `kudos_no_self`), anonymous
  Kudo shows `sender_id = NULL` / `sender_name = NULL` to Bob while a signed Kudo shows Alice,
  Bob sees 0 rows on the base `kudos` table, Alice sees her own 6, `anon` gets `permission
  denied` on both `kudos_feed` and `profiles`, the hashtag/image count triggers reject a 6th
  and accept a 5th.
- **`submit_kudo` transactional atomicity**: confirmed it is one PL/pgSQL function = one
  Postgres transaction; a raised exception anywhere (e.g. the deferred cap trigger) rolls back
  every insert made so far in the same call. The separate-statements structure (parent kudo
  insert, then children) is required and correctly implemented per the documented CTE-visibility
  gotcha.
- **Server Action security**: `submitKudo`/`searchKudoRecipients`/`searchKudoMentions`/
  `listKudoHashtags` all gate on `supabase.auth.getUser()` server-side (not a client-supplied
  claim), `sender_id` cannot be forged (absent from `SubmitKudoInput`, re-derived from
  `auth.uid()` in the RPC, enforced twice — RLS insert policy + function), recipient existence
  and self-send are re-checked server-side even though the client also validates, image paths
  are re-verified server-side against `storage.objects.owner` before being trusted, and no raw
  Supabase error message is ever returned to the client (logged via `console.error`, mapped to
  opaque keys like `submitFailed`/`imagesNotOwned`).

## Design/Spec Fidelity

No new gaps beyond what `clarifications.md` already records and locks in (required "Danh
hiệu" field, dual curated/free-text hashtags, 5-hashtag ceiling reconciling ID-16/ID-53,
optional 50-char anonymous name, unwired "Tiêu chuẩn cộng đồng" link). Spot-checked
`kudo-modal.tsx`, `hashtag-field.tsx`, `image-field.tsx`, `anonymous-toggle.tsx` against those
decisions — all match.

## Unresolved Questions

- Should M1 (`profiles.email` exposure) block merge, or is company-internal email visibility
  to fellow signed-in Sunners an acceptable risk for this org? The code's own comments say no
  ("no email... the UI does not render") but the DB doesn't enforce that intent — worth an
  explicit call before shipping, since it's a one-line fix.
- M1 aside, the anonymity-specific guarantee (the plan's central, explicitly-tested concern)
  held up under every live query I ran against it — no fourth leak found in that dimension.

**Status:** DONE_WITH_CONCERNS
**Summary:** No critical defects. One High-severity gap (H1: `profiles.email` readable by any authenticated user via a table-wide GRANT, verified live — inconsistent with the column-level GRANT discipline already applied to `hashtags.created_by` in the same PR) plus three Medium findings (orphan-image-cleanup race after a post-commit network failure, module-scoped debounce state shared across mention-suggestion instances, and a stale/incomplete test for the Rules-panel→Kudo-modal path). The specific anonymity vector the task asked me to hunt (hashtags.created_by joined through kudo_hashtags) was investigated and found already closed with live-verified regression coverage — not a live defect.
**Concerns/Blockers:**
1. H1 — `profiles.email` exposed to any authenticated user (supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql:69)
2. M1 — orphan-image cleanup can delete images belonging to a committed Kudo on a post-commit network failure (app/(home)/components/kudo-modal/actions.ts:141-147)
3. M2 — shared module-scoped debounce state in mention-suggestion.ts:113-114 (latent, not exploitable with current single-instance usage)
4. M3 — stale test comment + missing assertion for Rules-panel→Kudo-modal wiring (app/(home)/components/home-floating-actions.test.tsx:178-214)
