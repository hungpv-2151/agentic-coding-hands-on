-- Evidence: a signed-out visitor can read the Kudos Live Board, and CANNOT
-- recover the sender of an anonymous Kudo by any documented route.
--
-- Run against a fresh database:
--     npx supabase db reset
--     psql "$(npx supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" \
--       -f plans/260730-1211-kudos-live-board/evidence/verify-anon-read-masking.sql
--
-- Every check raises on failure, so a clean run means every assertion held. The
-- four "side doors" checked below are the ones the Viết Kudo migrations named as
-- unmasking paths; this file exists so a future migration that re-opens one fails
-- here instead of shipping.

\set ON_ERROR_STOP on

begin;

-- Fixtures --------------------------------------------------------------------
-- Two Kudos from the same sender: one signed, one anonymous. The anonymous one is
-- the subject of every assertion; the signed one proves the masking is
-- conditional rather than blanket.
insert into public.profiles (id, email, full_name, department)
values
  ('11111111-1111-1111-1111-111111111111', 'evidence.sender@sun-asterisk.com',    'Evidence Sender',    'CEVC1'),
  ('22222222-2222-2222-2222-222222222222', 'evidence.recipient@sun-asterisk.com', 'Evidence Recipient', 'CEVC2');

insert into public.kudos (id, sender_id, recipient_id, title, body_html, body_text, is_anonymous, anonymous_name)
values
  ('33333333-3333-3333-3333-333333333333',
   '11111111-1111-1111-1111-111111111111',
   '22222222-2222-2222-2222-222222222222',
   'SIGNED KUDO', '<p>signed</p>', 'signed', false, null),
  ('44444444-4444-4444-4444-444444444444',
   '11111111-1111-1111-1111-111111111111',
   '22222222-2222-2222-2222-222222222222',
   'ANONYMOUS KUDO', '<p>anonymous</p>', 'anonymous', true, 'Một đồng đội');

-- A tag invented by the anonymous sender — this is what makes hashtags.created_by
-- an unmasking path rather than a hypothetical one.
insert into public.hashtags (id, label, is_official, created_by)
values ('55555555-5555-5555-5555-555555555555', 'EvidenceOnlyTag', false,
        '11111111-1111-1111-1111-111111111111');

insert into public.kudo_hashtags (kudo_id, hashtag_id)
values ('44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555');

insert into public.kudo_images (kudo_id, storage_path, position)
values ('44444444-4444-4444-4444-444444444444', 'aaaaaaaa/bbbbbbbb.png', 0);

-- Assertions as anon ----------------------------------------------------------
set local role anon;

do $$
declare
  v_count int;
  v_sender uuid;
  v_name   text;
  v_dept   text;
  v_recv   int;
begin
  -- 1. The board is READABLE. This is the point of the public-reads migration —
  --    if this fails, the widening did not land and the board is blank at the event.
  select count(*) into v_count from public.kudos_feed;
  if v_count < 2 then
    raise exception 'FAIL 1: anon reads % kudos_feed rows, expected >= 2', v_count;
  end if;

  -- 2. The signed Kudo still names its sender. Masking must be conditional.
  select sender_id, sender_name into v_sender, v_name
  from public.kudos_feed where id = '33333333-3333-3333-3333-333333333333';
  if v_sender is null or v_name is distinct from 'Evidence Sender' then
    raise exception 'FAIL 2: signed kudo lost its sender (id=%, name=%)', v_sender, v_name;
  end if;

  -- 3. The anonymous Kudo masks EVERY sender field, not just the name.
  --    department and the counters are included because a small department plus an
  --    exact Kudos count narrows a "masked" sender to one person.
  select sender_id, sender_name, sender_department, sender_kudos_received
    into v_sender, v_name, v_dept, v_recv
  from public.kudos_feed where id = '44444444-4444-4444-4444-444444444444';
  if v_sender is not null then
    raise exception 'FAIL 3a: anonymous kudo leaked sender_id %', v_sender;
  end if;
  if v_name is not null then
    raise exception 'FAIL 3b: anonymous kudo leaked sender_name %', v_name;
  end if;
  if v_dept is not null then
    raise exception 'FAIL 3c: anonymous kudo leaked sender_department %', v_dept;
  end if;
  if v_recv is not null then
    raise exception 'FAIL 3d: anonymous kudo leaked sender_kudos_received %', v_recv;
  end if;

  -- 4. One row per Kudo. The view aggregates hashtags, images and hearts via
  --    LATERAL; a plain join would fan a 10-card page into 40 cards.
  select count(*) into v_count
  from public.kudos_feed where id = '44444444-4444-4444-4444-444444444444';
  if v_count <> 1 then
    raise exception 'FAIL 4: aggregates fanned out the row count to %', v_count;
  end if;
end $$;

-- Side door 1: the base table. Carries sender_id unconditionally.
do $$
begin
  perform 1 from public.kudos limit 1;
  raise exception 'FAIL 5: anon can SELECT public.kudos — sender_id is exposed';
exception
  when insufficient_privilege then null;  -- expected
end $$;

-- Side door 2: hashtags.created_by. kudos_feed -> kudo_hashtags -> created_by
-- would name the sender this view just masked.
do $$
begin
  perform created_by from public.hashtags limit 1;
  raise exception 'FAIL 6: anon can read hashtags.created_by — anonymous senders are recoverable';
exception
  when insufficient_privilege then null;  -- expected
end $$;

-- Side door 3: kudo_images.storage_path. A readable path is a readable sender via
-- storage.objects.owner.
do $$
begin
  perform storage_path from public.kudo_images limit 1;
  raise exception 'FAIL 7: anon can read kudo_images.storage_path';
exception
  when insufficient_privilege then null;  -- expected
end $$;

-- Side door 4: storage.objects.owner directly. Supabase grants the storage schema
-- broadly, so here the guarantee is enforced by RLS returning zero rows rather
-- than by a privilege error — either outcome is a pass.
do $$
declare v_count int;
begin
  begin
    select count(*) into v_count from storage.objects where bucket_id = 'kudo-images';
  exception
    when insufficient_privilege then return;  -- also acceptable
  end;
  if v_count <> 0 then
    raise exception 'FAIL 8: anon sees % storage.objects rows in kudo-images', v_count;
  end if;
end $$;

-- Side door 5: kudo_hearts.weight. Would leak the admin special-day calendar by
-- inference — a weight of 2 announces its creation date was a bonus day.
do $$
begin
  perform weight from public.kudo_hearts limit 1;
  raise exception 'FAIL 9: anon can read kudo_hearts.weight — the special-day calendar leaks';
exception
  when insufficient_privilege then null;  -- expected
end $$;

-- Side door 6: privileged functions. A signed-out visitor reads; it never writes
-- and never asks the database a privileged question.
do $$
begin
  perform public.heart_multiplier_for_today();
  raise exception 'FAIL 10: anon can execute heart_multiplier_for_today()';
exception
  when insufficient_privilege then null;  -- expected
end $$;

reset role;

-- Same masking must hold for a SIGNED-IN user who is not the author. Anonymity is
-- not merely a signed-out concern — a colleague is the likelier snoop.
set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}';

do $$
declare v_sender uuid;
begin
  select sender_id into v_sender
  from public.kudos_feed where id = '44444444-4444-4444-4444-444444444444';
  if v_sender is not null then
    raise exception 'FAIL 11: authenticated non-author sees sender_id % on an anonymous kudo', v_sender;
  end if;

  begin
    perform created_by from public.hashtags limit 1;
    raise exception 'FAIL 12: authenticated user can read hashtags.created_by';
  exception
    when insufficient_privilege then null;  -- expected
  end;
end $$;

reset role;

-- Side door 7: the REALTIME BROADCAST payload.
--
-- New Kudos reach open browsers as a broadcast, and whatever that payload carries
-- is delivered to every subscriber including signed-out ones. It must be the Kudo id
-- and nothing else — no sender, no recipient, no timestamp that could be correlated.
-- The two anonymous fixtures above already fired the trigger.
do $$
declare
  v_payload jsonb;
  v_keys    text[];
begin
  select m.payload into v_payload
  from realtime.messages m
  where m.event = 'kudo_created'
    and m.topic = 'kudos-live-board'
  order by m.inserted_at desc
  limit 1;

  if v_payload is null then
    raise exception 'FAIL 13a: the kudo_created broadcast never fired';
  end if;

  select array_agg(k order by k) into v_keys
  from jsonb_object_keys(v_payload) as k;

  -- Exactly two keys, and only two are permitted:
  --   `kudoId` — ours, the whole point of the broadcast.
  --   `id`     — injected by realtime.send itself (`jsonb_set(payload, '{id}', ...)`),
  --              a freshly generated uuid used as the message identifier. Not a
  --              domain id, which the next assertion proves rather than assumes.
  if v_keys is distinct from array['id', 'kudoId'] then
    raise exception
      'FAIL 13b: the broadcast payload carries % — only kudoId (ours) and id '
      '(realtime.send''s message id) are permitted, or an anonymous sender becomes '
      'recoverable from a realtime event', v_keys;
  end if;

  if v_payload ->> 'kudoId' is null then
    raise exception 'FAIL 13c: the broadcast carries no kudoId';
  end if;

  -- The framework's `id` must not coincide with anything identifying. If a future
  -- version of realtime.send ever echoed a row value here, this is what catches it.
  if v_payload ->> 'id' in (
       '11111111-1111-1111-1111-111111111111',  -- the sender
       '22222222-2222-2222-2222-222222222222'   -- the recipient
     )
  then
    raise exception 'FAIL 13d: the broadcast message id echoes a profile id (%)',
      v_payload ->> 'id';
  end if;
end $$;

-- Nothing is kept: this file proves a property, it does not seed a database.
rollback;

\echo 'PASS — verify-anon-read-masking.sql: all 13 assertions held'
