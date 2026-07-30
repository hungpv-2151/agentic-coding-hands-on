-- Evidence for phase-02 success criteria. Run against the local stack:
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f this-file
--
-- Proves, by query rather than by inspection:
--   1. the auth trigger populates public.profiles
--   2. a sender cannot forge sender_id (RLS insert check)
--   3. a Sunner cannot send a Kudo to themselves (check constraint)
--   4. an anonymous Kudo does not expose its sender to another user
--   5. a signed Kudo DOES expose its sender (masking is conditional, not blanket)
--   6. the base table leaks nothing broadly — only the author sees their own row
--   7. signed-out (anon) callers can read neither the feed nor the directory
--   8. the hashtag and image ceilings are enforced in the database

\set ON_ERROR_STOP off
\timing off

-- Actors ---------------------------------------------------------------------
-- A profile id and an auth user id are now DIFFERENT values: a roster row owns
-- its own primary key and only gains `user_id` when its owner first signs in.
-- So each actor needs both — the profile id for sender/recipient columns, the
-- user id for the JWT `sub` claim. Only linked profiles can act.
create temporary table actor as
select
  a.id as alice, a.user_id as alice_uid,
  b.id as bob,   b.user_id as bob_uid,
  c.id as carol, c.user_id as carol_uid
from (select id, user_id from public.profiles where user_id is not null order by full_name offset 0 limit 1) a,
     (select id, user_id from public.profiles where user_id is not null order by full_name offset 1 limit 1) b,
     (select id, user_id from public.profiles where user_id is not null order by full_name offset 2 limit 1) c;

-- The blocks below run as role `authenticated`, which cannot read a temp table
-- owned by postgres. Harness plumbing only — nothing to do with the schema.
grant select on actor to authenticated;

\echo '=== 1. auth trigger populated the directory ==='
select count(*) as profile_count, (select count(*) from auth.users) as auth_user_count
from public.profiles;

\echo '=== 1b. official hashtags seeded ==='
select count(*) as official_hashtags from public.hashtags where is_official;

-- Helper: become a given user -------------------------------------------------
\echo '=== 2. forged sender_id is REJECTED (expect: policy violation) ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  select bob, carol, 'Forged', '<p>x</p>', 'x' from actor;   -- sender_id <> auth.uid()
rollback;

\echo '=== 3. self-kudo is REJECTED (expect: kudos_no_self violation) ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  select alice, alice, 'Self', '<p>x</p>', 'x' from actor;
rollback;

-- Seed two Kudos from Alice: one anonymous, one signed ------------------------
\echo '=== 4. seeding one anonymous + one signed kudo as Alice ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text, is_anonymous, anonymous_name)
  select alice, bob, 'Anonymous praise', '<p>thank you</p>', 'thank you', true, 'Một người ẩn danh' from actor;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  select alice, carol, 'Signed praise', '<p>thank you</p>', 'thank you' from actor;
commit;

\echo '=== 5. AS BOB: anonymous kudo must show sender_id NULL; signed must show Alice ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select title, is_anonymous, sender_id, sender_name, anonymous_name
  from public.kudos_feed
  order by title;
rollback;

\echo '=== 6. AS BOB: base table exposes nothing (expect 0 rows) ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select count(*) as rows_bob_can_see_on_base_table from public.kudos;
rollback;

\echo '=== 6b. AS ALICE: author sees her own 2 rows on the base table ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select count(*) as rows_alice_can_see_on_base_table from public.kudos;
rollback;

\echo '=== 7. AS ANON (signed out): feed and directory must both be empty/denied ==='
begin;
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select count(*) as anon_feed_rows from public.kudos_feed;
rollback;

begin;
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select count(*) as anon_profile_rows from public.profiles;
rollback;

-- NOTE: the parent insert and the child insert must be SEPARATE statements. A
-- data-modifying CTE's new row is not visible to a policy subquery running in
-- the same statement, so `with k as (insert ... returning id)` would trip the
-- child insert policy before the cap trigger is ever reached. The submit RPC in
-- phase 03 inserts in separate statements for the same reason.
\echo '=== 8. hashtag ceiling: a 6th tag on one kudo is REJECTED ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  select alice, bob, 'Six tags', '<p>x</p>', 'x' from actor;

  insert into public.kudo_hashtags (kudo_id, hashtag_id)
  select (select id from public.kudos where title = 'Six tags'), h.id
  from (select id from public.hashtags limit 6) h;
commit;   -- deferred constraint trigger fires here

\echo '=== 8b. image ceiling: a 6th image on one kudo is REJECTED ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  select alice, bob, 'Six images', '<p>x</p>', 'x' from actor;

  insert into public.kudo_images (kudo_id, storage_path, position)
  select (select id from public.kudos where title = 'Six images'), g || '/img.jpg', g
  from generate_series(0, 5) g;
commit;

\echo '=== 8c. five tags on one kudo is ACCEPTED (the cap is 5, not 0) ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  select alice, bob, 'Five tags', '<p>x</p>', 'x' from actor;

  insert into public.kudo_hashtags (kudo_id, hashtag_id)
  select (select id from public.kudos where title = 'Five tags'), h.id
  from (select id from public.hashtags limit 5) h;
commit;

\echo '=== 9. REGRESSION: hashtags.created_by must NOT be readable ==='
-- A sender inventing a new tag on an ANONYMOUS Kudo writes their uid into
-- hashtags.created_by. If that column were selectable, the join
--     kudos_feed -> kudo_hashtags -> hashtags.created_by
-- would unmask them despite the feed nulling sender_id. Closed by a
-- column-level GRANT that withholds created_by. Both queries must ERROR.
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select h.created_by from public.hashtags h limit 1;   -- expect: permission denied
rollback;

begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select f.title, h.created_by                          -- expect: permission denied
  from public.kudos_feed f
  join public.kudo_hashtags kh on kh.kudo_id = f.id
  join public.hashtags h on h.id = kh.hashtag_id;
rollback;

\echo '=== 9b. ...while the legitimate catalog read still works ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select count(*) as catalog_rows_visible
  from (select id, label, is_official from public.hashtags) x;
rollback;

\echo '=== 10. REGRESSION: profiles.email must NOT be readable (reviewer H1) ==='
-- The directory is searchable company-wide so recipient/@-mention lookup works,
-- but the app never renders an address. A table-wide select grant turned "find a
-- colleague to thank" into "download every colleague's email". Withheld by a
-- column-level GRANT. Must ERROR.
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select email from public.profiles limit 1;      -- expect: permission denied
rollback;

\echo '=== 10b. ...while directory search on the granted columns still works ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select count(*) as searchable_profiles
  from (select id, full_name, avatar_url, department from public.profiles) x;
rollback;

\echo '=== done ==='
