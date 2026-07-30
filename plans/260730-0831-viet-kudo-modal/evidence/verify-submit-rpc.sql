-- Evidence for phase-03: the submit_kudo RPC.
--   docker exec -i supabase_db_<project> psql -U postgres -d postgres < this-file
--
-- Proves:
--   1. a full submit writes kudo + hashtags + images + mentions in one call
--   2. free-text hashtags are created, and case variants converge on one row
--   3. the RPC refuses an unauthenticated caller
--   4. the RPC cannot be used to forge a sender (sender comes from auth.uid())
--   5. a failure partway leaves NOTHING behind (transactional)
--   6. anonymity survives the RPC path end to end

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
-- Harness plumbing: the blocks below switch role, and neither role can read a
-- temp table owned by postgres without this. Nothing to do with the schema.
grant select on actor to authenticated, anon;

\echo '=== 1. full submit as Alice ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;

  select public.submit_kudo(
    (select bob from actor),
    'Người truyền động lực cho tôi',
    '<p>Cảm ơn bạn rất nhiều</p>',
    'Cảm ơn bạn rất nhiều',
    array['TeamWork', 'a brand new tag'],
    array[]::text[],
    array[(select carol from actor)],
    false,
    null
  ) as new_kudo_id;
commit;

\echo '--- rows written ---'
select
  (select count(*) from public.kudos)         as kudos,
  (select count(*) from public.kudo_hashtags) as tag_links,
  (select count(*) from public.kudo_mentions) as mentions,
  (select count(*) from public.hashtags where not is_official) as ad_hoc_tags;

\echo '=== 2. case variants converge on ONE hashtag row ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select public.submit_kudo(
    (select bob from actor), 'Second', '<p>x</p>', 'x',
    array['  TEAMWORK  ', 'teamwork', 'TeamWork'],   -- one tag, three spellings
    array[]::text[], array[]::uuid[], false, null
  ) is not null as submitted;
commit;

select count(*) as teamwork_rows from public.hashtags where slug = 'teamwork';
select count(*) as links_on_second_kudo
from public.kudo_hashtags kh
join public.kudos k on k.id = kh.kudo_id
where k.title = 'Second';

\echo '=== 3. unauthenticated caller is REFUSED ==='
begin;
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select public.submit_kudo(
    (select bob from actor), 'Nope', '<p>x</p>', 'x',
    array['TeamWork'], array[]::text[], array[]::uuid[], false, null
  );
rollback;

\echo '=== 4. sender is auth.uid(), not anything the caller supplies ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', carol_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select public.submit_kudo(
    (select bob from actor), 'From Carol', '<p>x</p>', 'x',
    array['TeamWork'], array[]::text[], array[]::uuid[], false, null
  ) is not null as submitted;
commit;

select (k.sender_id = a.carol) as sender_is_carol
from public.kudos k, actor a where k.title = 'From Carol';

\echo '=== 5. a failing submit writes NOTHING (6 tags -> whole call rolls back) ==='
select count(*) as kudos_before from public.kudos;
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select public.submit_kudo(
    (select bob from actor), 'Too many tags', '<p>x</p>', 'x',
    array['t1','t2','t3','t4','t5','t6'],
    array[]::text[], array[]::uuid[], false, null
  );
commit;
select count(*) as kudos_after from public.kudos;
select count(*) as orphan_titled_rows from public.kudos where title = 'Too many tags';

\echo '=== 6. anonymity survives the RPC path ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select public.submit_kudo(
    (select bob from actor), 'Anon via rpc', '<p>x</p>', 'x',
    array['TeamWork'], array[]::text[], array[]::uuid[], true, 'Một người ẩn danh'
  ) is not null as submitted;
commit;

begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', bob_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select title, sender_id, sender_name, anonymous_name
  from public.kudos_feed where title = 'Anon via rpc';
rollback;

\echo '=== 6b. anonymous_name is dropped on a SIGNED kudo ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select public.submit_kudo(
    (select bob from actor), 'Signed with stale name', '<p>x</p>', 'x',
    array['TeamWork'], array[]::text[], array[]::uuid[], false, 'ignored'
  ) is not null as submitted;
commit;
select anonymous_name is null as stale_name_dropped
from public.kudos where title = 'Signed with stale name';

\echo '=== 7. verify_kudo_image_paths: empty list passes, unknown path fails ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', alice_uid, 'role', 'authenticated')::text, true) from actor;
  set local role authenticated;
  select
    public.verify_kudo_image_paths(array[]::text[])            as empty_ok,
    public.verify_kudo_image_paths(array['not/a/real.jpg'])    as unknown_rejected;
rollback;

\echo '=== done ==='
