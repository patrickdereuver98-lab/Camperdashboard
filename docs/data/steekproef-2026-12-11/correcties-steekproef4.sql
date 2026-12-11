-- D.1 vierde steekproef (11 december 2026, verslag docs/data/steekproef-2026-12-11.md). Zeven plekken waar de eigen
-- site onze waarde tegenspreekt, niet steunt, of een ontbrekende aankomsttijd letterlijk noemt. Velden in
-- sources.beheer zodat een volgende scrape ze niet stil terugzet (een afwijking wordt een voorstel). Back-up in
-- private.d1_steekproef_20261211; terugzetten: per id de rij uit die tabel. EENMALIG uitgevoerd op 11 december 2026;
-- niet opnieuw draaien. Gevolg: de-tovertuin-woensdrecht valt van gepubliceerd naar concept (zonder vertrekregel
-- voldoet hij niet meer aan de publicatie-eisen); de andere zes blijven gepubliceerd.
begin;
create table if not exists private.d1_steekproef_20261211 as
  select id, slug, status, departure, checkout_until, checkin_from, times_note, departure_check, sources,
         now() as bewaard_op
  from public.places
  where slug in ('landal-rabbit-hill-uddel', 'duynparc-soest-soest', 'camperplaats-darperes-havelte',
                 'glamping-woudhaven-uitgeest', 'de-tovertuin-woensdrecht', 'straat-hof-boerderijcamping-leimuiden',
                 'victoria-middelburg');

-- Voegt velden toe aan sources.beheer (slot), zonder dubbelen.
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(
       coalesce(s->'beheer', '[]'::jsonb) || to_jsonb(velden)) x))
$$;

-- Landal Rabbit Hill: landalcamping.nl/campings/rabbit-hill/praktische-info, blok "Camping": "Uitchecken tot 12:00
-- uur" en "Inchecken vanaf 13:00 uur". 10:30 en 16:00 staan bij "Safaritent / stacaravan".
update public.places p set departure = 'vast', checkout_until = '12:00', checkin_from = '13:00',
  times_note = 'Camping: Uitchecken tot 12:00 uur · Camping: Inchecken vanaf 13:00 uur',
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
where p.slug = 'landal-rabbit-hill-uddel';

-- Duynparc Soest: campingpagina (camperplaatsen, comfortplaatsen, tentenveld) "Inchecken kan vanaf 13:00 uur.
-- Uitchecken tot 11:00 uur." De FAQ "komen en gaan wanneer u wilt" gaat niet over een vertrektijd.
update public.places p set departure = 'vast', checkout_until = '11:00', checkin_from = '13:00',
  times_note = 'Inchecken kan vanaf 13:00 uur. Uitchecken tot 11:00 uur.',
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
where p.slug = 'duynparc-soest-soest';

-- Darperes: camperpagina "aankomst 14.00 uur*", "vertrek 11.00 uur*". Onze 09:00 was het belmoment ("Op de dag van
-- aankomst kunt u bellen vanaf 9.00 uur").
update public.places p set checkin_from = '14:00',
  times_note = 'aankomst 14.00 uur* · vertrek 11.00 uur* · *Als er genoeg plek is, is vroeger aankomen en later vertrekken geen probleem.',
  sources = pg_temp.slot(p.sources, array['checkin_from', 'times_note'])
where p.slug = 'camperplaats-darperes-havelte';

-- Woudhaven: de enige 9.00 op de site is "Liggeld is verschuldigd tussen 18.00 uur en 9.00 uur" (passantenhaven,
-- boten). Voor de 5 camperplaatsen noemt de site alleen "€10 per nacht". Onbekend blijft leeg.
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'glamping-woudhaven-uitgeest';

-- De Tovertuin: familieresort met huuraccommodaties; de bronzin gaat over de digitale sleutel van een
-- accommodatie. Geen kampeer- of camperplaats op de eigen site gevonden. Onbekend blijft leeg.
-- Status wordt niet hier gezet: de trigger places_before_write zet hem via place_meets_must_haves op concept.
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'de-tovertuin-woensdrecht';

-- Straat-Hof: FAQ op /contact/ "Voor kamperen na 14.00 uur." (vertrek 11.00 stond er al).
update public.places p set checkin_from = '14:00',
  sources = pg_temp.slot(p.sources, array['checkin_from'])
where p.slug = 'straat-hof-boerderijcamping-leimuiden';

-- Victoria: onze bronzin noemt al "Inchecken kan vanaf 14:00 uur", het aankomstveld was leeg.
update public.places p set checkin_from = '14:00',
  sources = pg_temp.slot(p.sources, array['checkin_from'])
where p.slug = 'victoria-middelburg';
commit;
