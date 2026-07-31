-- Demo Kudos for the Live Board — LOCAL DEVELOPMENT ONLY.
--
-- NOT loaded by a bare `supabase db reset`. Opt in alongside the roster:
--
--     SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql" npx supabase db reset
--
-- THE `zz-` PREFIX IS LOAD-BEARING. `config.toml` expands `./seeds/dev/*.sql` in
-- sorted order, and this seed needs the roster's profiles to already exist. Without
-- a prefix sorting it after `sunner-roster.sql`, it would run first, find no
-- profiles, and insert nothing at all — a silently empty board.
--
-- It still degrades safely rather than failing the reset: if the roster is somehow
-- absent it raises a notice and returns, so a bare `db reset` is unaffected.
--
-- WHAT THIS EXISTS TO MAKE VISIBLE. A board with no data looks identical whether
-- it works or is broken. This seed produces, deliberately:
--   * a spread of heart counts, so the HIGHLIGHT carousel has a real top 5 and a
--     stable tie-break to demonstrate;
--   * ANONYMOUS Kudos, so the masking can be seen rather than trusted;
--   * recipients across several departments and hashtags, so both filters visibly
--     narrow the board;
--   * one recipient with enough Kudos to earn a Hero badge and hoa-thị stars.
-- No images: attachments need real Storage objects, and the card renders correctly
-- without them (`imageUrls` empty is a supported state).

do $$
declare
  v_senders   uuid[];
  v_tags      uuid[];
  v_sender    uuid;
  v_recipient uuid;
  v_kudo      uuid;
  v_star      uuid;   -- the Sunner who accumulates enough Kudos to earn a badge
  v_i         int;
  v_hearts    int;
  v_giver     uuid;
begin
  select array_agg(id order by email) into v_senders
  from public.profiles where email like '%@sun-asterisk.com';

  -- No roster yet: nothing to attribute Kudos to, so leave the database alone.
  if v_senders is null or array_length(v_senders, 1) < 4 then
    raise notice 'kudos-live-board seed skipped: roster has fewer than 4 profiles';
    return;
  end if;

  select array_agg(id order by label) into v_tags
  from public.hashtags where is_official;

  if v_tags is null then
    raise notice 'kudos-live-board seed skipped: no official hashtags';
    return;
  end if;

  -- The Sunner who will carry a Legend-ish badge and 1+ hoa-thị stars.
  v_star := v_senders[1];

  for v_i in 1..24 loop
    -- Rotate sender and recipient through the roster, never the same person twice
    -- (the kudos_no_self CHECK would refuse it).
    v_sender := v_senders[1 + (v_i % array_length(v_senders, 1))];

    -- Two thirds of the Kudos go to the star recipient so their counters cross the
    -- Hero and hoa-thị thresholds; the rest spread out so other cards differ.
    if v_i % 3 <> 0 then
      v_recipient := v_star;
    else
      v_recipient := v_senders[1 + ((v_i + 3) % array_length(v_senders, 1))];
    end if;

    if v_sender = v_recipient then
      continue;
    end if;

    insert into public.kudos (
      sender_id, recipient_id, title, body_html, body_text,
      is_anonymous, anonymous_name, created_at
    )
    values (
      v_sender,
      v_recipient,
      case when v_i % 4 = 0 then 'IDOL GIỚI TRẺ' else 'NGƯỜI ĐỒNG ĐỘI TUYỆT VỜI' end,
      '<p>Cảm ơn bạn đã đồng hành và hỗ trợ cả team trong suốt dự án. '
        || 'Sự tận tâm của bạn là điều khiến mọi người muốn cố gắng hơn mỗi ngày.</p>',
      'Cảm ơn bạn đã đồng hành và hỗ trợ cả team trong suốt dự án. '
        || 'Sự tận tâm của bạn là điều khiến mọi người muốn cố gắng hơn mỗi ngày.',
      -- Every fifth Kudo is anonymous, so the board always shows both branches.
      v_i % 5 = 0,
      case when v_i % 5 = 0 then 'Một đồng đội' else null end,
      -- Spread over the past fortnight so the feed's keyset ordering is meaningful
      -- and two rows never share a timestamp by accident.
      now() - (v_i * interval '11 hours')
    )
    returning id into v_kudo;

    -- One to three official tags each, rotating, so the hashtag filter narrows to
    -- a different-but-non-empty set whichever tag you pick.
    insert into public.kudo_hashtags (kudo_id, hashtag_id)
    select v_kudo, v_tags[1 + ((v_i + g) % array_length(v_tags, 1))]
    from generate_series(0, v_i % 3) as g
    on conflict do nothing;

    -- Heart counts that descend with age, so the top 5 by hearts is unambiguous
    -- and the carousel's ordering is demonstrably not just "newest".
    v_hearts := greatest(0, 12 - v_i);

    for v_giver in
      select id from public.profiles
      where id <> v_sender          -- a sender may never heart their own Kudo
      order by email
      limit v_hearts
    loop
      insert into public.kudo_hearts (kudo_id, profile_id, weight)
      values (v_kudo, v_giver, 1)
      on conflict do nothing;
    end loop;
  end loop;

  raise notice 'kudos-live-board seed: % kudos inserted',
    (select count(*) from public.kudos);
end $$;
