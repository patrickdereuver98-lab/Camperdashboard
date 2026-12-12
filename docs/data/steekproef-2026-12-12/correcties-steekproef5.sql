-- D.1 vijfde steekproef (12 december 2026, verslag docs/data/steekproef-2026-12-12.md), backlog 67. Zes plekken: twee
-- uit de steekproef zonder kampeer- of camperplaats op de eigen site (tijd van huurverblijven), één ontbrekende
-- aankomsttijd die de site letterlijk noemt, en de drie plekken die backlog 79 voor steekproef 5 aanwees (Hunzedal,
-- Roompot Kamperland, De Sikkenberg; buiten de telling). Velden in sources.beheer zodat een volgende scrape ze niet
-- stil terugzet (een afwijking wordt een voorstel). Back-up in private.d1_steekproef_20261212; terugzetten: per id de
-- rij uit die tabel. EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien. Gevolg: Schuttenbelt en De Ruif
-- vallen van gepubliceerd naar concept (zonder vertrekregel voldoen ze niet aan de publicatie-eisen; de trigger
-- places_before_write zet de status); de andere vier blijven gepubliceerd.
begin;
create table private.d1_steekproef_20261212 as
  select id, slug, status, departure, checkout_until, checkin_from, times_note, departure_check, sources,
         now() as bewaard_op
  from public.places
  where slug in ('vakantiecentrum-t-schuttenbelt-enter', 'zorgcamping-de-ruif-stoutenburg',
                 'camperplaats-achter-t-veer-geldermalsen', 'vakantiepark-hunzedal-borger', 'roompot-kamperland',
                 'vakantiepark-de-sikkenberg-onstwedde');

-- Voegt velden toe aan sources.beheer (slot), zonder dubbelen.
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$ declare n int; begin
  -- Schuttenbelt: lodges, luxe tenten, vakantiehuizen en groepsaccommodaties; de 10:00 staat bij die verblijven
  -- (algemene-informatie: "Lodges en luxe tenten: ... Vertrek voor 10:00 uur."). Geen kampeer- of camperplaats op de
  -- eigen site gevonden. Onbekend blijft leeg.
  update public.places p set departure = null, checkout_until = null, times_note = null,
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
  where p.slug = 'vakantiecentrum-t-schuttenbelt-enter' and p.checkout_until = '10:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'schuttenbelt: % rijen', n; end if;

  -- De Ruif: startpagina "Wij bieden uitsluitend onze safaritenten aan / No pitches for tents or campers."; de tijden
  -- (vóór 11:00, vanaf 15:00) staan in de huisregels van de safaritenten. Onbekend blijft leeg.
  update public.places p set departure = null, checkout_until = null, checkin_from = null, times_note = null,
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
  where p.slug = 'zorgcamping-de-ruif-stoutenburg' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'de ruif: % rijen', n; end if;

  -- Achter 't Veer: camperplaatsreglement "In principe geldt: Aankomst na 12:00 uur en vertrek voor 12:00 uur."
  update public.places p set checkin_from = '12:00', sources = pg_temp.slot(p.sources, array['checkin_from'])
  where p.slug = 'camperplaats-achter-t-veer-geldermalsen' and p.checkin_from is null and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'achter t veer: % rijen', n; end if;

  -- Hunzedal en Roompot Kamperland: de camping staat op landalcamping.nl (praktische-info, blok "Camping"):
  -- "Inchecken vanaf 13:00 uur", "Uitchecken tot 11:00 uur"; 16:00 en 10:00 staan bij "Safaritent / stacaravan".
  -- De oude notitie had een zin over Parkhotel Bad Arcen, die niet bij deze parken hoort.
  update public.places p set departure = 'vast', checkout_until = '11:00', checkin_from = '13:00',
    times_note = 'Camping: Uitchecken tot 11:00 uur · Camping: Inchecken vanaf 13:00 uur',
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
  where p.slug in ('vakantiepark-hunzedal-borger', 'roompot-kamperland') and p.checkout_until = '10:00';
  get diagnostics n = row_count; if n <> 2 then raise exception 'hunzedal/roompot: % rijen', n; end if;

  -- De Sikkenberg: tijden kloppen (12:00 en 14:00, slot van beheer), de notitie ging over de verhuuraccommodaties.
  -- Algemene voorwaarden, kampeerplaatsen: "Inchecken is mogelijk vanaf 14.00 uur en uitchecken graag voor 12.00 uur."
  update public.places p set times_note = 'Inchecken is mogelijk vanaf 14.00 uur en uitchecken graag voor 12.00 uur.',
    sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'vakantiepark-de-sikkenberg-onstwedde' and p.checkout_until = '12:00' and p.times_note like 'Inchecken is mogelijk vanaf 16.00%';
  get diagnostics n = row_count; if n <> 1 then raise exception 'sikkenberg: % rijen', n; end if;
end $$;

select slug, status, departure, checkout_until, checkin_from, times_note, departure_check from public.places
where slug in (select slug from private.d1_steekproef_20261212) order by slug;
commit;
