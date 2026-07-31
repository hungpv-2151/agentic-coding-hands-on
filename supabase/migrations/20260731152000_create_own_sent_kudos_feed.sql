-- The caller's OWN sent Kudos, anonymous ones included.
--
-- WHY THIS VIEW EXISTS AT ALL. `public.kudos_feed` NULLs `sender_id` when a Kudo
-- is anonymous — deliberately, and that masking is load-bearing everywhere else.
-- But it makes a "sent by me" filter impossible to write against that view:
-- `.eq("sender_id", me)` silently drops every Kudo the caller sent anonymously,
-- so the profile page's "Đã gửi (25)" would sit above 20 cards. The count comes
-- from `profile_kudos_stats.kudos_sent`, which counts anonymous Kudos because it
-- reads the base table.
--
-- Two ways to close that gap. Unmask `sender_id` in `kudos_feed` for the caller's
-- own rows — which puts a conditional identity disclosure inside the one view the
-- whole app trusts to have none. Or a second, narrower view that only ever returns
-- rows the caller wrote. This is the second.
--
-- THE SECURITY BOUNDARY IS THE `where` BELOW, not application code. A definer view
-- filtered on `public.current_profile_id()` cannot be asked for someone else's
-- sent list: there is no profile id parameter to pass. Moving that predicate into
-- `utils/profile/profile-feed.ts` would turn a guarantee into a code review, and
-- the first caller that forgot it would be reading every Sunner's anonymous Kudos.
-- Do not move it.

create view public.own_sent_kudos_feed
with (security_invoker = false) as
select
  k.id,

  -- Recipient. Same shape as `kudos_feed`, never masked there or here.
  k.recipient_id,
  recipient.full_name           as recipient_name,
  recipient.avatar_url          as recipient_avatar_url,
  recipient.department          as recipient_department,
  rstats.kudos_received         as recipient_kudos_received,
  rstats.distinct_senders       as recipient_distinct_senders,

  -- Rides along even though the sender is always the caller: the card badges an
  -- anonymous Kudo "Ẩn danh" so its author can see how it appeared to everyone
  -- else. Dropping the flag would show them a signed card they never sent signed.
  k.is_anonymous,

  -- Sender fields are NOT masked here — and that is not a hole in the masking, it
  -- is the one place where masking has nothing to protect. Every row in this view
  -- was written by the caller, so `sender_*` can only ever describe the person
  -- already reading it. `kudos_feed` masks because its audience is everyone; this
  -- view's audience is one person, enforced by the `where` clause below.
  k.sender_id,
  sender.full_name              as sender_name,
  sender.avatar_url             as sender_avatar_url,
  sender.department             as sender_department,
  sstats.kudos_received         as sender_kudos_received,
  sstats.distinct_senders       as sender_distinct_senders,
  -- Kept for column parity with `kudos_feed`, and NULL for the same reason it is
  -- NULL on a signed card there: the alias is what stands in for a hidden name,
  -- and nothing is hidden from the sender.
  null::text                    as anonymous_name,

  k.title,
  k.body_html,
  k.created_at,

  -- Labels only, exactly as `kudos_feed` does. `hashtags.created_by` stays out of
  -- every client payload: the walk it enables (feed -> kudo_hashtags ->
  -- hashtags.created_by) unmasks OTHER people's anonymous Kudos, and a column that
  -- is never selected anywhere cannot be selected here by copy-paste later.
  coalesce(tags.labels, array[]::text[]) as hashtag_labels,

  -- How many attachments, never where they live. Paths are read server-side with
  -- the service role by `utils/kudos/signed-image-urls.ts`.
  coalesce(imgs.image_count, 0)::int as image_count,

  coalesce(hearts.heart_count, 0)::int as heart_count

from public.kudos k
  join public.profiles recipient on recipient.id = k.recipient_id
  join public.profiles sender    on sender.id    = k.sender_id
  join public.profile_kudos_stats rstats on rstats.profile_id = k.recipient_id
  join public.profile_kudos_stats sstats on sstats.profile_id = k.sender_id
  -- LATERAL, not joins-with-group-by: a plain join to kudo_hashtags returns one
  -- row per tag and would turn a 10-card page into 40 cards.
  left join lateral (
    select array_agg(h.label order by h.label) as labels
    from public.kudo_hashtags kh
      join public.hashtags h on h.id = kh.hashtag_id
    where kh.kudo_id = k.id
  ) tags on true
  left join lateral (
    select count(*) as image_count
    from public.kudo_images ki
    where ki.kudo_id = k.id
  ) imgs on true
  left join lateral (
    select count(*) as heart_count
    from public.kudo_hearts kh2
    where kh2.kudo_id = k.id
  ) hearts on true
-- THE boundary. Read the block comment at the top of this file before touching it.
where k.sender_id = public.current_profile_id();

comment on view public.own_sent_kudos_feed is
  'The CALLER''s sent Kudos, anonymous ones included — what kudos_feed cannot answer, because it masks sender_id. Column list is identical to kudos_feed so utils/kudos/board-kudo-mapper.ts works unchanged. Definer view whose WHERE clause is the security boundary: there is no profile-id parameter, so one Sunner cannot read another''s sent list. Sender fields are unmasked because every row belongs to whoever is reading.';

-- Grants. A NEW view has none, and a definer view bypasses RLS — so these two
-- lines are the entire access decision for this view, the same way they are for
-- `kudos_feed`.
--
-- `anon` is revoked EXPLICITLY rather than left to the default. The previous
-- migration deliberately opened `kudos_feed` and `profile_kudos_stats` to
-- signed-out visitors for the event screen; this view must not follow it there.
-- `current_profile_id()` returns NULL without a session, so an anon read would
-- return zero rows today — but that is an accident of the predicate, not a
-- decision, and a revoke says the decision out loud.
revoke all    on public.own_sent_kudos_feed from anon;
grant  select on public.own_sent_kudos_feed to authenticated;
