-- D.1 tweede steekproef (8 december 2026): twee vertrekregels die de eigen site tegenspreekt, met het citaat van de
-- kampeerpagina. Velden in sources.beheer zodat een volgende scrape ze niet overschrijft (R61: afwijking wordt een
-- voorstel). Back-up in private.d1_steekproef_20261208; terugzetten: update vanuit die tabel op id, per id de rij met
-- de oudste bewaard_op. EENMALIG uitgevoerd op 8 december 2026 (22:15 UTC); niet opnieuw draaien.
begin;
create table if not exists private.d1_steekproef_20261208 as
  select id, slug, departure, checkout_until, checkin_from, times_note, departure_check, departure_checked_at,
         departure_checked_by, sources, now() as bewaard_op
  from public.places where slug in ('camping-bovenste-bos-epen', 'de-kan-hoeve-oudega');

update public.places p set
  checkout_until = v.vertrek,
  checkin_from = v.aankomst,
  times_note = v.citaat,
  departure = 'vast',
  departure_check = 'bevestigd',
  departure_checked_at = now(),
  departure_checked_by = 'beheer',  -- toegestaan: beheer of eigenaar
  sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(
       coalesce(p.sources->'beheer', '[]'::jsonb) || '["departure","checkout_until","checkin_from","times_note"]'::jsonb) x))
from (values
  ('camping-bovenste-bos-epen', '12:00', '13:00',
   'U bent welkom vanaf 13.00 uur en bij vertrek dient de plek voor 12.00 uur vrij te zijn.'),
  ('de-kan-hoeve-oudega', '11:30', '13:30',
   'Bij aankomst kunt u vanaf 13.30 tot 18.00 uur inchecken bij Minicamping De Kan Hoeve. Bij vertrek dient u de kampeerplaats om 11.30 uur weer schoon op te leveren.')
) as v(slug, vertrek, aankomst, citaat)
where p.slug = v.slug;
commit;

-- Aankomst: twee plekken toonden de tijd van de huuraccommodatie (Zwinhoeve 15:30, Posthoorn 15:00); de camper- en
-- kampeerpagina zeggen 13:00. Alleen checkin_from, ook in sources.beheer.
begin;
insert into private.d1_steekproef_20261208
  select id, slug, departure, checkout_until, checkin_from, times_note, departure_check, departure_checked_at,
         departure_checked_by, sources, now()
  from public.places where slug in ('de-zwinhoeve-retranchement', 'camping-de-posthoorn-rucphen')
    and id not in (select id from private.d1_steekproef_20261208);
update public.places p set
  checkin_from = '13:00',
  sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(
       coalesce(p.sources->'beheer', '[]'::jsonb) || '["checkin_from"]'::jsonb) x))
where p.slug in ('de-zwinhoeve-retranchement', 'camping-de-posthoorn-rucphen');
commit;
