-- Taak T4 (backlog 87, 13 december 2026, verslag docs/data/twee-tijden-2026-12-13.md): de zeven plekken die bij 73 en
-- 79 "niet te beslissen" bleven, inclusief Otterberg. Websites live gelezen op 13 december 2026 (±10:10 UTC); het
-- citaat per plek staat hieronder en in het verslag. Elke update controleert eerst dat de oude waarde er nog staat
-- (anders stopt het script) en zet elk aangeraakt veld op slot in sources.beheer (R61). De vertrekcontrole van
-- Klepperstee en 't Zwammetje (bevestigd door beheer, 26 november) blijft staan: places_before_write leegt hem bij een
-- nieuwe notitie, daarom zet de laatste stap hem terug uit de back-up.
-- Back-up: private.t4_twee_tijden_20261213 (mag weg na 13 maart 2027).
-- EENMALIG uitgevoerd op 13 december 2026; niet opnieuw draaien. Terugzetten in twee stappen (in één stap leegt
-- places_before_write de vertrekcontrole, want times_note wijzigt terwijl departure_checked_at gelijk blijft):
--   begin; set local vrijstaan.bron = 'beheer';
--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, times_note = b.times_note,
--     website = b.website, sources = b.sources
--   from private.t4_twee_tijden_20261213 b where p.id = b.id;
--   update public.places p set departure_check = b.departure_check, departure_checked_at = b.departure_checked_at,
--     departure_checked_by = b.departure_checked_by
--   from private.t4_twee_tijden_20261213 b
--   where p.id = b.id and b.departure_checked_at is not null and p.departure_checked_at is null;
--   commit;
-- De status staat niet in deze stap: places_before_write rekent hem zelf uit (geen van de zeven heeft status_locked).
-- Na uitvoering per plek nagekeken (13 december): alle 7 gepubliceerd vóór en na, de vertrekcontrole alleen terug bij
-- klepperstee-ouddorp-2 en t-zwammetje-gennep, met dezelfde datum als in de back-up.
begin;
create table private.t4_twee_tijden_20261213 as
  select id, slug, status, departure, checkout_until, checkin_from, times_note, website, departure_check,
         departure_checked_at, departure_checked_by, sources, now() as bewaard_op
  from public.places
  where slug in ('camping-otterberg-wijster', 'camperplaats-heusden-heusden', 'okkernoot-swolgen',
    'hoeve-heikant-bladel', 'klepperstee-ouddorp-2', 't-zwammetje-gennep', 'europarcs-maasduinen-belfeld');
alter table private.t4_twee_tijden_20261213 enable row level security;
revoke all on private.t4_twee_tijden_20261213 from anon, authenticated;

-- In de plekgeschiedenis als besluit van beheer.
set local vrijstaan.bron = 'beheer';

create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$
declare n int; voor int; na int;
begin
  if (select count(*) from private.t4_twee_tijden_20261213) <> 7 then raise exception 'back-up: geen 7 rijen'; end if;
  select count(*) into voor from public.places where status = 'published' and merged_into is null;

  -- Otterberg (otterberg.nl/kampeerplaatsen/): "Inchecken vanaf 14.00 uur Uitchecken vóór 12.00 uur"; circa 50
  -- kampeerplaatsen "geschikt voor zowel tenten, vouwwagens, caravans en campers". De 10.00 uit de oude notitie geldt
  -- voor de accommodaties (veelgestelde vragen). 12:00 klopt; alleen de notitie wordt de kampeerzin.
  update public.places p set times_note = 'Inchecken vanaf 14.00 uur Uitchecken vóór 12.00 uur',
    sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
  where p.slug = 'camping-otterberg-wijster' and p.departure = 'vast' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: otterberg'; end if;

  -- Camperplaats Heusden: de opgeslagen pagina geeft 404; nauticalservicesheusden.nl (zelfde eigenaar, zelfde
  -- telefoonnummer) linkt naar camperplaatsheusden.nl. Veelgestelde vragen: "Uitchecken is uiterlijk om 12:00 uur".
  update public.places p set checkout_until = '12:00',
    times_note = 'Tot hoe laat mag ik blijven? Uitchecken is uiterlijk om 12:00 uur',
    website = 'https://www.camperplaatsheusden.nl/',
    sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note', 'website'])
  where p.slug = 'camperplaats-heusden-heusden' and p.checkout_until = '13:00'
    and p.website = 'https://www.nauticalservicesheusden.nl/camperplaats-heusden/';
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: heusden'; end if;

  -- Okkernoot (forestcamp.nl/camping-tarieven-2027/): "Uitchecktijd: voor 11.00u"; "Net als bij vertrek na 12.00u"
  -- is een vertrek na de gewone tijd op aanvraag. De 12:00 kwam van een bulkwijziging op 21 november.
  update public.places p set checkout_until = '11:00',
    times_note = 'Inchecktijd: tussen 14.00 – 19.00u Uitchecktijd: voor 11.00u',
    sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
  where p.slug = 'okkernoot-swolgen' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: okkernoot'; end if;

  -- Hoeve Heikant (hoeveheikant.nl/algemene-voorwaarden/): "Bij vertrek dient de plaats om 11.00 uur schoon en leeg te
  -- worden opgeleverd". 11:00 klopt; de oude notitie ging over het vakantiehuis (10.00 uur).
  update public.places p set times_note = 'Bij vertrek dient de plaats om 11.00 uur schoon en leeg te worden opgeleverd',
    sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
  where p.slug = 'hoeve-heikant-bladel' and p.departure = 'vast' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: heikant'; end if;

  -- Klepperstee (klepperstee.nl/faq): kamperen "Uitchecken voor 11:00 uur", Drive-In Camperpark "Uitchecken voor
  -- 11:00 uur". 11:00 klopt voor allebei.
  update public.places p set
    times_note = 'Kamperen: Incheck is vanaf 13:00 uur. Uitchecken voor 11:00 uur · Drive-In Camperpark: Incheck is vanaf 12:00 uur. Uitchecken voor 11:00 uur',
    sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'klepperstee-ouddorp-2' and p.departure = 'vast' and p.checkout_until = '11:00' and p.times_note is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: klepperstee'; end if;

  -- 't Zwammetje (campinghetzwammetje.nl/reserveren, huisreglement): "Vertek: Voor 12:00 uur camping, voor 10:30
  -- accommodaties" (letterlijk, met de tikfout van de site). 12:00 klopt.
  update public.places p set
    times_note = 'Aankomst: vanaf 13:00 uur camping, vanaf 15:00 accommodaties Vertek: Voor 12:00 uur camping, voor 10:30 accommodaties',
    sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 't-zwammetje-gennep' and p.departure = 'vast' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: zwammetje'; end if;

  -- EuroParcs Maasduinen: parkinformatie noemt alleen "Check-out Accommodaties: uitchecken vóór 10.00 uur"; de
  -- kampeerpagina's (camping-belfeld, kampeerplaats-comfort, ook in het Duits en Engels) noemen geen vertrektijd.
  -- Onbekend blijft leeg (zoals Torentjeshoek, #339). Blijft gepubliceerd: stroom en prijs zijn er.
  update public.places p set departure = null, checkout_until = null, times_note = null,
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
  where p.slug = 'europarcs-maasduinen-belfeld' and p.departure = 'vast' and p.checkout_until = '10:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'oude waarde ontbreekt: maasduinen'; end if;

  -- Vertrekcontrole terug waar die er was (Klepperstee, 't Zwammetje).
  update public.places p set departure_check = b.departure_check, departure_checked_at = b.departure_checked_at,
    departure_checked_by = b.departure_checked_by
  from private.t4_twee_tijden_20261213 b
  where p.id = b.id and b.departure_checked_at is not null and p.departure_checked_at is null;
  get diagnostics n = row_count; if n <> 2 then raise exception 'vertrekcontrole terugzetten: % rijen (verwacht 2)', n; end if;

  select count(*) into na from public.places where status = 'published' and merged_into is null;
  if na <> voor then raise exception 'gepubliceerd voor % na %: er valt iets naar concept', voor, na; end if;
  raise notice 'gepubliceerd voor % na %', voor, na;
end $$;

select slug, status, departure, checkout_until::text, times_note, website, departure_check, sources->'beheer' as slot
from public.places where slug in (select slug from private.t4_twee_tijden_20261213) order by slug;
commit;
