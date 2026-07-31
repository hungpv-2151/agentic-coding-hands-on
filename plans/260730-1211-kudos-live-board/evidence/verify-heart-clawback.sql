-- Evidence: the heart rules from MoMorph spec C.4.1 hold, including the one that
-- is easy to get subtly wrong — a special-day heart claws back exactly 2, even
-- when it is withdrawn on an ordinary day.
--
-- Run against a fresh database:
--     npx supabase db reset
--     psql "$(npx supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" \
--       -f plans/260730-1211-kudos-live-board/evidence/verify-heart-clawback.sql
--
-- The bug this file is built to catch: resolving the multiplier when the heart is
-- REMOVED rather than storing what it credited. That version passes any test where
-- both actions happen on the same day and silently inflates scores forever
-- otherwise. Check 4 is the one that fails for that implementation.

\set ON_ERROR_STOP on

begin;

-- Fixtures --------------------------------------------------------------------
-- Three profiles: a Kudo sender (who EARNS the hearts, per spec C.4.1), a
-- recipient, and a bystander who does the hearting.
--
-- Each needs a REAL auth.users row, not just a profile. The RLS policies resolve
-- the caller through public.current_profile_id(), which joins auth.uid() to
-- profiles.user_id — so a profile with a dangling user_id would make every
-- policy check below silently resolve to NULL and the assertions meaningless.
-- (The FK refuses it outright, which is the better failure.)
--
-- The empty-string token columns mirror supabase/seeds/dev/sunner-roster.sql:
-- GoTrue scans them into Go strings and a NULL there breaks user lookup.
insert into auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token,
  email_change_token_new, email_change_token_current, email_change
)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-1000-0000-0000-000000000001',
   'authenticated', 'authenticated', 'heart.sender@sun-asterisk.com',
   '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb, '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-1000-0000-0000-000000000002',
   'authenticated', 'authenticated', 'heart.recipient@sun-asterisk.com',
   '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb, '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-1000-0000-0000-000000000003',
   'authenticated', 'authenticated', 'heart.giver@sun-asterisk.com',
   '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb, '', '', '', '', '');

-- The on_auth_user_created trigger has already created a profile for each of the
-- three inserts above and linked it to the account. Claim those rows rather than
-- inserting duplicates — the emails are unique, so a second insert would fail.
update public.profiles set id = 'aaaaaaaa-0000-0000-0000-000000000001', department = 'CEVC1'
  where email = 'heart.sender@sun-asterisk.com';
update public.profiles set id = 'aaaaaaaa-0000-0000-0000-000000000002', department = 'CEVC2'
  where email = 'heart.recipient@sun-asterisk.com';
update public.profiles set id = 'aaaaaaaa-0000-0000-0000-000000000003', department = 'CEVC3'
  where email = 'heart.giver@sun-asterisk.com';

insert into public.kudos (id, sender_id, recipient_id, title, body_html, body_text)
values
  ('bbbbbbbb-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000002',
   'HEART EVIDENCE', '<p>thanks</p>', 'thanks');

do $$
declare
  v_hearts int;
begin
  -- 1. An ordinary-day heart is worth 1, and it credits the Kudo's SENDER.
  --    Not the recipient — spec C.4.1: "tài khoản gửi lời cảm ơn ... sẽ được cộng 1 tim".
  insert into public.kudo_hearts (kudo_id, profile_id, weight)
  values ('bbbbbbbb-0000-0000-0000-000000000001',
          'aaaaaaaa-0000-0000-0000-000000000003',
          public.heart_multiplier_for_today());

  select hearts_received into v_hearts
  from public.profile_kudos_stats
  where profile_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if v_hearts <> 1 then
    raise exception 'FAIL 1: ordinary heart credited % to the sender, expected 1', v_hearts;
  end if;

  -- The recipient earns nothing from a heart. If this fails, the credit is
  -- flowing to the wrong party.
  select hearts_received into v_hearts
  from public.profile_kudos_stats
  where profile_id = 'aaaaaaaa-0000-0000-0000-000000000002';
  if v_hearts <> 0 then
    raise exception 'FAIL 2: recipient was credited % hearts, expected 0', v_hearts;
  end if;

  -- 2. Withdrawing an ordinary heart returns exactly 1.
  delete from public.kudo_hearts
  where kudo_id = 'bbbbbbbb-0000-0000-0000-000000000001'
    and profile_id = 'aaaaaaaa-0000-0000-0000-000000000003';

  select hearts_received into v_hearts
  from public.profile_kudos_stats
  where profile_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if v_hearts <> 0 then
    raise exception 'FAIL 3: after withdrawal the sender holds % hearts, expected 0', v_hearts;
  end if;
end $$;

-- 3. THE LOAD-BEARING CHECK.
--
-- Heart placed on a configured special day (worth 2), then withdrawn on an
-- ordinary day. The stored weight must govern the clawback, not today's calendar.
-- An implementation that re-derives the multiplier at delete time leaves 1 phantom
-- heart behind and fails here.
insert into public.heart_special_days (day, multiplier)
values (current_date, 2)
on conflict (day) do update set multiplier = 2;

do $$
declare
  v_hearts int;
  v_weight smallint;
begin
  if public.heart_multiplier_for_today() <> 2 then
    raise exception 'FAIL 4a: special day configured but multiplier is %',
      public.heart_multiplier_for_today();
  end if;

  insert into public.kudo_hearts (kudo_id, profile_id, weight)
  values ('bbbbbbbb-0000-0000-0000-000000000001',
          'aaaaaaaa-0000-0000-0000-000000000003',
          public.heart_multiplier_for_today());

  select weight into v_weight from public.kudo_hearts
  where kudo_id = 'bbbbbbbb-0000-0000-0000-000000000001'
    and profile_id = 'aaaaaaaa-0000-0000-0000-000000000003';
  if v_weight <> 2 then
    raise exception 'FAIL 4b: special-day heart stored weight %, expected 2', v_weight;
  end if;

  select hearts_received into v_hearts
  from public.profile_kudos_stats
  where profile_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if v_hearts <> 2 then
    raise exception 'FAIL 4c: special-day heart credited %, expected 2', v_hearts;
  end if;

  -- The special day ends. The heart placed during it keeps its weight.
  delete from public.heart_special_days where day = current_date;
  if public.heart_multiplier_for_today() <> 1 then
    raise exception 'FAIL 4d: multiplier still % after the special day was removed',
      public.heart_multiplier_for_today();
  end if;

  delete from public.kudo_hearts
  where kudo_id = 'bbbbbbbb-0000-0000-0000-000000000001'
    and profile_id = 'aaaaaaaa-0000-0000-0000-000000000003';

  select hearts_received into v_hearts
  from public.profile_kudos_stats
  where profile_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if v_hearts <> 0 then
    raise exception
      'FAIL 4e: withdrawing a special-day heart on an ordinary day left % hearts behind '
      '(the clawback used today''s multiplier instead of the stored weight)', v_hearts;
  end if;
end $$;

-- 4. One heart per user per Kudo (test case 91e102ba) — the composite PK.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-1000-0000-0000-000000000003","role":"authenticated"}';

do $$
begin
  insert into public.kudo_hearts (kudo_id, profile_id, weight)
  values ('bbbbbbbb-0000-0000-0000-000000000001',
          'aaaaaaaa-0000-0000-0000-000000000003', 1);
  begin
    insert into public.kudo_hearts (kudo_id, profile_id, weight)
    values ('bbbbbbbb-0000-0000-0000-000000000001',
            'aaaaaaaa-0000-0000-0000-000000000003', 1);
    raise exception 'FAIL 5: a second heart from the same user was accepted';
  exception
    when unique_violation then null;  -- expected
  end;
end $$;

reset role;
delete from public.kudo_hearts where kudo_id = 'bbbbbbbb-0000-0000-0000-000000000001';

-- 5. A sender may never heart their own Kudo (test case 63645b03). Enforced by the
--    RLS policy, so it must be exercised AS the sender, not as a superuser.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-1000-0000-0000-000000000001","role":"authenticated"}';

do $$
begin
  insert into public.kudo_hearts (kudo_id, profile_id, weight)
  values ('bbbbbbbb-0000-0000-0000-000000000001',
          'aaaaaaaa-0000-0000-0000-000000000001', 1);
  raise exception 'FAIL 6: the sender hearted their own kudo';
exception
  when insufficient_privilege then null;  -- expected: RLS refused it
end $$;

-- 6. Hearting AS SOMEBODY ELSE is refused — the other half of the insert policy.
do $$
begin
  insert into public.kudo_hearts (kudo_id, profile_id, weight)
  values ('bbbbbbbb-0000-0000-0000-000000000001',
          'aaaaaaaa-0000-0000-0000-000000000003', 1);
  raise exception 'FAIL 7: a caller hearted on another profile''s behalf';
exception
  when insufficient_privilege then null;  -- expected
end $$;

reset role;

rollback;

\echo 'PASS — verify-heart-clawback.sql: all 7 assertions held'
