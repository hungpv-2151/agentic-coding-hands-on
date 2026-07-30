-- Sunner directory.
--
-- This is the FIRST migration in this repository — Supabase had been auth-only
-- until now.
--
-- `public.profiles` is a ROSTER, not a mirror of `auth.users`. The distinction
-- matters: a Kudo is addressed to a colleague, and you must be able to thank
-- someone who has not happened to sign in yet. Keying profiles on
-- `auth.users.id` would mean the directory only ever contains people who have
-- already logged in — so on day one the very first Sunner sees an empty
-- recipient search and the feature is unusable. (That is precisely the defect
-- this schema shape was changed to fix; see plans/.../reports for the trace.)
--
-- So: a profile owns its own id, carries the email as its natural key, and
-- gains a `user_id` the moment its owner first authenticates.

-- Trigram search: recipient autocomplete runs `ILIKE '%term%'` on every
-- keystroke, which cannot use a btree index. pg_trgm + GIN makes it indexable.
create extension if not exists pg_trgm with schema extensions;
-- citext gives us case-insensitive email equality for free, which is what the
-- login-to-roster link below depends on.
create extension if not exists citext with schema extensions;

create table public.profiles (
  id          uuid primary key default gen_random_uuid(),
  -- NULL until this Sunner first signs in. A roster row with no user_id is a
  -- perfectly valid Kudo recipient.
  user_id     uuid unique references auth.users (id) on delete set null,
  email       extensions.citext not null unique,
  full_name   text        not null,
  avatar_url  text,
  department  text,
  created_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Sunner roster. Rows may exist before their owner ever logs in; user_id links a row to auth.users on first sign-in. Source for Kudo recipient search and @-mentions.';

create index profiles_full_name_trgm_idx
  on public.profiles using gin (full_name extensions.gin_trgm_ops);

-- Only Sun* addresses may hold an account. Enforced in three places — the
-- Google `hd` hint, the /auth/callback check, and here — because the first is
-- only a UI hint and the second is application code. This is the layer that
-- cannot be bypassed, and it is what keeps a stray address out of the roster
-- that recipient search reads from.
create or replace function public.is_allowed_sunner_email(p_email text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  -- `_%@` not `%@`: the leading underscore forces at least one character of
  -- local part, so a bare "@sun-asterisk.com" is refused. Without it this
  -- predicate would be strictly more permissive than its TypeScript twin in
  -- `utils/auth/sunner-domain.ts`, and "the database also enforces it" would
  -- quietly stop being true for that one input.
  select lower(btrim(coalesce(p_email, ''))) like '_%@sun-asterisk.com';
$$;

alter table public.profiles
  add constraint profiles_email_is_sunner
  check (public.is_allowed_sunner_email(email::text));

/**
 * Link a new auth user to their roster row, or create one for them.
 *
 * `security definer` is required to write into public.profiles from the auth
 * schema's trigger context. `set search_path = ''` plus fully-qualified
 * identifiers is the documented Supabase hardening — without it, a schema
 * earlier on the search path could shadow an identifier and turn this function
 * into a privilege-escalation path.
 */
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_avatar    text;
  v_linked    int;
begin
  -- A non-Sun address gets NO profile. The account may exist briefly in
  -- auth.users (Supabase creates it during the code exchange, before any of our
  -- code runs) but it never reaches the roster, so it can never be searched,
  -- mentioned, or sent a Kudo. /auth/callback then signs it out and deletes it.
  if not public.is_allowed_sunner_email(new.email) then
    return new;
  end if;

  v_full_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    split_part(coalesce(new.email, 'sunner'), '@', 1)
  );
  v_avatar := nullif(new.raw_user_meta_data ->> 'avatar_url', '');

  -- Preferred path: this Sunner is already on the roster. Claim that row rather
  -- than creating a duplicate, and keep whatever the roster already knew
  -- (department in particular — Google does not supply it, so overwriting the
  -- roster value with NULL is exactly the data loss to avoid here).
  update public.profiles p
  set user_id    = new.id,
      full_name  = coalesce(nullif(v_full_name, ''), p.full_name),
      avatar_url = coalesce(v_avatar, p.avatar_url)
  where p.email = new.email::extensions.citext
    and p.user_id is null;

  get diagnostics v_linked = row_count;

  -- Not on the roster (a new joiner, or an unseeded environment): create one.
  if v_linked = 0 then
    insert into public.profiles (user_id, email, full_name, avatar_url)
    values (new.id, new.email::extensions.citext, v_full_name, v_avatar)
    on conflict (email) do update
      set user_id = excluded.user_id
      where public.profiles.user_id is null;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/**
 * The caller's roster id.
 *
 * Everything downstream used to compare against `auth.uid()` directly, which
 * only worked while profiles.id WAS the auth id. Now that a profile owns its
 * own id, this is the single place that translates between the two — RLS
 * policies and `submit_kudo` all go through it rather than re-deriving it.
 *
 * `stable` (not `immutable`): it reads a table.
 */
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.profiles p where p.user_id = (select auth.uid());
$$;

revoke all     on function public.current_profile_id() from public, anon;
grant  execute on function public.current_profile_id() to authenticated;

-- Grants + RLS ---------------------------------------------------------------
-- Both are required and they do different jobs: a GRANT decides whether a role
-- may touch the table at all, RLS decides which rows it then sees. Policies
-- without grants fail with "permission denied for table"; grants without RLS
-- expose everything. `anon` is granted nothing here by design.
--
-- Granted COLUMN-BY-COLUMN, withholding `email` and `user_id`. The directory has
-- to be searchable company-wide for recipient and @-mention lookup, but the app
-- never renders an address — a table-wide grant would have turned "let me find a
-- colleague to thank" into "download every colleague's email", which is a
-- different thing to hand out. `user_id` is withheld for the same reason it
-- matters elsewhere in this schema: it maps a roster row to an auth identity,
-- and an anonymous Kudo's sender must not be recoverable by joining on it.
-- RLS restricts rows, not columns, so the column list is what enforces this.
-- `public.kudos_feed` still resolves names because it is a definer view and
-- does not run under these grants.
grant select (id, full_name, avatar_url, department, created_at)
  on public.profiles to authenticated;

-- A Sunner may edit their own display fields — never their id, email or
-- user_id, which are owned by the roster and the auth record.
grant update (full_name, avatar_url, department)
  on public.profiles to authenticated;

alter table public.profiles enable row level security;

-- Any signed-in Sunner may search the directory, including roster rows whose
-- owner has not logged in yet — that is the point. Signed-out visitors may not:
-- the homepage is public, but the roster is not.
create policy "profiles are readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "a profile is editable only by its owner"
  on public.profiles for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
