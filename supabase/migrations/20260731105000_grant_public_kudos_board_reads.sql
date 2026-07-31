-- Open the Kudos Live Board to signed-out visitors.
--
-- This migration DELIBERATELY widens the read surface, reversing the "anon gets
-- nothing" stance the Viết Kudo plan took. The decision is recorded in
-- plans/260730-1211-kudos-live-board/clarifications.md and rests on MoMorph test
-- case 71b3ef43: "User is unauthenticated but can view Kudos UI" — the board is
-- shown on a screen at the event, and the login wall belongs on interaction, not
-- on reading.
--
-- Everything granted below is either already-public praise or non-identifying
-- reference data. What is NOT granted is the point of this file, so it is spelled
-- out at the bottom rather than left implicit.

-- The masked feed. A definer view, so this grant is the whole access decision.
grant select on public.kudos_feed          to anon;
grant select on public.profile_kudos_stats to anon;

-- Hashtags, COLUMN BY COLUMN. `created_by` stays withheld.
--
-- Not a precaution — a live unmasking path. A sender who invents a tag while
-- sending anonymously writes their own profile id into `hashtags.created_by`. A
-- table-wide grant would let anyone walk
--     kudos_feed -> kudo_hashtags -> hashtags.created_by
-- and name the sender the feed just masked. RLS cannot hide one column; column
-- privileges can, so they are what is used.
grant select (id, label, slug, is_official, created_at) on public.hashtags to anon;
grant select on public.kudo_hashtags to anon;

-- Profiles, COLUMN BY COLUMN. `email` and `user_id` stay withheld.
--
-- The roster has to be readable for the board to render names beside avatars, but
-- the app never displays an address — a table-wide grant would turn "show me who
-- was thanked" into "download every colleague's email", for anyone on the
-- internet. `user_id` is withheld because it maps a roster row to an auth
-- identity, which is the same unmasking risk in a different column.
grant select (id, full_name, avatar_url, department, created_at)
  on public.profiles to anon;

-- Matching RLS policies. A grant without a policy returns zero rows on an
-- RLS-enabled table, so both halves are required.
create policy "hashtags are readable by signed-out visitors"
  on public.hashtags for select to anon using (true);

create policy "child hashtags are readable by signed-out visitors"
  on public.kudo_hashtags for select to anon using (true);

-- The roster becomes world-readable for display purposes. This is the widest
-- change in this migration: before it, the directory was visible only to
-- signed-in Sunners. Names and departments of award recipients are what the board
-- exists to show; addresses and auth links are withheld by the column grant above.
create policy "profiles are readable by signed-out visitors"
  on public.profiles for select to anon using (true);

-- WHAT `anon` STILL CANNOT TOUCH, and why each one matters ---------------------
--
--   public.kudos          — the base table carries `sender_id` unconditionally.
--                           Its only select policy is author-only and stays that
--                           way. Every read goes through kudos_feed.
--   public.kudo_images    — `storage_path` is the key into storage.objects, whose
--                           `owner` column is the uploader's uid. A readable path
--                           is a readable sender. Author-only, unchanged.
--   public.kudo_mentions  — who was @-mentioned inside a Kudo body; not needed to
--                           render the board.
--   storage.objects       — owner-only select, unchanged. Attachments reach the
--                           browser as signed URLs minted server-side.
--   hashtags.created_by   — withheld by column privilege (see above).
--   kudo_hearts.weight    — withheld by column privilege; it would leak the
--                           admin special-day calendar by inference.
--   every function        — including submit_kudo, verify_kudo_image_paths and
--                           heart_multiplier_for_today. A signed-out visitor
--                           reads; it never writes and never asks the database a
--                           privileged question.
--
-- `evidence/verify-anon-read-masking.sql` asserts each of these, so a future
-- migration that quietly re-opens one fails a test rather than shipping.
