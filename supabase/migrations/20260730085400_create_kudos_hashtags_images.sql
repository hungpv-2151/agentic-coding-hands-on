-- Kudos, hashtags, images and mentions.
--
-- Anonymity is the security-critical part of this schema. A Kudo sent
-- anonymously must not be traceable to its sender through the REST API, but the
-- sender is still recorded — abuse handling needs it. The two requirements are
-- reconciled by never exposing the base table for reading and routing all reads
-- through `public.kudos_feed`, which masks the sender.

-- Hashtags -------------------------------------------------------------------
-- Curated catalog + free-text: the seeded official tags drive the dropdown, and
-- typing a new value inserts a row (see the decision in clarifications.md).
create table public.hashtags (
  id          uuid primary key default gen_random_uuid(),
  label       text        not null,
  -- Normalized form is what uniqueness is judged on, so "TeamWork", "teamwork"
  -- and " TeamWork " cannot become three separate tags. Generated, so the
  -- application cannot forget to normalize.
  slug        text        generated always as (lower(btrim(label))) stored unique,
  is_official boolean     not null default false,
  created_by  uuid        references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  constraint hashtags_label_not_blank check (btrim(label) <> ''),
  constraint hashtags_label_length    check (char_length(btrim(label)) <= 50)
);

-- Kudos ----------------------------------------------------------------------
create table public.kudos (
  id             uuid        primary key default gen_random_uuid(),
  sender_id      uuid        not null references public.profiles (id) on delete cascade,
  recipient_id   uuid        not null references public.profiles (id) on delete cascade,
  -- "Danh hiệu" — present in the design, absent from the 26 MoMorph specs.
  -- Built as required per the locked decision in clarifications.md.
  title          text        not null,
  body_html      text        not null,
  -- Plain-text projection of body_html. Kept so length validation measures real
  -- content: an empty editor serializes to "<p></p>", which is not empty HTML.
  body_text      text        not null,
  is_anonymous   boolean     not null default false,
  anonymous_name text,
  created_at     timestamptz not null default now(),

  constraint kudos_no_self         check (sender_id <> recipient_id),
  constraint kudos_title_length    check (char_length(btrim(title)) between 1 and 100),
  constraint kudos_body_length     check (char_length(btrim(body_text)) between 1 and 5000),
  constraint kudos_anon_name_length
    check (anonymous_name is null or char_length(anonymous_name) <= 50),
  -- An anonymous_name is meaningless on a signed Kudo.
  constraint kudos_anon_name_requires_anon
    check (anonymous_name is null or is_anonymous)
);

create index kudos_recipient_created_idx on public.kudos (recipient_id, created_at desc);
create index kudos_sender_idx            on public.kudos (sender_id);

-- Join tables ----------------------------------------------------------------
create table public.kudo_hashtags (
  kudo_id    uuid not null references public.kudos (id)    on delete cascade,
  hashtag_id uuid not null references public.hashtags (id) on delete restrict,
  primary key (kudo_id, hashtag_id)
);

create table public.kudo_images (
  id           uuid        primary key default gen_random_uuid(),
  kudo_id      uuid        not null references public.kudos (id) on delete cascade,
  storage_path text        not null,
  position     smallint    not null,
  created_at   timestamptz not null default now(),
  unique (kudo_id, position),
  constraint kudo_images_position_range check (position between 0 and 4)
);

create table public.kudo_mentions (
  kudo_id    uuid not null references public.kudos (id)     on delete cascade,
  profile_id uuid not null references public.profiles (id)  on delete cascade,
  primary key (kudo_id, profile_id)
);

-- Count caps -----------------------------------------------------------------
-- The Server Action validates 1-5 hashtags and 0-5 images, but application-layer
-- validation is not a constraint: a direct PostgREST call bypasses it entirely.
-- These triggers make the ceiling real.
create or replace function public.enforce_kudo_hashtag_cap()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.kudo_hashtags where kudo_id = new.kudo_id) > 5 then
    raise exception 'A Kudo may carry at most 5 hashtags'
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

create constraint trigger kudo_hashtag_cap
  after insert on public.kudo_hashtags
  deferrable initially deferred
  for each row execute function public.enforce_kudo_hashtag_cap();

create or replace function public.enforce_kudo_image_cap()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.kudo_images where kudo_id = new.kudo_id) > 5 then
    raise exception 'A Kudo may carry at most 5 images'
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

create constraint trigger kudo_image_cap
  after insert on public.kudo_images
  deferrable initially deferred
  for each row execute function public.enforce_kudo_image_cap();

-- Grants + RLS ---------------------------------------------------------------
-- A GRANT decides whether a role may touch the table at all; RLS decides which
-- rows it then sees. Policies without grants fail with "permission denied for
-- table". `anon` receives nothing — signed-out visitors read no Kudos data.
--
-- public.kudos IS granted select, but its only select POLICY is author-only, so
-- the grant exposes nothing: another user querying the base table gets zero
-- rows. The grant is needed because Postgres requires SELECT privilege for
-- `insert ... returning`, which the submit RPC depends on. Anonymity is
-- protected by the policy, not by withholding the grant.
-- `hashtags` is granted COLUMN-BY-COLUMN, and `created_by` is withheld.
--
-- A sender who invents a new tag while sending ANONYMOUSLY writes their uid
-- into hashtags.created_by. With a table-wide select grant, any authenticated
-- user could then run
--     kudos_feed -> kudo_hashtags -> hashtags.created_by
-- and recover the sender of a Kudo the feed had carefully masked. RLS cannot
-- hide a single column — column privileges can, so they are what is used here.
grant select (id, label, slug, is_official, created_at)
                     on public.hashtags      to authenticated;
grant insert (label, is_official, created_by)
                     on public.hashtags      to authenticated;
grant select, insert on public.kudos         to authenticated;
grant select, insert on public.kudo_hashtags to authenticated;
grant select, insert on public.kudo_images   to authenticated;
grant select, insert on public.kudo_mentions to authenticated;

alter table public.hashtags      enable row level security;
alter table public.kudos         enable row level security;
alter table public.kudo_hashtags enable row level security;
alter table public.kudo_images   enable row level security;
alter table public.kudo_mentions enable row level security;

create policy "hashtags are readable by authenticated users"
  on public.hashtags for select to authenticated using (true);

create policy "authenticated users may create hashtags"
  on public.hashtags for insert to authenticated
  with check (created_by = (select public.current_profile_id()));

-- A sender may write only their own Kudo. `sender_id` is re-derived from
-- the session in the Server Action too; this is the constraint that makes a
-- forged sender_id impossible rather than merely unlikely.
create policy "a sender may create their own kudo"
  on public.kudos for insert to authenticated
  with check (sender_id = (select public.current_profile_id()));

-- DELIBERATELY NARROW. There is no broad select policy on this table: a policy
-- like `using (true)` would return `sender_id` for anonymous Kudos and undo the
-- anonymity guarantee in a single query. Authors may read their own rows; every
-- other read goes through public.kudos_feed.
create policy "an author may read their own kudos"
  on public.kudos for select to authenticated
  using (sender_id = (select public.current_profile_id()));

-- Child rows are writable only by the parent Kudo's sender.
create policy "child hashtags follow their kudo"
  on public.kudo_hashtags for insert to authenticated
  with check (exists (
    select 1 from public.kudos k
    where k.id = kudo_id and k.sender_id = (select public.current_profile_id())
  ));

create policy "child images follow their kudo"
  on public.kudo_images for insert to authenticated
  with check (exists (
    select 1 from public.kudos k
    where k.id = kudo_id and k.sender_id = (select public.current_profile_id())
  ));

create policy "child mentions follow their kudo"
  on public.kudo_mentions for insert to authenticated
  with check (exists (
    select 1 from public.kudos k
    where k.id = kudo_id and k.sender_id = (select public.current_profile_id())
  ));

-- Hashtag and mention links carry no sender identity, so they are readable
-- company-wide: knowing that some Kudo is tagged #TeamWork, or mentions a given
-- Sunner, reveals nothing about who sent it.
create policy "child hashtags are readable by authenticated users"
  on public.kudo_hashtags for select to authenticated using (true);

create policy "child mentions are readable by authenticated users"
  on public.kudo_mentions for select to authenticated using (true);

-- Images are the exception, and deliberately narrower. `storage_path` is the
-- key into storage.objects, whose `owner` column is the uploader's uid — so a
-- readable path is a readable sender, and an anonymous Kudo would be unmasked
-- by walking kudo → path → owner. Only the author may read these rows.
--
-- The read path (Live Board / View Kudo, out of scope here) must therefore
-- surface attachments through server-minted signed URLs rather than by
-- loosening this policy.
create policy "an author may read their own kudo images"
  on public.kudo_images for select to authenticated
  using (exists (
    select 1 from public.kudos k
    where k.id = kudo_id and k.sender_id = (select public.current_profile_id())
  ));

-- The feed view --------------------------------------------------------------
-- NOTE — deviation from phase-02, recorded deliberately:
-- the phase file specified `security_invoker = true`. That is WRONG here and was
-- corrected during implementation. With invoker semantics the view inherits the
-- caller's RLS on `public.kudos`, whose only select policy is
-- `sender_id = current_profile_id()` — so the "feed" would return nothing but the caller's
-- own Kudos. Masking requires the view to see rows the caller cannot, which is
-- definer semantics (`security_invoker = false`, the default).
--
-- Definer views bypass RLS, so the grants below are what keeps this safe: the
-- view is readable by `authenticated` and by nobody else, and it never selects
-- sender identity for an anonymous Kudo.
create view public.kudos_feed
with (security_invoker = false) as
select
  k.id,
  k.recipient_id,
  recipient.full_name  as recipient_name,
  recipient.avatar_url as recipient_avatar_url,
  k.is_anonymous,
  case when k.is_anonymous then null else k.sender_id            end as sender_id,
  case when k.is_anonymous then null else sender.full_name       end as sender_name,
  case when k.is_anonymous then null else sender.avatar_url      end as sender_avatar_url,
  case when k.is_anonymous then k.anonymous_name else null       end as anonymous_name,
  k.title,
  k.body_html,
  k.created_at
from public.kudos k
  join public.profiles sender    on sender.id    = k.sender_id
  join public.profiles recipient on recipient.id = k.recipient_id;

comment on view public.kudos_feed is
  'Read path for Kudos. Masks sender identity when is_anonymous. Definer view — see the migration comment before changing security_invoker.';

revoke all on public.kudos_feed from anon;
grant select on public.kudos_feed to authenticated;
