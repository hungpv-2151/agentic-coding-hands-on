-- Hearts (lượt thả tim) and the admin-configured special days that double them.
--
-- The rules from MoMorph spec C.4.1, in full:
--   * one heart per user per Kudo;
--   * a Kudo's own sender may never heart it;
--   * each heart credits the Kudo's SENDER with +1 — the reward flows to whoever
--     wrote the thanks, not to whoever received them;
--   * on an admin-configured special day a heart is worth +2 instead;
--   * un-hearting claws back EXACTLY what was credited.
--
-- That last clause is the whole reason `weight` is a stored column rather than a
-- lookup at read time. Reading the special-day table when the heart is REMOVED
-- would refund today's multiplier for a heart placed on some other day: heart on
-- a special day (+2), un-heart on an ordinary one (-1), and the sender keeps a
-- phantom point forever. Storing what was actually credited is the only version
-- that balances.

create table public.heart_special_days (
  day        date     primary key,
  multiplier smallint not null default 2,
  -- A bound, so a mis-typed configuration row cannot mint an arbitrary score.
  constraint heart_special_days_multiplier_range check (multiplier between 1 and 5)
);

comment on table public.heart_special_days is
  'Admin-configured days on which a heart is worth more than 1. No client role holds any privilege here — see public.heart_multiplier_for_today().';

create table public.kudo_hearts (
  kudo_id    uuid        not null references public.kudos (id)    on delete cascade,
  profile_id uuid        not null references public.profiles (id) on delete cascade,
  -- What this heart credited the Kudo's sender. Frozen at insert time.
  weight     smallint    not null,
  created_at timestamptz not null default now(),
  -- The composite PK IS the "one heart per user per Kudo" rule (spec C.4.1,
  -- test case 91e102ba). A uniqueness constraint enforces it for every caller,
  -- including a direct PostgREST call that never sees our Server Action.
  primary key (kudo_id, profile_id),
  constraint kudo_hearts_weight_range check (weight between 1 and 5)
);

comment on table public.kudo_hearts is
  'One row per (Kudo, hearter). `weight` records what this heart credited the Kudo sender, so removing it claws back exactly that much. Never re-derive the weight from today''s date.';

-- The feed aggregates hearts per Kudo on every page, so this index is on the
-- hot path rather than a precaution.
create index kudo_hearts_kudo_idx    on public.kudo_hearts (kudo_id);
-- "Which of these Kudos have I hearted?" — one lookup per feed render.
create index kudo_hearts_profile_idx on public.kudo_hearts (profile_id);

/**
 * Today's heart multiplier.
 *
 * `heart_special_days` is admin configuration: publishing it would tell every
 * Sunner exactly which days to save their hearts for, which defeats the point of
 * a surprise bonus day. But the client still needs the weight applied.
 *
 * This function is the narrow keyhole — it returns ONE integer for TODAY and
 * discloses nothing about any other date. `security definer` because the caller
 * has no privilege on the table at all.
 */
create or replace function public.heart_multiplier_for_today()
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select d.multiplier from public.heart_special_days d where d.day = current_date),
    1::smallint
  );
$$;

revoke all     on function public.heart_multiplier_for_today() from public, anon;
grant  execute on function public.heart_multiplier_for_today() to authenticated;

-- Grants + RLS ---------------------------------------------------------------
-- `weight` is WITHHELD from both client roles. Granting it would leak the
-- special-day calendar by inference: a row with weight = 2 announces that its
-- creation date was a bonus day. Column privileges are the only way to hide a
-- single column — RLS restricts rows, not columns.
--
-- Heart counts still reach the UI, because `public.kudos_feed` is a DEFINER view
-- and does not run under these grants.
grant select (kudo_id, profile_id, created_at) on public.kudo_hearts to authenticated, anon;
grant insert (kudo_id, profile_id, weight)     on public.kudo_hearts to authenticated;
grant delete                                   on public.kudo_hearts to authenticated;

alter table public.kudo_hearts        enable row level security;
alter table public.heart_special_days enable row level security;

-- Readable company-wide, including by signed-out visitors.
--
-- Safe in a way the parent `kudos` table is not: a heart row names the HEARTER,
-- who is never masked, and says nothing about the Kudo's sender. Anonymity lives
-- one table up.
create policy "hearts are readable by everyone"
  on public.kudo_hearts for select
  to authenticated, anon
  using (true);

-- Both write policies carry the same two clauses, and both clauses matter:
--
--   1. `profile_id = current_profile_id()` — you may only heart AS yourself.
--      Without it, a caller could POST someone else's profile_id and vote twice.
--   2. the `not exists` — the no-self-heart rule (spec C.4.1, test case
--      63645b03). It has to be a policy rather than a CHECK constraint because it
--      compares against `kudos.sender_id`, which lives in another table.
--      The Server Action checks it too; this is the layer that cannot be skipped.
create policy "a sunner may heart another sunner's kudo"
  on public.kudo_hearts for insert
  to authenticated
  with check (
    profile_id = (select public.current_profile_id())
    and not exists (
      select 1 from public.kudos k
      where k.id = kudo_id
        and k.sender_id = (select public.current_profile_id())
    )
  );

create policy "a sunner may withdraw their own heart"
  on public.kudo_hearts for delete
  to authenticated
  using (profile_id = (select public.current_profile_id()));

-- No policy and no grant on heart_special_days. RLS is enabled with zero
-- policies, which denies everything to every non-superuser role — belt and
-- braces beside the withheld grant. Only the definer function above reads it.
