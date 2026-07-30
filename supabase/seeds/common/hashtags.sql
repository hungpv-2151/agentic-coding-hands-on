-- Official hashtag catalog for the SAA 2025 Kudos campaign.
--
-- Loaded on every `supabase db reset` via config.toml `db.seed.sql_paths`.
-- These are the tags the "+ Hashtag" dropdown offers first; Sunners may still
-- create their own, which land here with is_official = false.

insert into public.hashtags (label, is_official)
values
  ('TeamWork',       true),
  ('Ownership',      true),
  ('Innovation',     true),
  ('Sharing',        true),
  ('Support',        true),
  ('Dedication',     true),
  ('Creativity',     true),
  ('Leadership',     true),
  ('Reliability',    true),
  ('RootFurther',    true)
on conflict (slug) do nothing;
