-- Make the Live Board live, without handing anonymous senders to every browser.
--
-- THE TRAP THIS AVOIDS, stated plainly because the wrong version is the obvious one:
--
-- The natural way to stream new Kudos is a `postgres_changes` subscription on
-- `public.kudos`. It does not work here — Realtime applies RLS per subscriber, and
-- the only select policy on that table is `sender_id = current_profile_id()`, so
-- every subscriber receives nothing but their own Kudos. The fix that then suggests
-- itself is to widen that policy. DO NOT. `public.kudos` carries `sender_id`
-- unconditionally, so a permissive select policy would push the sender of every
-- anonymous Kudo to every connected browser, in real time, forever — undoing the
-- masking in `public.kudos_feed` completely.
--
-- Instead: broadcast the new Kudo's ID and nothing else. The client re-fetches that
-- id through `kudos_feed`, which masks. The payload cannot leak what it does not
-- contain, which is also why this is safe to deliver to signed-out visitors.

/**
 * Announce a new Kudo on the board topic.
 *
 * `security definer` because `realtime.send` writes to `realtime.messages`, which
 * client roles hold no privilege on — and they must not, or a browser could forge
 * board events.
 *
 * The payload is DELIBERATELY one field. Anyone extending it should ask what the
 * new field reveals about an anonymous sender before adding it; `created_at` and
 * `recipient_id` both sound harmless and both narrow the field of candidates when
 * combined with anything else a client already knows.
 */
create or replace function public.broadcast_new_kudo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('kudoId', new.id),
    'kudo_created',
    'kudos-live-board',
    -- Public channel. Authorization on a private channel is enforced through RLS
    -- on realtime.messages, which would mean signed-out visitors need a policy
    -- there to receive board events at all — more surface for no gain, since the
    -- payload is a single opaque id and the board it feeds is itself public.
    false
  );
  return null;
end;
$$;

comment on function public.broadcast_new_kudo() is
  'Broadcasts ONLY the new Kudo id on the kudos-live-board topic. Never widen the payload without re-checking what it reveals about an anonymous sender — see the migration comment.';

-- AFTER, and returning NULL: this is a notification, not a gate. A broadcast
-- failure must never roll back a Kudo somebody just wrote.
create trigger on_kudo_created_broadcast
  after insert on public.kudos
  for each row execute function public.broadcast_new_kudo();

-- Heart counts ride a different mechanism, and can afford to.
--
-- `public.kudo_hearts` has a `using (true)` select policy for both roles, so a
-- plain `postgres_changes` subscription on it works as intended: a heart row names
-- the HEARTER, who is never masked, and says nothing about the Kudo's sender.
-- Anonymity lives one table up. (`weight` is withheld by column privilege, so the
-- replicated payload carries the keys and timestamp only.)
--
-- `supabase_realtime` is created by Supabase's own migrations; adding a table to it
-- is what makes changes replicate at all.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.kudo_hearts;
  end if;
end $$;
