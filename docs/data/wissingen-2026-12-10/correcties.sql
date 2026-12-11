-- Backlog taak 56 (11 december 2026, T5): de stil gewiste tijdnotitie van Haagweg Leiden terug, met slot (R61), zodat
-- een volgende lezing er niets stil overheen zet. Verslag: docs/data/wissingen-2026-12-10.md. De drie gewiste
-- toeslagen blijven weg: hun bedragen staan niet meer op de site (zie verslag).
-- Back-up: private.wissingen_20261211. EENMALIG uitgevoerd op 11 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set times_note = b.times_note,
--   sources = case when b.sources ? 'beheer' then jsonb_set(p.sources, '{beheer}', b.sources -> 'beheer') else p.sources - 'beheer' end
--   from private.wissingen_20261211 b where p.id = b.id;
begin;
create table if not exists private.wissingen_20261211 as
  select id, slug, status, times_note, access_24h, sources, now() as bewaard_op
  from public.places where slug = 'stadsparkeerrerein-haagweg-leiden-leiden';
alter table private.wissingen_20261211 enable row level security;
revoke all on private.wissingen_20261211 from anon, authenticated;

-- Bron (private.page_texts, stealth-lezing 10 december 08:17 UTC, algemene voorwaarden in de pdf van parkingleiden.com):
-- "4.2 De Parkeeraccommodaties van STADSPARKEERPLAN zijn 24 uur per dag opengesteld."
-- Parser 49 nam de zin niet meer over; de zin staat er nog. Oude waarde letterlijk uit private.field_log (id 2889).
update public.places p
   set times_note = '4.2 De Parkeeraccommodaties van STADSPARKEERPLAN zijn 24 uur per dag opengesteld'
 where p.slug = 'stadsparkeerrerein-haagweg-leiden-leiden' and p.times_note is null
   and exists (select 1 from private.page_texts t where t.place_id = p.id
                and t.text like '%4.2 De Parkeeraccommodaties van STADSPARKEERPLAN zijn 24 uur per dag opengesteld%');
update public.places p
   set sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
         select jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb)) x union select 'times_note') y))
 where p.slug = 'stadsparkeerrerein-haagweg-leiden-leiden' and p.times_note is not null;
commit;
