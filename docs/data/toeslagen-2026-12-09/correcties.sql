-- Backlog taak 35 (9 december 2026): toeslagen na de herlees-portie nagekeken in de bron. Verslag:
-- docs/data/toeslagen-2026-12-09.md. Elk aangeraakt veld komt in sources.beheer, zodat een nieuwe lezing er niets
-- stil overheen zet (R61). Back-up: private.toeslagen_20261209. EENMALIG uitgevoerd op 9 december 2026; niet opnieuw
-- draaien. Terugzetten:
--   update public.places p set price_eur = b.price_eur, price_note = b.price_note, price_extras = b.price_extras,
--   tourist_tax_included = b.tourist_tax_included,
--   sources = case when b.sources ? 'beheer' then jsonb_set(p.sources, '{beheer}', b.sources -> 'beheer') else p.sources - 'beheer' end
--   from private.toeslagen_20261209 b where p.id = b.id;
-- (alleen de prijsvelden en de sloten; status rekent de trigger opnieuw)
begin;
create table if not exists private.toeslagen_20261209 as
  select id, slug, status, price_eur, price_note, price_extras, tourist_tax_included, sources, now() as bewaard_op
  from public.places where slug in ('keijser-den-burg', 'minicamping-bijsterveld-middelburg', 'de-horizon-kloosterburen',
    'camping-de-wijde-blik-garderen', 'boerderijcamping-de-kluijthoek-middelburg', 'slagershof-scharendijke',
    'camperplaats-hoeve-konstance-hulst', 'hof-van-moeder-aarde-neede', 'camperplaats-hunebed-highway-emmen');
alter table private.toeslagen_20261209 enable row level security;
revoke all on private.toeslagen_20261209 from anon, authenticated;

create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

-- Keijser: "Indien meer dan twee personen (incl. kinderen) in één tent of caravan verblijven, geldt een toeslag van € 6,-
-- per persoon per nacht"; "Kind(eren) jonger dan 12 jaar: € 4,50 per kind per nacht"; "Hond (maximaal twee honden):
-- € 2,- per hond per nacht". Parser 49 las "Kind 6" en liet de extra persoon weg.
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2.65}, {"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 6}, {"unit": "per persoon per nacht", "label": "Kind", "amount": 4.5}, {"unit": "per nacht", "label": "Hond", "amount": 2}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_extras'])
where p.slug = 'keijser-den-burg';

-- Bijsterveld: "€ 21,- per nacht voor SVR-leden" (2 personen, stroom, toeristenbelasting inbegrepen); "Geen SVR-lid
-- + € 3,- per nacht"; "Meer dan 2 personen inclusief toeristenbelasting € 3,75 p.p.p.n."; "Bezoek € 1,- per dag";
-- "Hond € 1,- per nacht". Prijs voor iedereen (B6-regel): € 24, ledenprijs in de notitie.
update public.places p set price_eur = 24,
  price_note = '€ 21,- per nacht voor SVR-leden; geen SVR-lid + € 3,- per nacht (2 personen, stroom en toeristenbelasting inbegrepen)',
  price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.68}, {"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 3.75}, {"unit": "per nacht", "label": "Bezoek", "amount": 1}, {"unit": "per nacht", "label": "Hond", "amount": 1}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'price_extras'])
where p.slug = 'minicamping-bijsterveld-middelburg';

-- De Horizon: "Hond € 1,00 per nacht"; "Toeristenbelasting € 2,00 per persoon per nacht" (parser 49 las Hond 10)
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2}, {"unit": "per nacht", "label": "Hond", "amount": 1}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_extras'])
where p.slug = 'de-horizon-kloosterburen';

-- De Wijde Blik: "per persoon (t/m 2 jaar is gratis) inclusief € 1,35 toeristenbelasting € 8,30"; "vouwwagens / campers
-- € 7,80"; "aansluiting electra 10 ampère en CAI € 5,50". De site rekent zelf voor: 2 personen met elektra € 29,90.
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Per persoon", "amount": 8.3}, {"unit": "per nacht", "label": "Stroom", "amount": 5.5}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_extras'])
where p.slug = 'camping-de-wijde-blik-garderen';

-- De Kluijthoek: "elektra € 4,50 per dag"; "toeristenbelasting/afvalheffing € 2,30 per persoon per dag"; "extra persoon /
-- logees €10 per persoon per dag"; "voor daggasten rekenen we € 2,00 per persoon per dag"; "hond € 3,00 per dag";
-- "extra auto € 2,50 per dag". De extra persoon was weg.
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2.3}, {"unit": "per nacht", "label": "Stroom", "amount": 4.5}, {"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 10}, {"unit": "per persoon", "label": "Bezoek", "amount": 2}, {"unit": "per nacht", "label": "Hond", "amount": 3}, {"unit": "per nacht", "label": "Extra auto", "amount": 2.5}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_extras'])
where p.slug = 'boerderijcamping-de-kluijthoek-middelburg';

-- Slagershof: "€31,00 euro voor 2 personen per nacht, incl. stroom, kampeermiddel, auto en toeristenbelasting"; SVR
-- "€29,00"; overige per nacht: "Extra persoon incl. toeristenbelasting €9,50", "Extra auto/aanhanger €2,00",
-- "Huisdier €4,50", "Toeristenbelasting p.p.p.n. €2,10"; faciliteiten: "Douches à € 0,50 per douchebeurt".
-- De oude prijs € 8 is de regel "Camper €8,00" uit de lijst met extra's naast de prijs voor 2 personen. "Bezoek 2"
-- staat nergens op de site; "Extra stroom €4,00" laat ik weg, want stroom zit in de prijs (anders telt het totaal dubbel).
update public.places p set price_eur = 31,
  price_note = '€31,00 voor 2 personen per nacht, incl. stroom, kampeermiddel, auto en toeristenbelasting; SVR-leden € 29,00',
  tourist_tax_included = true,
  price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2.1}, {"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 9.5}, {"unit": "per nacht", "label": "Hond", "amount": 4.5}, {"unit": "per keer", "label": "Douche", "amount": 0.5}, {"unit": "per nacht", "label": "Extra auto", "amount": 2}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'price_extras', 'tourist_tax_included'])
where p.slug = 'slagershof-scharendijke';

-- Hoeve Konstance: "€ 20 per camper per nacht. Inclusief stroom. Exclusief toeristenbelasting: € 1,25 per persoon per
-- nacht"; "Douche per douchebeurt € 0,50". Toeslagen kloppen al (de herlezing was hier een verbetering); de prijs stond op € 19.
update public.places p set price_eur = 20, price_note = '€ 20 per camper per nacht, inclusief stroom',
  sources = pg_temp.slot(p.sources, array['price_eur', 'price_note'])
where p.slug = 'camperplaats-hoeve-konstance-hulst';

-- Hof van Moeder Aarde: "Prijzen zijn per nacht"; "Kampeerplaats voor tent/caravan/camper € 10,00"; "Personen 13 jaar en
-- ouder € 6,00"; "Kinderen 2 t/m 12 jaar € 4,00"; "Hond (in overleg) € 3,00"; "Elektra (6 Ampere tot 4 kWu per nacht)
-- € 5,00"; "Douchemuntjes: € 1,00"; "Toeristenbelasting: € 1,50 per persoon". Kamperen alleen als kampeerlid.
update public.places p set price_eur = 10,
  price_note = 'Kampeerplaats voor tent/caravan/camper € 10,00 per nacht; alleen voor kampeerleden (2027: € 15 per volwassene per jaar)',
  tourist_tax_included = false,
  price_extras = '[{"unit": "per persoon per nacht", "label": "Per persoon", "amount": 6}, {"unit": "per persoon per nacht", "label": "Kind", "amount": 4}, {"unit": "per nacht", "label": "Hond", "amount": 3}, {"unit": "per nacht", "label": "Stroom", "amount": 5}, {"unit": "per keer", "label": "Douche", "amount": 1}, {"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.5}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'price_extras', 'tourist_tax_included'])
where p.slug = 'hof-van-moeder-aarde-neede';

-- Hunebed Highway (stil gewist op 19 november, parser 45): "€ 18,70 per overnachting inclusief toeristenbelasting";
-- "€ 0,70 per KWh stroom". De oude toeslagen (Kind 4,85, Per persoon 6,30) staan niet op de site.
update public.places p set price_extras = '[{"unit": "per kWh", "label": "Stroom", "amount": 0.7}]'::jsonb,
  sources = pg_temp.slot(p.sources, array['price_extras'])
where p.slug = 'camperplaats-hunebed-highway-emmen';

select slug, status, price_eur, jsonb_array_length(price_extras) as toeslagen, sources->'beheer' as beheer
  from public.places where id in (select id from private.toeslagen_20261209) order by slug;
commit;
