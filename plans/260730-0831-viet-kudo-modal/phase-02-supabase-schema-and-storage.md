# Phase 02 — Supabase schema, RLS and storage (Track B)

## Context links
- Plan overview: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- MoMorph: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/ihQ26W78P2
- Existing clients: `utils/supabase/client.ts`, `utils/supabase/server.ts`
- Architecture doc to update: `docs/system-architecture.md`

## Overview

**Priority:** Critical · **Status:** ✅ Complete (2026-07-30) · **Owner:** orchestrator

Create this repository's **first database schema**. Supabase has been auth-only —
`supabase/` contains `config.toml`, empty `seeds/`, and no `migrations/` directory
at all. Everything the Kudos feature persists is defined here.

## Key insights

- Because nothing exists yet, there is no migration ordering risk and no backfill —
  but equally no precedent, so the conventions set here become the project's.
- `auth.users` is not readable from client code. A `public.profiles` mirror is the
  standard Supabase answer and is required for both recipient search and `@`-mentions.
- **Anonymity is a security problem, not a display problem.** If `kudos.sender_id`
  is selectable by any authenticated user, an anonymous Kudo is trivially de-anonymised
  through the REST API. The base table must therefore *not* be directly readable;
  reads go through a view that nulls the sender when `is_anonymous` is true.

## Requirements

**Functional**
- Store a Kudo: sender, recipient, title (Danh hiệu), rich-text body, anonymity, timestamp.
- Store 1–5 hashtags per Kudo against a shared catalog that supports ad-hoc creation.
- Store 0–5 images per Kudo, ordered.
- Store `@`-mentioned profiles for later notification work.
- Provide a searchable Sunner directory, populated by trigger and by dev seed.

**Non-functional**
- RLS enabled on every table; no table readable without a session.
- Recipient search must stay fast — index the name column for prefix/trigram search.
- `npx supabase db reset` must apply migrations + seed cleanly from scratch.

## Architecture

```
auth.users ──trigger──> public.profiles ──┐
                                          ├──> kudos ──┬──> kudo_hashtags ──> hashtags
                                          │            ├──> kudo_images ──> storage: kudo-images
                                          └────────────┴──> kudo_mentions
                                     kudos_feed (view: nulls sender when anonymous)
```

## Related code files

**Create**
- `supabase/migrations/<ts>_create_profiles_and_auth_trigger.sql`
- `supabase/migrations/<ts>_create_kudos_hashtags_images.sql`
- `supabase/migrations/<ts>_create_kudo_storage_bucket.sql`
- `supabase/seeds/common/hashtags.sql` — the campaign's official hashtag catalog
- `supabase/seeds/dev/profiles.sql` — demo Sunner roster

**Modify**
- `supabase/config.toml` — register the seed paths if not already globbed.
- `docs/system-architecture.md` — add a "Data layer" section (first one in this repo).

## Implementation steps

1. **`profiles`** — `id uuid PK references auth.users(id) on delete cascade`,
   `full_name text not null`, `email text`, `avatar_url text`, `department text`,
   `created_at timestamptz not null default now()`.
2. **Auth trigger** — `handle_new_user()` as `security definer`, `set search_path = ''`,
   inserting into `public.profiles` on `after insert on auth.users`. Derive `full_name`
   from `raw_user_meta_data->>'full_name'`, falling back to the email local-part.
3. **Search index** — enable `pg_trgm`; add a GIN trigram index on `profiles.full_name`
   so `ILIKE '%term%'` autocomplete does not degrade to a sequential scan.
4. **`hashtags`** — `id uuid PK default gen_random_uuid()`, `label text not null unique`
   (store normalized: trimmed, case-folded), `is_official boolean not null default false`,
   `created_by uuid references profiles(id)`, `created_at`.
5. **`kudos`** — `id`, `sender_id not null references profiles(id)`,
   `recipient_id not null references profiles(id)`, `title text not null`,
   `body_html text not null`, `body_text text not null`, `is_anonymous boolean not null
   default false`, `anonymous_name text`, `created_at`. Constraints:
   `check (sender_id <> recipient_id)`, `check (char_length(title) between 1 and 100)`,
   `check (char_length(body_text) between 1 and 5000)`,
   `check (anonymous_name is null or char_length(anonymous_name) <= 50)`.
6. **`kudo_hashtags`** — composite PK `(kudo_id, hashtag_id)`, `on delete cascade` from
   kudos, `on delete restrict` to hashtags. Add a deferred trigger enforcing 1–5 rows
   per kudo as defense in depth behind the Server Action's own check.
7. **`kudo_images`** — `id`, `kudo_id references kudos on delete cascade`,
   `storage_path text not null`, `position smallint not null`, unique `(kudo_id, position)`,
   plus a trigger capping at 5 per kudo.
8. **`kudo_mentions`** — composite PK `(kudo_id, profile_id)`.
9. **`kudos_feed` view** — selects every kudo column except that `sender_id` and the
   sender's name resolve to `null` when `is_anonymous`, surfacing `anonymous_name`
   (or a null the UI localizes) instead. Declare it `security_invoker = false` (definer view).
   ⚠️ **CORRECTION (2026-07-30):** Invoker semantics would fail — the caller's RLS would return nothing;
   masking requires the view to read rows the caller cannot. Implemented as definer with `select` granted to `authenticated`.
10. **RLS** — enable on all five tables. ⚠️ **CRITICAL (2026-07-30):** Policies alone do nothing
    without table-level `GRANT`s; a role must have table permission before RLS filters its rows.
    Column-level `GRANT`s are also needed to hide PII.
    - `profiles`: `select` to `authenticated`; `update` only `id = auth.uid()`.
      ⚠️ Column-level: grant only `(id, full_name, avatar_url, department, created_at)` to `authenticated`;
      withhold `email` (PII leak found and fixed during review).
    - `kudos`: `insert` with `check (sender_id = auth.uid())`; **no broad `select` policy**
      — grant `select` on `kudos_feed` to `authenticated` instead. Add a `select` policy
      on the base table restricted to `sender_id = auth.uid()` so an author can see their own.
    - `hashtags`: `select` to `authenticated`; `insert` to `authenticated` with
      `check (created_by = auth.uid())`.
      ⚠️ Column-level: grant only `(id, label, is_official)` to `authenticated`; withhold `created_by`
      (de-anonymisation leak found and fixed during review).
    - `kudo_hashtags` / `kudo_images` / `kudo_mentions`: `insert` allowed only when the
      parent kudo's `sender_id = auth.uid()`; `select` mirrored from the feed view's reach.
11. **Storage** — create a **private** `kudo-images` bucket. Policies: `insert` where
    `owner = auth.uid()`; object paths are **random** (via `crypto.randomUUID()` on the client),
    not prefixed with the uid. ⚠️ **CORRECTION (2026-07-30):** uid in the path leaked into signed URLs
    and exposed anonymous senders. Ownership is enforced via `storage.objects.owner` (auto-populated by Supabase).
    `select` to `authenticated`. Reads are served as signed URLs from the server.
12. **Seeds** — official hashtags in `seeds/common/`; a demo roster in `seeds/dev/` so
    recipient search is exercisable locally without everyone having signed in once.
13. Run `npx supabase db reset` and confirm a clean apply.

## Todo list

- [x] `profiles` table + `handle_new_user` trigger + trigram index
- [x] `hashtags` table
- [x] `kudos` table with all four check constraints
- [x] `kudo_hashtags`, `kudo_images`, `kudo_mentions` + count-cap triggers
- [x] `kudos_feed` view with anonymity masking (definer view, not invoker)
- [x] RLS policies on all five tables + table/column-level GRANT statements
- [x] `kudo-images` private bucket + storage policies (random paths, `storage.objects.owner`)
- [x] Common + dev seeds
- [x] `npx supabase db reset` applies clean
- [x] `docs/system-architecture.md` gains a "Data layer" section

## Success criteria

- `npx supabase db reset` runs end to end with no error on a fresh database.
- An authenticated user can insert a Kudo for another profile and cannot insert one
  naming a different `sender_id`.
- Selecting from `kudos_feed` as a non-author returns `null` for the sender of an
  anonymous Kudo — verified by an actual query, not by inspection.
- No table is readable without a session.

## Risk assessment

| Risk | Mitigation |
|------|-----------|
| Anonymity leak via the REST API | No broad `select` on `kudos`; reads go through `kudos_feed`. Verify with a real anonymous-role query before closing the phase. |
| `security definer` trigger becomes an escalation path | Pin `set search_path = ''` and fully qualify every identifier — the documented Supabase hardening. |
| Trigger fires before user metadata is populated | Fall back to the email local-part for `full_name`; the profile is updatable later. |
| Count caps enforced only in application code | Add DB-level triggers as well, so a direct API call cannot exceed 5. |
| Seeded dev profiles need matching `auth.users` rows | Seed `auth.users` in the same dev seed file, or make the dev roster FK-exempt — decide and document, do not leave the seed failing. |

## Security considerations

- Anonymity is enforced at the data layer (view + policy), never by the UI hiding a field.
- The bucket is private; objects are namespaced per uploader and read via signed URLs.
- Every policy is written against `auth.uid()`, never against a client-supplied id.
- `sender_id` is still stored for anonymous Kudos — needed for abuse handling (frame
  `JYHZJyOwT-`, "KUDO spam"). Access to it is what is restricted, not its existence.

## Next steps

Unblocks Phase 03 (Server Actions read/write against these tables).
