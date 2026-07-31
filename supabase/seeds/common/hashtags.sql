-- Official hashtag catalog for the SAA 2025 Kudos campaign.
--
-- Loaded on every `supabase db reset` via config.toml `db.seed.sql_paths`.
-- These are the tags the compose modal's "+ Hashtag" picker offers and the Live
-- Board's "Hashtag" filter lists. Sunners may still invent their own, which land
-- in this table with is_official = false.
--
-- THE LIST COMES FROM THE DESIGN, NOT FROM US.
-- The 13 below are transcribed from MoMorph frame JWpsISMAaM (Dropdown Hashtag
-- filter), which enumerates them explicitly. An earlier version of this file
-- carried ten invented English placeholders (TeamWork, Ownership, Innovation, …)
-- from before the filter design was available; they are demoted rather than
-- deleted at the bottom of this file.

insert into public.hashtags (label, is_official)
values
  ('Toàn diện',           true),
  ('Giỏi chuyên môn',     true),
  ('Hiệu suất cao',       true),
  ('Truyền cảm hứng',     true),
  ('Cống hiến',           true),
  ('Aim High',            true),
  ('Be Agile',            true),
  ('Wasshoi',             true),
  ('Hướng mục tiêu',      true),
  ('Hướng khách hàng',    true),
  ('Chuẩn quy trình',     true),
  ('Giải pháp sáng tạo',  true),
  ('Quản lý xuất sắc',    true)
on conflict (slug) do update set is_official = true;

-- The retired placeholders: DEMOTED, never deleted.
--
-- Two reasons deletion is wrong here. `kudo_hashtags.hashtag_id` is
-- `on delete restrict`, so a tag already attached to a Kudo cannot be removed
-- without destroying that Kudo's tags — and a developer's local database may well
-- have such rows. Demoting drops them out of the official dropdown while leaving
-- any existing Kudo intact and still correctly tagged.
update public.hashtags
set is_official = false
where slug in (
  'teamwork', 'ownership', 'innovation', 'sharing', 'support',
  'dedication', 'creativity', 'leadership', 'reliability', 'rootfurther'
);
