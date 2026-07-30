# Phase 03 — Server Actions and data access (Track B)

## Context links
- Plan overview: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Depends on: [phase-02-supabase-schema-and-storage.md](./phase-02-supabase-schema-and-storage.md)
- Next 16 docs to read first: `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`,
  `node_modules/next/dist/docs/01-app/02-guides/forms.md`,
  `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-server.md`
- Existing precedent: `app/login/actions.ts`, `utils/locale-actions.ts`

## Overview

**Priority:** High · **Status:** ✅ Complete (2026-07-30) · **Owner:** orchestrator · **Blocked by:** Phase 02

Every read and write the modal needs, behind a typed server boundary.

## Key insights

- `proxy.ts` does **not** guard `/` (public), so the Server Action is the only auth
  gate on submission. It must call `getUser()` itself and refuse without a session —
  test case ID-1 depends on this.
- Rich text arrives as HTML from Tiptap. **Untrusted HTML written by one user and
  rendered to another is a stored-XSS vector.** Sanitize server-side; never trust that
  the editor constrained the markup.
- Recipient search runs on every keystroke — debounce client-side and cap results.
- Test case ID-10 requires the search term to be trimmed before matching.

## Requirements

**Functional**
- `searchRecipients(term)` — trimmed, min 1 char, `ILIKE`, capped at 10, excludes self.
- `searchMentionables(term)` — same shape, feeds the Tiptap mention extension.
- `listHashtags()` — the catalog for the dropdown, official tags first.
- `submitKudo(payload)` — validate, upload images, insert kudo + joins in one transaction.
- Field-level errors returned to the client for inline display (ID-50 … ID-56).

**Non-functional**
- Server-side validation is authoritative; client validation is a convenience only.
- A failed image upload must not leave an orphaned Kudo row, nor vice versa.

## Architecture

```
KudoModal (client) ──> Supabase Storage API (images) ────┐
                   └──> actions.ts ("use server")          │
                         ├─ getUser() ......... reject if absent
                         ├─ validateKudoInput() shared, also used client-side
                         ├─ sanitizeKudoHtml()  allowlist: b/strong,i/em,s,ol,li,a,blockquote,p,br,span[mention]
                         ├─ verify image paths  public.verify_kudo_image_paths() checks ownership
                         └─ insertKudo()        rpc: kudo + hashtags + images + mentions ←┘
```

## Related code files

**Create**
- `types/kudos.ts` — `KudoRecipient`, `KudoHashtag`, `KudoImageDraft`, `KudoFormValues`,
  `KudoFieldErrors`, `SubmitKudoResult`.
- `utils/kudos/validate-kudo-input.ts` — isomorphic validation (shared client/server).
- `utils/kudos/sanitize-kudo-html.ts` — allowlist sanitizer.
- `utils/kudos/search-profiles.ts` — directory queries.
- `app/(home)/components/kudo-modal/actions.ts` — the `"use server"` boundary.
- `supabase/migrations/<ts>_create_submit_kudo_rpc.sql` — transactional insert.

**Modify**
- `docs/system-architecture.md` — record the Server Action boundary.

## Implementation steps

1. Define `types/kudos.ts` first — Phase 01's prop contract and Phase 04's editor both
   consume it, so it is the interface everything else agrees on.
2. Write `validate-kudo-input.ts` as a pure function returning `KudoFieldErrors`:
   recipient required; title required, 1–100 chars; body required, 1–5000 chars of
   *text* (strip tags before measuring, so `<p></p>` does not pass as content);
   hashtags 1–5; images 0–5; `anonymous_name` ≤ 50 chars.
3. Write `sanitize-kudo-html.ts`. Allowlist tags and attributes explicitly; strip every
   `on*` handler, and permit `href` only for `http:`/`https:`/`mailto:` — a `javascript:`
   URL through the link button (test ID-31) is the obvious attack.
4. `searchRecipients` / `searchMentionables`: trim the term, return `[]` below 1 char,
   `ILIKE '%term%'` against `profiles.full_name`, `.neq('id', user.id)`, `.limit(10)`.
5. `listHashtags`: order `is_official desc, label asc`.
6. `submit_kudo` RPC (`plpgsql`, `security invoker`) taking the kudo fields plus hashtag
   labels, image paths, and mention ids — inserting all rows in **one transaction** and
   upserting any new hashtag labels. Returns the new kudo id.
7. `submitKudo` action: Images are uploaded **directly from the browser** to Supabase Storage
   (Next.js Server Actions cap bodies at 1 MB; five 5 MB photos cannot pass through).
   ⚠️ **CORRECTION (2026-07-30):** The action receives image paths (already uploaded) and
   verifies ownership via `public.verify_kudo_image_paths()`. The action calls the RPC;
   on failure, deletes the just-uploaded objects. Workflow: `getUser()` → reject if absent →
   validate → sanitize → verify image paths → call RPC → on RPC failure, delete objects.
8. Re-check image MIME type and size server-side (`image/jpeg`, `image/png`, ≤ 5 MB) in the
   verification function — the client-side `accept` attribute is trivially bypassed (test ID-23, ID-24, ID-55).
9. Return `{ ok: true, kudoId }` or `{ ok: false, errors: KudoFieldErrors }`; never
   throw raw Supabase errors to the client.

## Todo list

- [x] `types/kudos.ts`
- [x] `validate-kudo-input.ts` + unit tests
- [x] `sanitize-kudo-html.ts` + unit tests (including `javascript:` href)
- [x] `search-profiles.ts` (recipients + mentionables)
- [x] `listHashtags`
- [x] `submit_kudo` RPC migration
- [x] `submitKudo` action with auth gate, image verification, RPC, rollback
- [x] Server-side MIME/size re-check in image verification function
- [x] `public.verify_kudo_image_paths()` RPC for image ownership verification

## Success criteria

- Calling `submitKudo` without a session returns an auth error and writes nothing (ID-1).
- Every validation case ID-7, ID-11, ID-14, ID-50 … ID-56 returns the right field error.
- `<img src=x onerror=alert(1)>` and a `javascript:` href are both stripped.
- A forced RPC failure after upload leaves no objects in the bucket.
- A submitted Kudo appears in `kudos_feed` with its hashtags, images and mentions attached.

## Risk assessment

| Risk | Mitigation |
|------|-----------|
| Stored XSS via editor HTML | Server-side allowlist sanitizer; unit-tested with hostile input. |
| Partial write (kudo without hashtags) | Single `submit_kudo` RPC transaction, not sequential client-side inserts. |
| Orphaned storage objects on failure | Explicit cleanup in the action's failure path. |
| Search scans the whole table | Trigram index from Phase 02 + `.limit(10)` + client debounce. |
| Duplicate hashtags differing only by case | Normalize labels before upsert; `unique` on the normalized column. |

## Security considerations

- The action re-derives the sender from `auth.uid()` — a client-supplied `sender_id` is ignored.
- Anonymity never depends on the client omitting a field.
- Upload paths are namespaced per user; a caller cannot write under another user's prefix.
- Supabase error details are logged server-side, not returned to the browser.

## Next steps

Unblocks Phase 04 (editor emits the HTML this phase sanitizes) and Phase 05.
