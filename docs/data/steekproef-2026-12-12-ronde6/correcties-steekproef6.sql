-- D.1 zesde steekproef (12 december 2026, verslag docs/data/steekproef-2026-12-12-ronde6.md), backlog 67b. Zeven
-- plekken uit de steekproef: één zonder kampeer- of camperplaats op de eigen site (tijd van de vakantiewoningen), één
-- aankomsttijd die eigenlijk een eindtijd is, drie ontbrekende aankomsttijden die de site letterlijk noemt en twee
-- notities die niet bij de site passen. Velden in sources.beheer zodat een volgende scrape ze niet stil terugzet (een
-- afwijking wordt een voorstel). Back-up in private.d1_steekproef6_20261212; terugzetten: per id de rij uit die tabel.
-- EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien. Gevolg: Residence de Eese valt van gepubliceerd naar
-- concept (zonder vertrekregel voldoet hij niet aan de publicatie-eisen; de trigger places_before_write zet de
-- status); de andere zes blijven gepubliceerd. Bij geen van de zeven stond een vertrekcontrole.
begin;
create table private.d1_steekproef6_20261212 as
  select id, slug, status, departure, checkout_until, checkin_from, checkin_until, times_note, departure_check,
         sources, now() as bewaard_op
  from public.places
  where slug in ('residence-de-eese-de-bult', 'het-groene-hart-oude-wetering', 'de-stelle-bruinisse',
                 'welkom-slenaken', 'camperplaats-wemeldinge-wemeldinge', 'bek-n-schop-enschede',
                 'scoutingkampeerterrein-st-walrick-overasselt');

-- Voegt velden toe aan sources.beheer (slot), zonder dubbelen.
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$ declare n int; begin
  -- Residence de Eese: vakantiepark met woningen, cottages, hotelkamers en groepsaccommodaties. Ons websiteveld
  -- (/camping) geeft een 404; op de start, de praktische informatie, de FAQ, accommodaties, ontdek-het-park,
  -- plattegrond en algemene voorwaarden staat geen kampeer- of camperplaats. De 10:00 is de uitchecktijd van de
  -- woningen (FAQ: "Een late check out is mogelijk tot 12:00 uur ... indien u een huisje heeft gehuurd").
  -- Onbekend blijft leeg.
  update public.places p set departure = null, checkout_until = null, times_note = null,
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
  where p.slug = 'residence-de-eese-de-bult' and p.checkout_until = '10:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'de eese: % rijen', n; end if;

  -- Het Groene Hart: "Inchecken dag van aankomst tot 21:00" is een eindtijd; die staat al in checkin_until (slot van
  -- beheer). De site noemt geen begintijd, dus checkin_from leeg (de plekpagina toonde "21:00 tot 21:00").
  update public.places p set checkin_from = null,
    sources = pg_temp.slot(p.sources, array['checkin_from'])
  where p.slug = 'het-groene-hart-oude-wetering' and p.checkin_from = '21:00' and p.checkin_until = '21:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'groene hart: % rijen', n; end if;

  -- De Stelle: huisregels (hoog- en laagseizoen) "Aankomst vanaf 14.00, maar voor 17.00."
  update public.places p set checkin_from = '14:00',
    sources = pg_temp.slot(p.sources, array['checkin_from'])
  where p.slug = 'de-stelle-bruinisse' and p.checkin_from is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'de stelle: % rijen', n; end if;

  -- Camping Welkom: spelregels "U bent vanaf 13:00 uur van harte welkom, om in te checken."
  update public.places p set checkin_from = '13:00',
    sources = pg_temp.slot(p.sources, array['checkin_from'])
  where p.slug = 'welkom-slenaken' and p.checkin_from is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'welkom: % rijen', n; end if;

  -- Camperplaats Wemeldinge: startpagina "U bent welkom vanaf 12.00 uur en op de dag van vertrek de plaats graag voor
  -- 11.00 uur verlaten." (dezelfde zin staat al in de notitie).
  update public.places p set checkin_from = '12:00',
    sources = pg_temp.slot(p.sources, array['checkin_from'])
  where p.slug = 'camperplaats-wemeldinge-wemeldinge' and p.checkin_from is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'wemeldinge: % rijen', n; end if;

  -- Bek'n Schop: de notitie noemde "Aankomst na 15:00 uur"; de campingpagina zegt "Van 13:00 uur (dag van aankomst)
  -- tot de volgende dag 12:00" (onze tijden 13:00 en 12:00 kloppen daarmee). Notitie vervangen door die zin.
  update public.places p set times_note = 'Van 13:00 uur (dag van aankomst) tot de volgende dag 12:00',
    sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'bek-n-schop-enschede' and p.times_note = 'Aankomst na 15:00 uur, vertrek voor 12:00 uur';
  get diagnostics n = row_count; if n <> 1 then raise exception 'bekn schop: % rijen', n; end if;

  -- St. Walrick: de kampregels noemen twee tijden; de notitie had alleen de zomervakantie. Beide zinnen erin, de
  -- vertrekregel (12:00) blijft.
  update public.places p set times_note = 'Kom je een weekend kamperen en je komt aan op vrijdagavond, dan ben je '
      || 'vanaf 19.00 uur welkom. Op zondag heb je het terrein tot 15.00 uur tot je beschikking. Kom je gedurende de '
      || 'zomervakantie kamperen dan ben je op de dag van aankomst vanaf 13.00 uur welkom en op de dag van vertrek heb '
      || 'je het terrein tot 12.00 uur tot je beschikking.',
    sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'scoutingkampeerterrein-st-walrick-overasselt' and p.times_note like 'Kom je gedurende de zomervakantie%';
  get diagnostics n = row_count; if n <> 1 then raise exception 'st walrick: % rijen', n; end if;
end $$;
commit;
