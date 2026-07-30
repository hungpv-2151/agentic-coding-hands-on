-- Demo Sunner roster — LOCAL DEVELOPMENT ONLY.
--
-- NOT loaded by a bare `supabase db reset`. config.toml lists only
-- `./seeds/common/*.sql` plus `env(SUPABASE_EXTRA_SEEDS)`, so this file loads
-- only when you opt in:
--
--     SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql" npx supabase db reset
--
-- Two distinct things happen below, and the split is the whole point:
--
--   1. TEN roster rows in public.profiles, none of them tied to an account.
--      This is what a real deployment gets from an HR export before anyone has
--      logged in, and it is what makes Kudo recipient search work on day one.
--      Without it the first Sunner to sign in is the only profile in the table,
--      and since recipient search excludes yourself, every search returns
--      nothing — the modal looks broken. That was the reported defect.
--
--   2. THREE of them also get an auth.users row, so you can actually sign in
--      locally. The on_auth_user_created trigger LINKS each account to the
--      roster row that already carries its department, rather than creating a
--      second, emptier profile beside it.

-- 1. The roster ---------------------------------------------------------------
insert into public.profiles (email, full_name, department)
values
  ('nguyen.van.an@sun-asterisk.com',     'Nguyễn Văn An',      'Sun* Vietnam · Development'),
  ('tran.thi.binh@sun-asterisk.com',     'Trần Thị Bình',      'Sun* Vietnam · Design'),
  ('le.hoang.cuong@sun-asterisk.com',    'Lê Hoàng Cường',     'Sun* Vietnam · Development'),
  ('pham.minh.duc@sun-asterisk.com',     'Phạm Minh Đức',      'Sun* Vietnam · QA'),
  ('hoang.thu.ha@sun-asterisk.com',      'Hoàng Thu Hà',       'Sun* Vietnam · Business'),
  ('vu.quang.huy@sun-asterisk.com',      'Vũ Quang Huy',       'Sun* Vietnam · Development'),
  ('dang.thi.lan@sun-asterisk.com',      'Đặng Thị Lan',       'Sun* Vietnam · HR'),
  ('bui.van.nam@sun-asterisk.com',       'Bùi Văn Nam',        'Sun* Vietnam · Development'),
  ('do.thi.oanh@sun-asterisk.com',       'Đỗ Thị Oanh',        'Sun* Vietnam · Marketing'),
  ('nguyen.thanh.phong@sun-asterisk.com','Nguyễn Thanh Phong', 'Sun* Vietnam · Management')
on conflict (email) do nothing;

-- 2. Sign-in-able accounts for three of them ----------------------------------
--
-- The empty-string token columns are not decoration. GoTrue scans them into Go
-- strings, and a NULL there makes every lookup fail with "Database error
-- finding user" — which is exactly what a hand-written seed produces if it only
-- fills the obvious columns.
insert into auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at,
  created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token,
  email_change_token_new, email_change_token_current, email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  p.email::text,
  crypt('sunner-dev-password', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"google","providers":["google"]}'::jsonb,
  jsonb_build_object('full_name', p.full_name, 'email', p.email::text,
                     'email_verified', true, 'phone_verified', false),
  '', '', '', '', ''
from public.profiles p
where p.email in (
        'bui.van.nam@sun-asterisk.com',
        'dang.thi.lan@sun-asterisk.com',
        'nguyen.van.an@sun-asterisk.com'
      )
  and not exists (select 1 from auth.users u where u.email = p.email::text);

-- Every auth.users row needs a matching auth.identities row, or GoTrue treats
-- the account as having no way to sign in. `provider_id` is the provider's own
-- subject claim, which for the email provider is the user id.
insert into auth.identities (
  provider_id, user_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
select
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email',
  now(), now(), now()
from auth.users u
where u.email like '%@sun-asterisk.com'
  and not exists (
    select 1 from auth.identities i
    where i.user_id = u.id and i.provider = 'email'
  );
