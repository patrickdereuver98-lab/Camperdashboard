-- D.1 derde steekproef (9 december 2026, verslag docs/data/steekproef-2026-12-09.md). Drie plekken waar de eigen site
-- onze waarde niet steunt; elke keer de tijd van een huurverblijf of van gewone staanplaatsen in plaats van de
-- camper- of kampeerplaats. Velden in sources.beheer zodat een volgende scrape ze niet stil terugzet (R61: een
-- afwijking wordt een voorstel). Back-up in private.d1_steekproef_20261209; terugzetten: update vanuit die tabel op
-- id. EENMALIG uitgevoerd op 9 december 2026; niet opnieuw draaien.
-- (correcties.sql in deze map hoort bij de droge proef van parser 49, niet bij deze steekproef.)
begin;
create table if not exists private.d1_steekproef_20261209 as
  select id, slug, departure, checkout_until, checkin_from, times_note, departure_check, sources, now() as bewaard_op
  from public.places
  where slug in ('camping-bruinsbergen-escharen', 'molecaten-park-kuierpad-wezuperbrug', 'camping-halfweg-wisch');

-- Bruinsbergen: "Vertrek uiterlijk om 10:30 uur" staat alleen op de pagina Stacaravans / chalets. De pagina
-- Toeristisch veld (caravan, tent, camper) noemt geen tijd. Onbekend blijft leeg.
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(
       coalesce(p.sources->'beheer', '[]'::jsonb) || '["departure","checkout_until","times_note"]'::jsonb) x))
where p.slug = 'camping-bruinsbergen-escharen';

-- Molecaten Park Kuierpad: "vanaf 16:00 uur … in je huuraccommodatie en vanaf 13:00 uur op je kampeerplaats".
update public.places p set checkin_from = '13:00',
  sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(
       coalesce(p.sources->'beheer', '[]'::jsonb) || '["checkin_from"]'::jsonb) x))
where p.slug = 'molecaten-park-kuierpad-wezuperbrug';

-- Camping Halfweg: camperpagina "Voor onze camperplekken gelden geen aankomst en vertrektijden."; de zin "Aankomst na
-- 13.00uur en vertrek voor 12.00uur" staat op de tarievenpagina bij de staanplaatsen. Aankomst leeg, bronzin alleen
-- de camperzin.
update public.places p set checkin_from = null,
  times_note = 'Voor onze camperplekken gelden geen aankomst en vertrektijden',
  sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(
       coalesce(p.sources->'beheer', '[]'::jsonb) || '["checkin_from","times_note"]'::jsonb) x))
where p.slug = 'camping-halfweg-wisch';
commit;
