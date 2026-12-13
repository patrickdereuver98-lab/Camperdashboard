-- Backlog 67c (13 december 2026, verslag docs/data/roompot-landalcamping-2026-12-13.md): Roompot-plekken met een camping
-- op landalcamping.nl nagelopen. Drie plekken hadden de aankomsttijd 14:00 en een notitie met een zin over Parkhotel
-- Bad Arcen (een ander park) uit de algemene Roompot-FAQ. Velden in sources.beheer (slot, R61), zodat een volgende scrape
-- ze niet stil terugzet (een afwijking wordt een voorstel in de inbox). Back-up: private.b67c_roompot_20261213.
-- EENMALIG uitgevoerd op 13 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, checkin_from = b.checkin_from,
--     times_note = b.times_note, sources = b.sources from private.b67c_roompot_20261213 b where p.id = b.id;
-- Gevolg: geen plek verandert van status; de vertrekregel (vast, 11:00) blijft bij alle drie staan; geen vertrekcontrole
-- leeggemaakt (departure_check was bij alle drie leeg).
begin;
create table private.b67c_roompot_20261213 as
  select id, slug, status, departure, checkout_until, checkin_from, times_note, departure_check, sources,
         now() as bewaard_op
  from public.places
  where slug in ('callassande-roompot-schagen', 'de-zandput-veere', 'roompot-beach-resort-camperparkeerplaats-kamperland');
alter table private.b67c_roompot_20261213 enable row level security;
revoke all on private.b67c_roompot_20261213 from anon, authenticated;

create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$ declare n int; begin
  -- Callassande en De Zandput: de camping staat op landalcamping.nl (praktische-info, blok "Camping", gelezen
  -- 13 december 2026): "Camping Inchecken vanaf 13:00 uur", "Camping Uitchecken tot 11:00 uur"; 16:00 en 10:00 staan
  -- bij "Safaritent / stacaravan". Zelfde patroon als Hunzedal en Roompot Kamperland (steekproef ronde 5).
  update public.places p set departure = 'vast', checkout_until = '11:00', checkin_from = '13:00',
    times_note = 'Camping: Uitchecken tot 11:00 uur · Camping: Inchecken vanaf 13:00 uur',
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
  where p.slug in ('callassande-roompot-schagen', 'de-zandput-veere')
    and p.checkout_until = '11:00' and p.checkin_from = '14:00' and p.times_note like '%Parkhotel Bad Arcen%';
  get diagnostics n = row_count; if n <> 2 then raise exception 'callassande/zandput: % rijen', n; end if;

  -- Camperparkeerplaats Beach Resort Kamperland: geen eigen pagina op landalcamping.nl (daar staat alleen de camping).
  -- roompot.nl/aanbiedingen/camperplaats noemt prijs (€ 15 per nacht) en dagverblijf "van 10:00 tot 17:00", geen
  -- aankomst- of vertrektijd voor de nacht. De algemene FAQ (roompot.nl/contact-en-vragen/rgp-aankomst-verblijf,
  -- 13 december) zegt: "De kampeerplaatsen hoef je pas om 11.00 uur te verlaten." Die zin blijft als notitie (twijfel
  -- in het verslag); de 14:00 kwam uit de zin over Thermaalbad Arcen en is onbekend: leeg.
  update public.places p set checkin_from = null,
    times_note = 'De kampeerplaatsen hoef je pas om 11.00 uur te verlaten.',
    sources = pg_temp.slot(p.sources, array['checkin_from', 'times_note'])
  where p.slug = 'roompot-beach-resort-camperparkeerplaats-kamperland'
    and p.checkout_until = '11:00' and p.checkin_from = '14:00' and p.times_note like '%Parkhotel Bad Arcen%';
  get diagnostics n = row_count; if n <> 1 then raise exception 'camperparkeerplaats: % rijen', n; end if;
end $$;

select slug, status, departure, checkout_until::text, checkin_from::text, times_note, departure_check, sources->'beheer' beheer
from public.places where slug in (select slug from private.b67c_roompot_20261213) order by slug;
commit;
