-- Extend the Kudos read path for the Live Board.
--
-- `public.kudos_feed` was built by the Viết Kudo plan as the ONE public read path
-- over `public.kudos`, whose only select policy is author-only. The Live Board
-- needs more per card — hashtags, heart counts, departments, and the two
-- reputation denominators — and every one of those additions is a chance to
-- unmask an anonymous sender. Each is handled below with that in mind.
--
-- WHY THIS DROPS AND RECREATES rather than `create or replace`:
-- `create or replace view` can only APPEND columns; it cannot reorder or reshape
-- an existing definition. This adds columns in logical groups beside the fields
-- they belong to, so the view is dropped and rebuilt. Dropping a view DROPS ITS
-- GRANTS — they are re-issued at the bottom of this file, and forgetting that is
-- how a definer view silently becomes unreadable.

/**
 * Per-profile Kudos counters.
 *
 * Definer, because it sums `kudo_hearts.weight` — a column deliberately withheld
 * from both client roles so the special-day calendar cannot be inferred. A
 * definer view is how the aggregate reaches the UI without the column doing so.
 *
 * The two "received" numbers are NOT interchangeable, and the difference is the
 * whole reason both are here:
 *   * `kudos_received`   — total Kudos, drives the hoa-thị stars (10/20/50).
 *   * `distinct_senders` — how many different colleagues thanked you, drives the
 *     Hero badge tiers (1-4/5-9/10-20/>20, per the Thể lệ panel).
 * Collapsing them would put the wrong badge on the wrong person.
 *
 * `hearts_received` follows spec C.4.1: a heart on a Kudo credits whoever SENT
 * that Kudo. So this sums hearts over Kudos the profile sent, not received.
 */
create view public.profile_kudos_stats
with (security_invoker = false) as
select
  p.id as profile_id,
  coalesce(recv.kudos_received,   0)::int as kudos_received,
  coalesce(recv.distinct_senders, 0)::int as distinct_senders,
  coalesce(sent.kudos_sent,       0)::int as kudos_sent,
  coalesce(sent.hearts_received,  0)::int as hearts_received
from public.profiles p
  left join lateral (
    select count(*)                  as kudos_received,
           count(distinct k.sender_id) as distinct_senders
    from public.kudos k
    where k.recipient_id = p.id
  ) recv on true
  left join lateral (
    select count(*) as kudos_sent,
           coalesce((
             select sum(h.weight)
             from public.kudo_hearts h
               join public.kudos hk on hk.id = h.kudo_id
             where hk.sender_id = p.id
           ), 0) as hearts_received
    from public.kudos k
    where k.sender_id = p.id
  ) sent on true;

comment on view public.profile_kudos_stats is
  'Kudos counters per profile. kudos_received drives hoa-thị stars; distinct_senders drives Hero tiers — different denominators, both needed. hearts_received sums hearts on Kudos this profile SENT (spec C.4.1). Definer: it reads the withheld kudo_hearts.weight column.';

-- The feed view ---------------------------------------------------------------
drop view public.kudos_feed;

create view public.kudos_feed
with (security_invoker = false) as
select
  k.id,

  -- Recipient. Never masked — a Kudo is public praise of its recipient, and the
  -- design puts their name on the card.
  k.recipient_id,
  recipient.full_name           as recipient_name,
  recipient.avatar_url          as recipient_avatar_url,
  recipient.department          as recipient_department,
  rstats.kudos_received         as recipient_kudos_received,
  rstats.distinct_senders       as recipient_distinct_senders,

  k.is_anonymous,

  -- Sender. EVERY field masked together when anonymous.
  --
  -- `department` and the two counters are masked alongside the name for a reason
  -- that is easy to miss: on their own they are not identity, but a department of
  -- six people plus an exact Kudos count narrows a "masked" sender to one person.
  -- Anonymity that leaks its own fingerprint is not anonymity.
  case when k.is_anonymous then null else k.sender_id                 end as sender_id,
  case when k.is_anonymous then null else sender.full_name            end as sender_name,
  case when k.is_anonymous then null else sender.avatar_url           end as sender_avatar_url,
  case when k.is_anonymous then null else sender.department           end as sender_department,
  case when k.is_anonymous then null else sstats.kudos_received       end as sender_kudos_received,
  case when k.is_anonymous then null else sstats.distinct_senders     end as sender_distinct_senders,
  case when k.is_anonymous then k.anonymous_name else null            end as anonymous_name,

  k.title,
  k.body_html,
  k.created_at,

  -- Hashtag LABELS only. `hashtags.created_by` is never selected here and is
  -- withheld from client grants besides: a sender who invents a tag while sending
  -- anonymously writes their own id into that column, so exposing it would walk
  -- kudos_feed -> kudo_hashtags -> hashtags.created_by straight back to the
  -- sender this view just masked.
  coalesce(tags.labels, array[]::text[]) as hashtag_labels,

  -- How many attachments, but NOT where they live.
  --
  -- `kudo_images.storage_path` is deliberately absent. The count is all the UI
  -- needs to lay out a gallery; the paths are read server-side with the service
  -- role by `utils/kudos/signed-image-urls.ts`, which is also what mints the
  -- signed URLs. Keeping paths out of every client payload means there is no
  -- path -> storage.objects.owner -> sender walk to defend against in the first
  -- place, and the author-only policy on kudo_images stays exactly as written.
  coalesce(imgs.image_count, 0)::int as image_count,

  coalesce(hearts.heart_count, 0)::int as heart_count

from public.kudos k
  join public.profiles recipient on recipient.id = k.recipient_id
  join public.profiles sender    on sender.id    = k.sender_id
  join public.profile_kudos_stats rstats on rstats.profile_id = k.recipient_id
  join public.profile_kudos_stats sstats on sstats.profile_id = k.sender_id
  -- LATERAL rather than joins-with-group-by: each of these must not multiply the
  -- row count. A plain join to kudo_hashtags would return one row per tag and
  -- turn a 10-card page into 40 cards.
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
  ) hearts on true;

comment on view public.kudos_feed is
  'Read path for Kudos. Masks sender identity AND department AND counters when is_anonymous. Carries image_count but never storage paths — those are read server-side with the service role. Definer view: see the migration comment before changing security_invoker.';

-- Re-grant. The DROP above took the old grants with it.
--
-- Definer views bypass RLS, so these grants are the ONLY thing standing between
-- the view and whoever asks. Revoke from anon explicitly rather than trusting the
-- default — the next migration is the one that decides, deliberately, to let
-- signed-out visitors read the board.
revoke all    on public.kudos_feed          from anon;
revoke all    on public.profile_kudos_stats from anon;
grant  select on public.kudos_feed          to authenticated;
grant  select on public.profile_kudos_stats to authenticated;
