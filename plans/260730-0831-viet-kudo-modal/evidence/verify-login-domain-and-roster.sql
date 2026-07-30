-- Regression evidence for the 2026-07-30 login/roster fix.
--
-- Reported: "first Google login leaves department empty, so you cannot search
-- or select a Kudo recipient." The department was a red herring — it never
-- filtered anything. The real cause was that `profiles` only ever contained
-- people who had already logged in, and recipient search excludes yourself, so
-- the first Sunner searched a directory of exactly one person: themselves.
--
-- Proves:
--   1. a roster exists BEFORE anyone logs in, and is searchable
--   2. first login LINKS to the roster row instead of creating a second one
--   3. the roster's department survives that link (Google does not supply one)
--   4. recipient search now returns colleagues, including never-logged-in ones
--   5. a non-Sun* address gets NO roster row, at the database level
--   6. a non-Sun* address cannot be inserted into the roster at all
--   7. the SQL predicate agrees with utils/auth/sunner-domain.ts

\set ON_ERROR_STOP off

\echo '=== 1. the roster exists before anyone signs in ==='
select
  count(*)                          as roster_rows,
  count(user_id)                    as already_linked,
  count(department)                 as with_department
from public.profiles;

\echo '=== 2-3. first login LINKS (no duplicate) and keeps the department ==='
select count(*) as before_login from public.profiles;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change_token_current, email_change)
values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated','authenticated',
  'hoang.thu.ha@sun-asterisk.com', '', now(), now(), now(),
  '{"provider":"google","providers":["google"]}'::jsonb,
  -- Google supplies a name and avatar, never a department.
  '{"full_name":"Hoàng Thu Hà"}'::jsonb, '','','','','');

select count(*) as after_login from public.profiles;
select full_name, department, (user_id is not null) as linked
from public.profiles where email = 'hoang.thu.ha@sun-asterisk.com';

\echo '=== 4. THE REPORTED SYMPTOM: recipient search as the freshly-logged-in user ==='
begin;
  select set_config('request.jwt.claims',
    json_build_object('sub', (select user_id from public.profiles
                              where email = 'hoang.thu.ha@sun-asterisk.com'),
                      'role', 'authenticated')::text, true);
  set local role authenticated;

  select public.current_profile_id() is not null as has_roster_profile;

  -- Exactly what utils/kudos/search-profiles.ts issues.
  select count(*) as recipients_found
  from public.profiles p
  where p.full_name ilike '%Nguy%'
    and p.id <> (select public.current_profile_id());

rollback;

\echo '--- and the key property: colleagues who have NEVER logged in are addressable ---'
-- Counted as postgres: `user_id` is deliberately withheld from the
-- authenticated column grant, so the app role cannot even ask this question.
select count(*) as addressable_but_never_logged_in
from public.profiles where user_id is null;

\echo '=== 5. a non-Sun* address gets NO roster row (trigger guard) ==='
insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change_token_current, email_change)
values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated','authenticated',
  'outsider@gmail.com', '', now(), now(), now(),
  '{"provider":"google","providers":["google"]}'::jsonb,
  '{"full_name":"Outsider"}'::jsonb, '','','','','');

select
  exists (select 1 from auth.users    where email = 'outsider@gmail.com') as auth_row_exists,
  exists (select 1 from public.profiles where email = 'outsider@gmail.com') as roster_row_exists;

\echo '=== 6. and cannot be forced into the roster directly (CHECK constraint) ==='
insert into public.profiles (email, full_name) values ('outsider@gmail.com', 'Outsider');

\echo '=== 7. the SQL predicate matches utils/auth/sunner-domain.ts case for case ==='
-- Each column holds the PREDICATE'S RESULT, so the expected reading is
-- t,t,f,f,f,f,f,f — the two `allows_*` true, every `denies_*` false.
select
  public.is_allowed_sunner_email('pham.van.hung@sun-asterisk.com')   as allows_sunner,
  public.is_allowed_sunner_email('  A.B@Sun-Asterisk.COM  ')          as allows_mixed_case,
  public.is_allowed_sunner_email('someone@gmail.com')                 as denies_personal,
  public.is_allowed_sunner_email('someone@mail.sun-asterisk.com')     as denies_subdomain,
  public.is_allowed_sunner_email('x@sun-asterisk.com.attacker.io')    as denies_suffix_trick,
  public.is_allowed_sunner_email('sun-asterisk.com@gmail.com')        as denies_local_part_only,
  -- The case that caught a real divergence: LIKE '%@...' matched a bare domain
  -- while the TypeScript rejected it. Both now refuse it.
  public.is_allowed_sunner_email('@sun-asterisk.com')                 as denies_bare_domain,
  public.is_allowed_sunner_email(null)                                as denies_null;

\echo '=== done ==='
