-- Department catalog for the "Phòng ban" filter on the Kudos Live Board.
--
-- `profiles.department` has been nullable free text since the roster migration.
-- That was fine while nothing read it, but the Live Board's filter needs a
-- COMPLETE and STABLY ORDERED list — and free text gives neither. A department
-- with nobody assigned to it would vanish from a `select distinct` dropdown, and
-- a single typo would become its own filter entry.
--
-- So the catalog is reference data with an FK, and the dropdown reads the
-- catalog rather than the roster.
--
-- WHY THE VALUES ARE INSERTED HERE AND NOT IN A SEED FILE:
-- `supabase db reset` applies migrations FIRST, then seeds. An FK validated at
-- migration time therefore cannot depend on rows a seed file has not inserted
-- yet. These are reference data, not sample data, so they belong in the
-- migration regardless.

create table public.departments (
  -- The code IS the natural key and it is what `profiles.department` already
  -- stores, so keying on it avoids rewriting every roster row into a uuid.
  code       text     primary key,
  name       text     not null,
  -- Display order for the dropdown, taken from the design's own ordering
  -- (MoMorph frame WXK5AYB_rG) rather than alphabetical — the design groups
  -- related units together and that grouping is meaningful to Sunners.
  sort_order smallint not null,
  constraint departments_code_not_blank check (btrim(code) <> ''),
  unique (sort_order)
);

comment on table public.departments is
  'Org-unit catalog. Source for the Kudos Live Board "Phòng ban" filter and the FK target for profiles.department. Ordered by sort_order, per MoMorph frame WXK5AYB_rG.';

-- The design's list, in the design's order.
insert into public.departments (code, name, sort_order)
values
  ('CTO',                    'CTO',                    1),
  ('SPD',                    'SPD',                    2),
  ('FCOV',                   'FCOV',                   3),
  ('CEVC1',                  'CEVC1',                  4),
  ('CEVC2',                  'CEVC2',                  5),
  ('STVC - R&D',             'STVC - R&D',             6),
  ('CEVC2 - CySS',           'CEVC2 - CySS',           7),
  ('FCOV - LRM',             'FCOV - LRM',             8),
  ('CEVC2 - System',         'CEVC2 - System',         9),
  ('OPDC - HRF',             'OPDC - HRF',            10),
  ('CEVC1 - DSV - UI/UX 1',  'CEVC1 - DSV - UI/UX 1', 11),
  ('CEVC1 - DSV',            'CEVC1 - DSV',           12),
  ('CEVEC',                  'CEVEC',                 13),
  ('OPDC - HRD - C&C',       'OPDC - HRD - C&C',      14),
  ('STVC',                   'STVC',                  15),
  ('FCOV - F&A',             'FCOV - F&A',            16),
  ('CEVC1 - DSV - UI/UX 2',  'CEVC1 - DSV - UI/UX 2', 17),
  ('CEVC1 - AIE',            'CEVC1 - AIE',           18),
  ('OPDC - HRF - C&B',       'OPDC - HRF - C&B',      19),
  ('FCOV - GA',              'FCOV - GA',             20),
  ('FCOV - ISO',             'FCOV - ISO',            21),
  ('STVC - EE',              'STVC - EE',             22),
  ('GEU - HUST',             'GEU - HUST',            23),
  ('CEVEC - SAPD',           'CEVEC - SAPD',          24),
  ('OPDC - HRF - OD',        'OPDC - HRF - OD',       25),
  ('CEVEC - GSD',            'CEVEC - GSD',           26),
  ('GEU - TM',               'GEU - TM',              27),
  ('STVC - R&D - DTR',       'STVC - R&D - DTR',      28),
  ('STVC - R&D - DPS',       'STVC - R&D - DPS',      29),
  ('CEVC3',                  'CEVC3',                 30),
  ('STVC - R&D - AIR',       'STVC - R&D - AIR',      31),
  ('CEVC4',                  'CEVC4',                 32),
  ('PAO',                    'PAO',                   33),
  ('GEU',                    'GEU',                   34),
  ('GEU - DUT',              'GEU - DUT',             35),
  ('OPDC - HRD - L&D',       'OPDC - HRD - L&D',      36),
  ('OPDC - HRD - TI',        'OPDC - HRD - TI',       37),
  ('OPDC - HRF - TA',        'OPDC - HRF - TA',       38),
  ('GEU - UET',              'GEU - UET',             39),
  ('STVC - R&D - SDX',       'STVC - R&D - SDX',      40),
  ('OPDC - HRD - HRBP',      'OPDC - HRD - HRBP',     41),
  ('PAO - PEC',              'PAO - PEC',             42),
  ('IAV',                    'IAV',                   43),
  ('STVC - Infra',           'STVC - Infra',          44),
  ('CPV - CGP',              'CPV - CGP',             45),
  ('GEU - UIT',              'GEU - UIT',             46),
  ('OPDC - HRD',             'OPDC - HRD',            47),
  ('BDV',                    'BDV',                   48),
  ('CPV',                    'CPV',                   49),
  ('PAO - PAO',              'PAO - PAO',             50)
on conflict (code) do nothing;

-- DELIBERATE DATA LOSS, and the alternative is worse.
--
-- Any department value already in the roster that is not a catalog code cannot
-- satisfy the FK below. The dev seed carries values like
-- 'Sun* Vietnam · Development' which predate this catalog and match nothing.
--
-- Nulling them is correct: a NULL department is an honest "we do not know",
-- whereas inventing a catalog code to preserve the row would fabricate org data.
-- The dev seed is rewritten in the same commit to use real codes, so a fresh
-- reset loses nothing.
--
-- Do NOT "fix" this by widening the FK or by auto-inserting the orphans into the
-- catalog — that would let a typo become an org unit, which is exactly the
-- failure the catalog exists to prevent.
update public.profiles
set department = null
where department is not null
  and department not in (select code from public.departments);

alter table public.profiles
  add constraint profiles_department_fkey
  foreign key (department) references public.departments (code)
  on update cascade
  on delete set null;

-- Grants + RLS ---------------------------------------------------------------
-- The catalog is public reference data: it carries no personal information, and
-- the Live Board is readable by signed-out visitors (see the public-reads
-- migration). Both roles get select; nobody gets write.
grant select on public.departments to authenticated, anon;

alter table public.departments enable row level security;

create policy "departments are readable by everyone"
  on public.departments for select
  to authenticated, anon
  using (true);
