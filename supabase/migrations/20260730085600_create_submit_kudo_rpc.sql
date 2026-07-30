-- Confirm every supplied object path was uploaded by the caller.
--
-- Images travel browser → Storage directly (the Server Action body cap is 1MB,
-- far below five 5MB photos), so the paths reaching the action are
-- client-supplied. Without this check a caller could POST another user's object
-- paths and attach someone else's photographs to their own Kudo.
--
-- It lives in `public` because PostgREST exposes only the `public` and
-- `graphql_public` schemas — `storage` is not reachable from the client library,
-- and exposing it would widen the API surface considerably. `security invoker`
-- keeps the storage RLS policy in force, so this can only ever see the caller's
-- own objects.
create or replace function public.verify_kudo_image_paths(p_paths text[])
returns boolean
language sql
security invoker
stable
set search_path = ''
as $$
  select coalesce(
    (
      select count(*) = cardinality(p_paths)
      from storage.objects o
      where o.bucket_id = 'kudo-images'
        and o.name = any (p_paths)
        and o.owner = (select auth.uid())
    ),
    true
  );
$$;

revoke all     on function public.verify_kudo_image_paths(text[]) from public, anon;
grant  execute on function public.verify_kudo_image_paths(text[]) to authenticated;

-- Transactional submit for a Kudo and all of its children.
--
-- A Kudo is five inserts across four tables. Issuing them as separate PostgREST
-- calls would let a network failure between calls leave a Kudo with no hashtags
-- — a row that violates the "at least 1 hashtag" rule the UI enforces but the
-- schema cannot express as a CHECK. One function, one transaction, all or none.
--
-- `security invoker` (the default) is deliberate: the function runs with the
-- caller's rights, so every RLS policy written in the previous migrations still
-- applies. A definer function here would quietly bypass the sender_id check that
-- makes forgery impossible.

create or replace function public.submit_kudo(
  p_recipient_id   uuid,
  p_title          text,
  p_body_html      text,
  p_body_text      text,
  p_hashtag_labels text[],
  p_image_paths    text[],
  p_mention_ids    uuid[],
  p_is_anonymous   boolean,
  p_anonymous_name text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_kudo_id    uuid;
  v_sender_id  uuid := (select public.current_profile_id());
  v_label      text;
  v_hashtag_id uuid;
  v_path       text;
  v_index      int := 0;
begin
  -- Null means either no session, or a session whose email never earned a
  -- roster row (a non-Sun address that slipped past the callback). Both must be
  -- refused here rather than trusted to have been caught upstream.
  if v_sender_id is null then
    raise exception 'A Kudo requires a signed-in Sunner with a roster profile'
      using errcode = 'insufficient_privilege';
  end if;

  -- Insert the parent on its own statement. The children below re-read this row
  -- through their RLS policies, and a row created by a data-modifying CTE is not
  -- visible to a policy subquery in the same statement — the child insert would
  -- be rejected before any cap trigger was reached.
  insert into public.kudos (
    sender_id, recipient_id, title, body_html, body_text,
    is_anonymous, anonymous_name
  )
  values (
    v_sender_id,
    p_recipient_id,
    btrim(p_title),
    p_body_html,
    p_body_text,
    coalesce(p_is_anonymous, false),
    -- An anonymous_name on a signed Kudo is meaningless and the schema rejects
    -- it; drop it here rather than failing the whole submit over a stale field.
    case when coalesce(p_is_anonymous, false)
         then nullif(btrim(coalesce(p_anonymous_name, '')), '')
         else null end
  )
  returning id into v_kudo_id;

  -- Hashtags: upsert the catalog, then link. `slug` is generated as
  -- lower(btrim(label)), so this is where "TeamWork" and "teamwork" converge.
  foreach v_label in array coalesce(p_hashtag_labels, array[]::text[])
  loop
    if btrim(v_label) = '' then
      continue;
    end if;

    select id into v_hashtag_id
    from public.hashtags
    where slug = lower(btrim(v_label));

    if v_hashtag_id is null then
      insert into public.hashtags (label, is_official, created_by)
      values (btrim(v_label), false, v_sender_id)
      on conflict (slug) do nothing
      returning id into v_hashtag_id;

      -- Lost the race to a concurrent sender inventing the same tag.
      if v_hashtag_id is null then
        select id into v_hashtag_id
        from public.hashtags
        where slug = lower(btrim(v_label));
      end if;
    end if;

    insert into public.kudo_hashtags (kudo_id, hashtag_id)
    values (v_kudo_id, v_hashtag_id)
    on conflict do nothing;
  end loop;

  -- Images, in the order the sender arranged them.
  foreach v_path in array coalesce(p_image_paths, array[]::text[])
  loop
    insert into public.kudo_images (kudo_id, storage_path, position)
    values (v_kudo_id, v_path, v_index);
    v_index := v_index + 1;
  end loop;

  -- Mentions, for the notification work a later plan will pick up.
  if p_mention_ids is not null then
    insert into public.kudo_mentions (kudo_id, profile_id)
    select v_kudo_id, m
    from unnest(p_mention_ids) as m
    where exists (select 1 from public.profiles p where p.id = m)
    on conflict do nothing;
  end if;

  return v_kudo_id;
end;
$$;

revoke all on function public.submit_kudo(
  uuid, text, text, text, text[], text[], uuid[], boolean, text
) from public, anon;

grant execute on function public.submit_kudo(
  uuid, text, text, text, text[], text[], uuid[], boolean, text
) to authenticated;
