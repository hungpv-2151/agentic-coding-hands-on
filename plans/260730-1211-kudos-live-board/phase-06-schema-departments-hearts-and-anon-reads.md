# Phase 06 — Schema: departments, hearts, stats views, public reads

Track B · owner: orchestrator · chains into phase 07

## Context Links
- Plan: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- MoMorph: [Live board](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ)
  · [Dropdown Phòng ban](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/WXK5AYB_rG)
  · [Dropdown Hashtag filter](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/JWpsISMAaM)
- Existing schema (read all four before writing a line):
  `supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql`,
  `..._create_kudos_hashtags_images.sql`, `..._create_kudo_storage_bucket.sql`,
  `..._create_submit_kudo_rpc.sql`

## Overview
**Priority:** Critical — every other Track B phase reads what this one defines.
**Status:** not started.
Add the department catalog, the hearts model with its special-day weighting, the
per-profile stats the cards and sidebar need, and — the delicate part — open the
masked feed to signed-out visitors without unmasking a single anonymous sender.

## Key Insights
1. **`public.kudos` has no broad SELECT policy, on purpose.** The only read policy is
   `sender_id = current_profile_id()`. Everything else reads `public.kudos_feed`, a
   **definer** view that nulls `sender_id`/`sender_name` when `is_anonymous`. Do not add
   a permissive policy to `kudos`; extend the view instead.
2. **Three side doors already documented in the migrations** must stay shut when `anon`
   arrives: `hashtags.created_by` (column-privilege–withheld), `kudo_images.storage_path`
   (author-only RLS), and `storage.objects.owner`. Each one maps an anonymous Kudo back
   to its sender. The existing migrations name all three; re-read those comments.
3. **The roster's departments do not match the design.** `supabase/seeds/dev/sunner-roster.sql`
   uses free text like `'Sun* Vietnam · Development'`; the design enumerates codes like
   `CEVC2 - CySS`. A naive `FOREIGN KEY` will fail on reset. The catalog must be inserted
   **in the migration** (reference data, not seed data — seeds run *after* migrations, so an
   FK validated at migration time cannot depend on them), orphans nulled, and the dev seed
   rewritten to catalog codes.
4. **"No self-like" cannot be a CHECK constraint** — it compares against `kudos.sender_id`
   in another table. It needs a trigger (or an FK-free `EXISTS` in the RLS `WITH CHECK`,
   which is the cleaner option here since RLS runs on every insert anyway).
5. **The clawback only works if each heart stores the weight it credited.** Reading the
   special-day table at *un-like* time would refund today's multiplier for a heart placed
   on a different day. Store `weight` on the row.
6. Hero tier keys on **distinct senders** (`1-4 / 5-9 / 10-20 / >20`, from
   `locales/vi/home.json` → `rules.receiver.tiers`); hoa-thị keys on **total Kudos received**
   (`10 / 20 / 50`). Two different denominators — the stats view must expose both.

## Requirements
**Functional**
- `departments` catalog seeded with the design's ~50 codes; `profiles.department` references it.
- `kudo_hearts` (one per user per Kudo, never the sender) + `heart_special_days` config.
- Hearts credit the **Kudo's sender**, `+1` normally and `+2` on a configured day.
- `kudos_feed` also exposes: hashtag labels, heart count, image count, recipient department,
  and — masked when anonymous — sender department.
- A `profile_kudos_stats` view exposing received count, distinct-sender count, sent count,
  and hearts received per profile.
- Official hashtag catalog reseeded to the design's 13 Vietnamese tags.
- `anon` may read the masked feed, hashtags, departments, and display-only profile columns.

**Non-functional**
- `npx supabase db reset` applies migrations + seeds cleanly from scratch.
- Feed and filter queries stay indexed; no sequential scan on the hot feed path.
- Every new function: `set search_path = ''` and fully-qualified identifiers.

## Architecture
```
departments (code PK, name, sort_order)
   ▲ FK
profiles.department ──┐
                      ├─► profile_kudos_stats (view: received, distinct_senders, sent, hearts)
kudos ────────────────┤
   ├─ kudo_hashtags ──┤
   ├─ kudo_images ────┤   (paths stay author-only; phase 07 signs them server-side)
   └─ kudo_hearts ────┴─► kudos_feed (DEFINER view — the ONLY public read path)
        │                        ▲
        └─ weight from heart_special_days at insert time
                                 │
                    anon + authenticated SELECT
```

## Related Code Files
**Create**
- `supabase/migrations/<ts>_create_departments_catalog.sql`
- `supabase/migrations/<ts>_create_kudo_hearts_and_special_days.sql`
- `supabase/migrations/<ts>_extend_kudos_feed_and_profile_stats.sql`
- `supabase/migrations/<ts>_grant_public_kudos_board_reads.sql`
- `supabase/seeds/common/departments.sql` *(only if the catalog is split out; see step 1)*
- `types/kudos-board.ts` — the prop contract all of Track A builds against
- `evidence/verify-anon-read-masking.sql`, `evidence/verify-heart-clawback.sql`

**Modify**
- `supabase/seeds/common/hashtags.sql` — reseed to the design's 13
- `supabase/seeds/dev/sunner-roster.sql` — departments become catalog codes

## Implementation Steps
1. **Departments.** `create table public.departments (code text primary key, name text not null,
   sort_order int not null)`. Insert the design's list **inside this migration** — it is
   reference data the FK depends on. Then `update public.profiles set department = null where
   department is not null and department not in (select code from public.departments)` and only
   then add the FK (`references public.departments(code) on update cascade on delete set null`).
   Comment *why* the orphan-nulling is there, so nobody "fixes" it later.
   Grant `select` on the catalog to `authenticated` **and** `anon`; RLS on with a
   `using (true)` select policy for both.
2. **Rewrite the dev roster seed** to use real catalog codes (e.g. `CEVC1 - DSV`, `STVC - R&D`)
   so an opted-in dev reset produces working department filters.
3. **Hearts.**
   ```sql
   create table public.heart_special_days (
     day date primary key,
     multiplier smallint not null default 2,
     constraint heart_special_days_multiplier_range check (multiplier between 1 and 5)
   );
   create table public.kudo_hearts (
     kudo_id    uuid not null references public.kudos (id) on delete cascade,
     profile_id uuid not null references public.profiles (id) on delete cascade,
     weight     smallint not null,
     created_at timestamptz not null default now(),
     primary key (kudo_id, profile_id),
     constraint kudo_hearts_weight_range check (weight between 1 and 5)
   );
   create index kudo_hearts_kudo_idx on public.kudo_hearts (kudo_id);
   ```
   RLS: insert/delete `to authenticated` with
   `profile_id = (select public.current_profile_id())` **and**
   `not exists (select 1 from public.kudos k where k.id = kudo_id and k.sender_id = (select public.current_profile_id()))`
   — that second clause is the no-self-like rule (TC 63645b03), and the PK is the
   one-per-user rule (TC 91e102ba).
   Select: `using (true)` for `authenticated` and `anon` — a heart row carries the
   *liker*, not the Kudo's sender, so it leaks nothing the feed already hides.
   **Withhold the `weight` column from both roles' grants** — the multiplier is
   admin configuration, not public data.
   `heart_special_days`: no client grants at all; only the RPC in phase 08 reads it.
4. **Extend `kudos_feed`.** `create or replace view` keeping `security_invoker = false`
   (re-read the migration comment explaining why invoker semantics would empty the feed).
   Add `hashtag_labels text[]` (aggregate from `kudo_hashtags`/`hashtags` — labels only,
   never `created_by`), `heart_count`, `image_count`, `recipient_department`, and
   `case when k.is_anonymous then null else sender.department end as sender_department`.
   Aggregate via lateral subqueries so the row count stays one-per-Kudo.
5. **`profile_kudos_stats` view** — definer, per profile: `kudos_received`,
   `distinct_senders`, `kudos_sent`, `hearts_received` (sum over hearts on Kudos they sent).
   `hearts_received` sums `weight`, which is why the view must be definer: the column is
   withheld from client grants. Grant select to `authenticated` and `anon`.
   Index support: `kudo_hearts_kudo_idx` plus the existing `kudos_sender_idx` and
   `kudos_recipient_created_idx`.
6. **Reseed hashtags** to the design's 13: Toàn diện, Giỏi chuyên môn, Hiệu suất cao,
   Truyền cảm hứng, Cống hiến, Aim High, Be Agile, Wasshoi, Hướng mục tiêu, Hướng khách hàng,
   Chuẩn quy trình, Giải pháp sáng tạo, Quản lý xuất sắc — all `is_official = true`.
   Demote the 10 placeholder English tags with `update ... set is_official = false`; do **not**
   delete them (`kudo_hashtags.hashtag_id` is `on delete restrict`, and a dev database may
   already reference them).
7. **Public reads.** Grant `select` on `public.kudos_feed`, `public.hashtags`
   (columns `id, label, slug, is_official, created_at` — **not** `created_by`),
   `public.kudo_hashtags`, `public.departments`, `public.profile_kudos_stats`, and
   `public.profiles (id, full_name, avatar_url, department)` to `anon`; add matching
   `to anon` select policies where RLS is enabled. Grant `anon` **nothing** on
   `public.kudos`, `public.kudo_images`, `public.kudo_mentions`, `storage.objects`,
   or any function.
8. **Write `types/kudos-board.ts`** — `BoardKudo`, `HighlightKudo`, `SpotlightNode`,
   `BoardStats`, `PrizeRecipient`, `HeroTier`, `BoardFilters`, plus a
   `HOA_THI_THRESHOLDS = [10, 20, 50]` and `HERO_TIER_THRESHOLDS` constant so the UI and
   the queries agree on one source. Publish it early — Track A blocks on nothing else.
9. **Write both evidence scripts** and run them against a fresh `db reset`.

## Todo List
- [ ] Read all four existing migrations end to end, including the comments
- [ ] `departments` catalog + in-migration insert + orphan nulling + FK + grants/RLS
- [ ] Rewrite `sunner-roster.sql` departments to catalog codes
- [ ] `heart_special_days` + `kudo_hearts` with weight, PK, no-self-like RLS, column grants
- [ ] Extend `kudos_feed` (hashtags, counts, departments; sender_department masked)
- [ ] `profile_kudos_stats` definer view + grants
- [ ] Reseed hashtags to the design's 13; demote (never delete) the old 10
- [ ] `anon` grants + policies, and confirm the four withheld surfaces stay withheld
- [ ] `types/kudos-board.ts` published for Track A
- [ ] `evidence/verify-anon-read-masking.sql` passes
- [ ] `evidence/verify-heart-clawback.sql` passes
- [ ] `npx supabase db reset` clean, then with `SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql"`

## Success Criteria
- Fresh `db reset` applies everything, with and without the dev seed.
- As `anon`: `kudos_feed` returns rows; `sender_id`/`sender_name`/`sender_department` are
  NULL for every anonymous Kudo; `select * from kudos`, `kudo_images`, and
  `hashtags.created_by` are all refused.
- As a second `authenticated` user: same masking holds, and no join through
  `hashtags.created_by`, `kudo_images`, or `storage.objects` recovers a sender.
- Liking your own Kudo is refused; liking twice is refused; un-liking a special-day heart
  returns exactly 2.
- Department filter options come from the catalog and match the design's list.

## Risk Assessment
| Risk | Mitigation |
|------|-----------|
| The FK breaks `db reset` because roster departments are free text | Catalog inserted in-migration; orphans nulled before the FK is added; dev seed rewritten (steps 1-2) |
| `create or replace view` fails — Postgres refuses column renames/reorders | Add new columns at the END, or `drop view` + recreate and re-grant in the same migration. Re-granting is mandatory: dropping the view drops its grants |
| Widening reads to `anon` unmasks a sender | Four evidence assertions in `verify-anon-read-masking.sql`, one per documented side door |
| `weight` leaks the admin special-day calendar | Column withheld from both client grants; only the definer stats view reads it |
| Aggregates in `kudos_feed` fan the row count out | Lateral subqueries, not joins; assert one row per Kudo in the evidence script |

## Security Considerations
- **Anonymity is the top-line constraint.** Every grant added here is a potential unmasking;
  the four withheld surfaces (`kudos` base table, `kudo_images`, `hashtags.created_by`,
  `storage.objects`) stay withheld for `anon` *and* `authenticated`.
- Definer views bypass RLS — their grants are the only thing keeping them safe. Grant
  narrowly and never to `public`.
- `heart_special_days` is admin configuration: no client role gets any privilege on it.
- Personal stats reach the sidebar through phase 07's server-side query for the *current*
  user only; `profile_kudos_stats` being public is fine (counts, no identities), but the
  sidebar must never render another user's numbers.

## Next Steps
Phase 07 consumes `kudos_feed`, `profile_kudos_stats` and `departments`, and owns the
server-side signed URLs for `kudo_images`.
