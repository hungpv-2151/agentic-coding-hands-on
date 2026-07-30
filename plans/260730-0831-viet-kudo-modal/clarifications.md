# Clarifications — Viết Kudo modal

MoMorph: [Viết Kudo](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/ihQ26W78P2)
· screenId `ihQ26W78P2` · Figma node `520:11602`
Source data: 26 specs + 57 test cases downloaded from the frame.

## Session 2026-07-30

- Q: This is the first feature needing persistence — Supabase has auth only, zero migrations. How far should the backend go? → A: **Full Supabase stack**. Create migrations for the directory, kudos, hashtags and images, plus a Storage bucket and RLS. Establishes this repo's first data layer; every prior plan was UI + i18n only.
- Q: The toolbar needs Bold/Italic/Strike/ordered-list/link/quote plus @-mention autocomplete. How should the editor be built? → A: **Add Tiptap** (`@tiptap/react` 3.29.2, peer-compatible with React 19.2.4). The six marks plus a first-class mention extension ship out of the box; `document.execCommand` is deprecated and @-mention is not worth hand-rolling.
- Q: The design shows a required "Danh hiệu" field absent from all 26 specs and 57 test cases. How should the plan treat it? → A: **Build it, required.** MoMorph rule — design data is authoritative — and the design marks it with a red asterisk. Gap flagged below for the design owner.
- Q: Prior screens shipped bilingual VN/EN. This modal's design is Vietnamese-only. Which way? → A: **Bilingual VN/EN** via a new `locales/{vi,en}/kudos.json`, auto-translated EN. Consistent with the locked decision in plans 260727-1436 and 260729-1141.
- Q: Recipient search and @-mentions need a Sunner directory, but no profiles table exists and `auth.users` is not client-queryable. How should it be established? → A: **Both — `profiles` + auth trigger AND a dev seed.** The trigger keeps real sign-ins in sync; the seed means local/demo environments have a populated roster to search instead of an empty box.
- Q: Spec E says "+ Hashtag" opens a dropdown to pick, and that typing creates a chip. Which should the data model support? → A: **Curated catalog + free-text.** A seeded `hashtags` table drives the dropdown; typing a new value inserts a row. Join via `kudo_hashtags`. Matches the spec's dual behaviour literally.
- Q: Images — up to 5 per Kudo, .jpg/.png only. How should uploads be handled? → A: **Storage bucket with authenticated read.** `kudo-images` bucket, owner writes / authenticated reads via signed URLs, client-side type+size validation with a server-side re-check. Internal company photos should not be world-readable.
- Q: Where should the modal be reachable from? → A: **Rules panel "Viết Kudo" button AND a direct FAB action.** Not `/kudos` — that route is public while writing requires a session, so hosting the trigger there would dead-end signed-out visitors. `/kudos` stays a `ComingSoon` stub this iteration.

## Resolved without asking (scout-first)

- The trigger already exists and is already stubbed for exactly this node: `app/(home)/components/home-floating-actions.tsx:38` carries `onWriteKudos={() => setRulesOpen(false)}` with the comment *"The KUDOS submission form (Figma 520:11602) is not built yet… Point this at the form once it lands."* Wire that hook rather than inventing a new one.
- Modal behaviour (Escape closes, focus trap, body scroll lock, focus restore) is already solved by `utils/use-modal-dialog.ts`, shipped 2026-07-28 for the Rules panel. Reuse it — do not write a second dialog hook. `components/rules-panel-a11y.test.tsx` is the precedent for testing it.
- Next 16 renamed `middleware.ts` → `proxy.ts`. `/kudos` is listed in `PUBLIC_ROUTES`; the modal lives on `/` (also public), so **no `proxy.ts` change is needed** — the Server Action itself enforces the session.
- Design tokens already exist in `styles/theme.css` (`bg-ink`, `text-gold`, `bg-kudos-panel`); fonts come from `styles/fonts.ts` (`montserrat`). Do not re-declare arbitrary hex values.
- i18n wiring pattern is fixed by `utils/i18n.ts`: one JSON file per screen per locale, a `Record<Locale, T>` map, and a `get*Messages()` server helper. `utils/awards-locale-parity.test.ts` is the precedent for a bundle-parity test.
- Test harness is Vitest + RTL + jsdom, scoped to `{app,components,utils,types,styles}/**/*.{test,spec}.{ts,tsx}`. 169 tests across 14 files currently pass.

## Design/spec gaps flagged (not blocking — decided above)

- **"Danh hiệu" field has no spec item and no test case.** The design image shows a required text input between Người nhận and the editor, placeholder *"Dành tặng một danh hiệu cho đồng đội"*, with two hint lines (*"Ví dụ: Người truyền động lực cho tôi."* / *"Danh hiệu sẽ hiển thị làm tiêu đề Kudos của bạn."*). Built as required per the decision above. **The design owner should add spec + test-case rows.**
- **"Tiêu chuẩn cộng đồng" link has no spec item.** The design shows it right-aligned inside the editor toolbar, red and underlined. Frame `xms7csmDhD` (`[iOS] Sun*Kudos_Tiêu chuẩn cộng đồng`) exists but no web equivalent. Rendered as a link with no destination wired this iteration — **needs a target URL from the design owner.**
- **Spec `C` metadata is stale.** Its `nameTrans` reads "Trường chọn 'Người nhận'" and it is typed `text_form` / `required=true`, but its description and children `C.1`–`C.6` are unambiguously the formatting toolbar. Treat it as the toolbar; ignore the `required` flag.
- **Spec `C.3` ("Stroke") is typed `others`/`decorative`** while its description says it toggles strikethrough. Treat as a toggle button, consistent with `C.1`/`C.2`.
- **Anonymous name field is under-specified.** Spec `G` and test cases ID-43/ID-44 say checking the box reveals a text field for an anonymous name, but no spec item defines its label, validation, or whether it is required when anonymous is on. Decision: optional, max 50 chars, falls back to a localized "Một người ẩn danh" when blank. **Confirm with the design owner.**
- Test cases ID-16 and ID-53 disagree on the 5-hashtag ceiling: ID-16 expects the "+ Hashtag" button to stay visible *or* be disabled ("theo spec"), ID-53 expects an explicit "Tối đa 5 hashtag" message. Decision: mirror the image rule (hide the add button at 5) **and** surface the message if a 6th arrives by any other path. Satisfies both readings.

## Deviations from the blueprint, found while forging (2026-07-30)

Three corrections to phase-02, each caught by running `evidence/verify-kudos-rls.sql`
against the local stack rather than by reading the SQL:

- **`kudos_feed` must be a DEFINER view, not `security_invoker = true`.** The phase file
  specified invoker semantics. That is self-defeating: an invoker view inherits the
  caller's RLS on `public.kudos`, whose only select policy is `sender_id = auth.uid()`, so
  the "feed" would have returned nothing but the caller's own Kudos. Masking requires the
  view to read rows the caller cannot. Implemented as `security_invoker = false` with
  `select` granted to `authenticated` and revoked from `anon`.
- **RLS policies alone do nothing without table-level `GRANT`s.** The first implementation
  had policies but no grants; every authenticated insert failed with `permission denied for
  table`. A GRANT decides whether a role may touch the table at all, RLS decides which rows
  it then sees — both are required. `public.kudos` is granted `select` (Postgres requires it
  for `insert … returning`) but its only select policy is author-only, so the grant exposes
  nothing.
- **The storage path scheme leaked the sender of anonymous Kudos.** The phase file specified
  objects at `${auth.uid()}/…`, with the upload policy checking that prefix. That places the
  uploader's uid in the object path and therefore in every signed URL — an anonymous Kudo's
  sender would have been recoverable from its own attachment, undoing the masking view.
  Corrected to random paths with ownership enforced through `storage.objects.owner`, which
  Supabase Storage populates with `auth.uid()` automatically.

A **fourth** anonymity leak, found during the review pass by deliberately hunting for one
more of the same class (recorded as regression test 9 in `evidence/verify-kudos-rls.sql`):

- **`hashtags.created_by` de-anonymised the sender through their own tag.** A sender who
  invents a *new* hashtag while sending anonymously writes their uid into
  `hashtags.created_by`. With a table-wide select grant, any authenticated user could join
  `kudos_feed → kudo_hashtags → hashtags.created_by` and recover the sender the feed had
  just finished masking. Demonstrated with a real query before fixing (the join returned
  the sender's uid next to a `sender_id` of `null`). Closed with a **column-level GRANT**
  that withholds `created_by` — RLS can restrict rows but cannot hide a column, so
  column privileges are the right instrument. The legitimate catalog read
  (`id, label, is_official`) is unaffected.

The pattern worth carrying forward: **masking a column in one view does not mask the fact
it encodes.** Every table reachable by a join from `kudos` needs to be asked, separately,
whether it re-derives the sender.

Also worth recording for phase 03: **a data-modifying CTE's new row is not visible to a
policy subquery in the same statement.** `with k as (insert into kudos … returning id)
insert into kudo_hashtags select k.id …` trips the child insert policy. The submit RPC must
insert parent and children as separate statements.

## Review findings and resolutions (2026-07-30)

Report: [`plans/reports/reviewer-260730-0933-kudo-modal.md`](../reports/reviewer-260730-0933-kudo-modal.md).
No critical defects. All four actionable findings fixed and re-verified.

- **H1 — `profiles.email` was readable company-wide.** Confirmed by query before fixing:
  any authenticated user could select every colleague's address, despite the app never
  rendering one and `search-profiles.ts` explicitly claiming otherwise. Same class as the
  `hashtags.created_by` leak, same instrument: a **column-level GRANT** now exposes only
  `id, full_name, avatar_url, department, created_at`, and `update` is narrowed to the
  three display fields. Directory search and the `kudos_feed` definer view are unaffected
  — proved by regression tests 10/10b in `evidence/verify-kudos-rls.sql`.
- **M1 — a lost response could strip images off a committed Kudo.** `submit_kudo` is one
  transaction, so a server-side rejection means nothing committed and the uploads are
  genuinely orphaned; but a request that never returned is ambiguous, and the old code
  deleted regardless. Now it reclaims images only on a *definite* server rejection
  (PostgREST populates `code` only when it actually answered) and logs the paths otherwise.
  Between leaking a few megabytes and detaching the attachments from a Kudo already sitting
  in someone's feed, the storage is the cheaper mistake.
- **M2 — debounce state was module-scoped in `mention-suggestion.ts`.** Harmless today
  (one modal at a time) but two concurrent editors would have cancelled each other's timers
  and discarded each other's results through a shared ticket counter — the kind of bug that
  surfaces much later and reads as inexplicable. Moved into a per-instance closure.
- **M3 — a stale "(not fully wired yet)" comment, and the Rules-panel → modal handoff was
  never asserted.** The old test only checked the panel closed, which looks identical to
  the dead-end behaviour this feature replaced. It now asserts the modal actually opens.
  Two further tests added: the signed-out redirect to `/login` (**test case ID-1**, until
  now only verified in a browser) and the direct FAB → modal path.

Three things the reviewer checked and found already sound, worth recording so they are not
re-litigated: the `next/image` + `blob:` preview URL (Next forces `unoptimized` for
`blob:`/`data:` itself), the ampersand-last entity-decode ordering in `sanitize-kudo-html.ts`,
and `submit_kudo`'s transactional atomicity.

## Post-release fix, 2026-07-30 (login domain + roster)

Reported after the first manual click-through: *"first Google login leaves department empty, so
you cannot search or select a recipient — restrict login to @sun-asterisk.com."*

- **The stated cause was wrong, and the difference mattered.** `department` is display-only: it is
  selected and rendered but never filters anything. Proven on a fresh database — backfilling
  `department` still returned 0 results, while dropping the exclude-self clause returned 1. The
  real cause was `utils/kudos/search-profiles.ts` excluding the caller from a directory that
  contained **only** the caller, because `profiles` was keyed on `auth.users.id` and so could only
  ever hold people who had already logged in. Restricting the domain would not have fixed it — it
  makes the directory smaller, not fuller.
- Q: Fix the empty directory as well as the domain rule? → A: **Yes — import a Sunner roster.**
  `public.profiles` is now a roster with its own primary key and a nullable `user_id`; a row exists
  before its owner ever signs in, and first sign-in *links* to it by email rather than creating a
  second, emptier profile. That is also what preserves `department`, which Google never supplies.
- Q: How thoroughly to enforce the domain? → A: **All three layers** — the Google `hd` hint (a UI
  courtesy only), a server-side check in `/auth/callback`, and
  `public.is_allowed_sunner_email` + the `profiles_email_is_sunner` CHECK constraint.
- Q: What happens to the account Supabase creates before we can inspect the email? → A: **Sign out
  and delete the orphan** via the service-role key, degrading to a logged warning when
  `SUPABASE_SECRET_KEY` is absent — the address has no roster row either way, so it can never reach
  the directory.

One divergence found while writing the evidence: the SQL predicate used `LIKE '%@sun-asterisk.com'`,
which accepts a bare `@sun-asterisk.com`, while its TypeScript twin rejected it — the two layers
were documented as agreeing and did not. Corrected to `'_%@sun-asterisk.com'` and pinned by a case
in both languages. **Two enforcement layers that are supposed to be identical need a test that
compares them, not a comment asserting it.**

## Open questions for the design owner

1. What URL should "Tiêu chuẩn cộng đồng" point at?
2. Is the anonymous-name field required when anonymous is enabled, and what is its max length?
3. Should a Sunner be able to send a Kudo to themselves? (Plan assumes **no** — enforced by a `kudos_no_self` check constraint.)
4. Is there a max length for "Danh hiệu" and for the Kudo body? No spec value given; plan assumes 100 and 5000 characters respectively.
