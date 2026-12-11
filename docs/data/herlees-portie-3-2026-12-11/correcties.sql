-- Taak T6 (backlog 55, 11 december 2026): zes leesfouten van herlees-portie 3 die parser 50 direct live zette (geen
-- wissen, dus buiten de herlees-rem). Elk veld krijgt een slot in sources.beheer (R61), zodat een volgende lezing er
-- niets overheen zet; zegt de site later iets anders, dan wordt dat een voorstel in de Triage Inbox.
-- Bron per plek: de bewaarde tekst van de lezing van 11 december (private.page_texts); elke update controleert dat het
-- citaat daar nog staat en dat de foute waarde er nog staat. Verslag: docs/data/herlees-portie-3-2026-12-11.md.
-- Back-up: private.herlees3_correcties_20261211. EENMALIG uitgevoerd op 11 december 2026; niet opnieuw draaien.
-- Terugzetten:
--   update public.places p set season = b.season, open_all_year = b.open_all_year, checkout_until = b.checkout_until,
--     times_note = b.times_note, sources = b.sources from private.herlees3_correcties_20261211 b where p.id = b.id;
-- Let op: dat zet voor de hele plek alle vier de velden en sources terug, ook wat er na 11 december veranderde.
begin;
create table if not exists private.herlees3_correcties_20261211 as
  select id, slug, status, season, open_all_year, checkout_until, times_note, sources, now() as bewaard_op
    from public.places
   where slug in ('de-oase-renesse', 'siblu-camping-lauwersoog-lauwersoog', 'camperpark-amsterdam-driemond',
                  'de-maiskolf-dalfsen', 'midicamping-van-der-burgh-nieuw-helvoet', 'camping-bij-ons-groesbeek');
alter table private.herlees3_correcties_20261211 enable row level security;
revoke all on private.herlees3_correcties_20261211 from anon, authenticated;

create temporary table fix (slug text, veld text, fout jsonb, goed jsonb, citaat text) on commit drop;
insert into fix values
  -- "In het hoogseizoen (juli t/m eind augustus)" gelezen als seizoen "29 augustus – 3 juli"; terug naar de waarde van
  -- vóór de lezing (parser 43). De nieuwe tekst noemt geen openingsperiode.
  ('de-oase-renesse', 'season', '"29 augustus – 3 juli"', '"27 maart – 2 november"', 'juli t/m eind augustus'),
  ('siblu-camping-lauwersoog-lauwersoog', 'season', '"30 augustus – 3 juli"', '"27 maart – 2 november"', 'juli t/m eind augustus'),
  -- De winterperiode zonder receptie werd het seizoen: de plekpagina zei "dicht van april tot oktober"
  ('camperpark-amsterdam-driemond', 'season', '"1 november – 22 maart"', 'null', 'Ook in de herfst en winter ben je welkom met je camper bij Camperpark Amsterdam'),
  ('camperpark-amsterdam-driemond', 'open_all_year', 'false', 'true', 'Ook in de herfst en winter ben je welkom met je camper bij Camperpark Amsterdam'),
  -- "Camping open: 01 - April t/m 02 Oktober": de dag viel weg
  ('de-maiskolf-dalfsen', 'season', '"april – 2 oktober"', '"1 april – 2 oktober"', 'Camping open: 01 - April t/m 02 Oktober'),
  -- "Onze sanitairgebouwen zijn verwarmd en het hele jaar geopend" gaat over het sanitair, niet over de camping
  ('midicamping-van-der-burgh-nieuw-helvoet', 'open_all_year', 'true', 'false', 'sanitairgebouwen zijn verwarmd en het hele jaar geopend'),
  -- "Je kunt dan uitchecken om 14u ipv 11u" is laat vertrekken tegen betaling; de gewone tijd is 11:00. Seizoen: "LS =
  -- laagseizoen 16 april t/m 8 juli & 23 augustus t/m 27 september 2027", HS 9 juli t/m 23 augustus: open 16 april t/m
  -- 27 september (de lezer nam alleen het eerste stuk)
  ('camping-bij-ons-groesbeek', 'checkout_until', '"14:00"', '"11:00"', 'Aankomst vanaf 15.00 uur en vertrek voor 11.00 uur'),
  -- (notitie zonder controle op de oude waarde: die was de zin over laat vertrekken, zie de back-up)
  ('camping-bij-ons-groesbeek', 'times_note', null, '"Aankomst vanaf 15.00 uur en vertrek voor 11.00 uur"', 'Aankomst vanaf 15.00 uur en vertrek voor 11.00 uur'),
  ('camping-bij-ons-groesbeek', 'season', '"16 april – 8 juli"', '"16 april – 27 september"', '23 augustus t/m 27 september 2027');

-- Alleen als het citaat in de bewaarde tekst staat en (behalve bij de notitie) de foute waarde er nog staat
create temporary table doen on commit drop as
  select p.id, f.veld, f.goed
    from fix f join public.places p on p.slug = f.slug
   where exists (select 1 from private.page_texts t where t.place_id = p.id and position(f.citaat in t.text) > 0)
     and (f.fout is null or to_jsonb(p) -> f.veld = f.fout);

update public.places p set season = d.goed #>> '{}'
  from doen d where d.id = p.id and d.veld = 'season';
update public.places p set open_all_year = (d.goed #>> '{}')::boolean
  from doen d where d.id = p.id and d.veld = 'open_all_year';
update public.places p set checkout_until = d.goed #>> '{}'
  from doen d where d.id = p.id and d.veld = 'checkout_until';
update public.places p set times_note = d.goed #>> '{}'
  from doen d where d.id = p.id and d.veld = 'times_note';
update public.places p
   set sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
         select jsonb_array_elements_text(coalesce(p.sources -> 'beheer', '[]'::jsonb)) x
         union select d.veld from doen d where d.id = p.id) y))
 where p.id in (select id from doen);
select p.slug, d.veld, d.goed from doen d join public.places p on p.id = d.id order by 1, 2;
commit;
