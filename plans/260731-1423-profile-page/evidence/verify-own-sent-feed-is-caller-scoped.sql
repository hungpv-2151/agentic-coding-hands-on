-- Is `public.own_sent_kudos_feed` really caller-scoped, and does it really include
-- anonymous Kudos?
--
-- The two claims the whole feature rests on, and neither is provable by a unit test:
-- one is enforced by a view's WHERE clause under a role, the other by what the base
-- table holds versus what `kudos_feed` masks. So this asserts them against a live
-- database, the way `evidence/verify-anon-read-masking.sql` does for the board.
--
-- Run:  docker exec -i supabase_db_<project> psql -U postgres -d postgres -X -q \
--         -f - < this-file
-- Every assertion raises an exception on failure, so a non-zero exit IS the report.

begin;

-- Two Sunners, each linked to an auth identity so `current_profile_id()` resolves.
insert into auth.users (id, email, instance_id, aud, role)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'alice@sun-asterisk.com',
   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'bob@sun-asterisk.com',
   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

-- The auth trigger creates roster rows on insert; adopt whatever it made and link
-- them, rather than assuming ids this script invented.
update public.profiles set full_name = 'Alice', department = 'CTO'
where email = 'alice@sun-asterisk.com';
update public.profiles set full_name = 'Bob', department = 'SPD'
where email = 'bob@sun-asterisk.com';

do $$
declare
  alice_profile uuid;
  bob_profile   uuid;
  signed_id     uuid;
  anon_id       uuid;
  bobs_id       uuid;
  alice_rows    int;
  bob_rows      int;
  anon_visible  int;
  feed_masked   int;
begin
  select id into alice_profile from public.profiles where email = 'alice@sun-asterisk.com';
  select id into bob_profile   from public.profiles where email = 'bob@sun-asterisk.com';

  if alice_profile is null or bob_profile is null then
    raise exception 'FAIL setup: the auth trigger did not create both roster rows';
  end if;

  -- Alice sends two Kudos to Bob: one signed, one ANONYMOUS. Bob sends one back.
  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  values (alice_profile, bob_profile, 'IDOL GIỚI TRẺ', '<p>signed</p>', 'signed')
  returning id into signed_id;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text,
                            is_anonymous, anonymous_name)
  values (alice_profile, bob_profile, 'ẨN DANH', '<p>anon</p>', 'anon', true, 'Bí ẩn')
  returning id into anon_id;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text)
  values (bob_profile, alice_profile, 'CẢM ƠN', '<p>bobs</p>', 'bobs')
  returning id into bobs_id;

  -- ── As Alice ────────────────────────────────────────────────────────────────
  set local role authenticated;
  perform set_config('request.jwt.claims',
    '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);

  select count(*) into alice_rows from public.own_sent_kudos_feed;
  select count(*) into anon_visible from public.own_sent_kudos_feed where id = anon_id;

  -- CLAIM 1: Alice sees exactly her own two, never Bob's.
  if alice_rows <> 2 then
    raise exception 'FAIL claim 1: Alice sees % rows in own_sent_kudos_feed, expected 2', alice_rows;
  end if;
  if exists (select 1 from public.own_sent_kudos_feed where id = bobs_id) then
    raise exception 'FAIL claim 1: Alice can read Bob''s sent Kudo — the view is NOT caller-scoped';
  end if;

  -- CLAIM 2: her ANONYMOUS Kudo is in her own Sent list. This is the entire reason
  -- the view exists — `kudos_feed` cannot answer it.
  if anon_visible <> 1 then
    raise exception 'FAIL claim 2: Alice''s anonymous Kudo is missing from her Sent list';
  end if;

  -- CLAIM 3: sender fields are populated (not masked) on her own rows, so the card
  -- can render her as the author...
  if exists (select 1 from public.own_sent_kudos_feed where sender_id is null) then
    raise exception 'FAIL claim 3: sender_id is masked on the caller''s own sent rows';
  end if;
  -- ...while `is_anonymous` still rides along, so the card can badge it "Ẩn danh".
  if not exists (select 1 from public.own_sent_kudos_feed
                 where id = anon_id and is_anonymous) then
    raise exception 'FAIL claim 3: is_anonymous was dropped, so the author cannot see how it appeared';
  end if;

  -- CLAIM 4: the masking in `kudos_feed` is UNTOUCHED by all of the above — the
  -- anonymous Kudo is still masked there, even for the person who sent it.
  select count(*) into feed_masked
  from public.kudos_feed where id = anon_id and sender_id is null;
  if feed_masked <> 1 then
    raise exception 'FAIL claim 4: kudos_feed no longer masks the anonymous sender';
  end if;

  -- ── As Bob, same view, same query ───────────────────────────────────────────
  perform set_config('request.jwt.claims',
    '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}', true);

  select count(*) into bob_rows from public.own_sent_kudos_feed;

  -- CLAIM 5: two live sessions, two disjoint answers from one unparameterised query.
  if bob_rows <> 1 then
    raise exception 'FAIL claim 5: Bob sees % rows, expected 1', bob_rows;
  end if;
  if exists (select 1 from public.own_sent_kudos_feed where id in (signed_id, anon_id)) then
    raise exception 'FAIL claim 5: Bob can read Alice''s sent Kudos — including her anonymous one';
  end if;

  reset role;
  raise notice 'PASS — all 5 claims hold: caller-scoped, anonymous included, kudos_feed masking intact';
end $$;

-- ── CLAIM 6: `anon` cannot touch the view at all ──────────────────────────────
do $$
begin
  if has_table_privilege('anon', 'public.own_sent_kudos_feed', 'SELECT') then
    raise exception 'FAIL claim 6: anon holds SELECT on own_sent_kudos_feed';
  end if;
  -- ...and the contrast that makes it a decision rather than an accident: anon CAN
  -- read the board's feed, deliberately.
  if not has_table_privilege('anon', 'public.kudos_feed', 'SELECT') then
    raise exception 'FAIL claim 6: anon lost SELECT on kudos_feed — the board is now broken';
  end if;
  raise notice 'PASS — anon is revoked on own_sent_kudos_feed and still reads kudos_feed';
end $$;

-- ── CLAIM 7: column parity with `kudos_feed`, so `mapKudoRow` works unchanged ──
do $$
declare drift int;
begin
  select count(*) into drift
  from (select column_name, data_type, ordinal_position from information_schema.columns
        where table_schema='public' and table_name='kudos_feed') a
  full outer join (select column_name, data_type, ordinal_position from information_schema.columns
        where table_schema='public' and table_name='own_sent_kudos_feed') b
    on a.column_name = b.column_name and a.ordinal_position = b.ordinal_position
  where a.column_name is null or b.column_name is null or a.data_type <> b.data_type;

  if drift <> 0 then
    raise exception 'FAIL claim 7: % column(s) drift from kudos_feed — KUDOS_FEED_COLUMNS will break at runtime', drift;
  end if;
  raise notice 'PASS — column list is identical to kudos_feed';
end $$;

-- Nothing this script inserted survives.
rollback;
