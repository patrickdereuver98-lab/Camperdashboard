-- Backlog 67d (13 december 2026, verslag docs/data/alleen-huur-2026-12-13.md): de 15 gepubliceerde plekken die
-- web/scripts/alleen-huur.mjs meldde, nagelopen op de website. Acht plekken hebben geen kampeer- of camperplaats voor
-- losse gasten: de tijd hoorde bij een huurverblijf, B&B of groepsaccommodatie en wordt leeg (onbekend). Drie campings
-- krijgen de tijd en notitie van hun eigen kampeerpagina. Velden in sources.beheer (slot, R61), zodat een volgende scrape
-- ze niet stil terugzet. Back-up: private.b67d_alleen_huur_20261213.
-- EENMALIG uitgevoerd op 13 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, checkin_from = b.checkin_from,
--     checkin_until = b.checkin_until, times_note = b.times_note, sources = b.sources
--   from private.b67d_alleen_huur_20261213 b where p.id = b.id;
-- De status hoeft niet apart terug: places_before_write rekent hem bij elke update opnieuw uit (status_locked is false).
-- Gevolg: 6 plekken van gepubliceerd naar concept (trigger places_before_write: zonder vertrekregel te weinig kernfeiten),
-- De Akker en De Roerdomp blijven gepubliceerd; geen vertrekcontrole leeggemaakt (departure_check was overal leeg).
begin;
create table private.b67d_alleen_huur_20261213 as
  select id, slug, status, departure, checkout_until, checkin_from, checkin_until, times_note, departure_check, sources,
         now() as bewaard_op
  from public.places
  where slug in ('camping-vis-west-terschelling', 'campland-arcen-arcen', 'de-akker-ommeren', 'de-pindabult-nijverdal',
    'de-roerdomp-oost-west-en-middelbeers', 'schreiershoek-dokkum', 'waterpark-langelille-langelille',
    'waterpark-langelille-langelille-2', 'erve-raewyck-radewijk', 'natuurkampeerterrein-gloeiend-groen-gassel',
    'landgoed-wilgenheerd-ulrum');
alter table private.b67d_alleen_huur_20261213 enable row level security;
revoke all on private.b67d_alleen_huur_20261213 from anon, authenticated;

create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$ declare n int; begin
  -- Geen kampeer- of camperplaats voor losse gasten (bron per plek, gelezen 13 december 2026):
  --   camping-vis-west-terschelling: website is verhuurder De Haan Vakantieverblijven, "Beschikbare accommodaties op
  --     deze camping: Stern Ibis"; de tijd ("Aankomst voor een midweek ... vertrek op vrijdagmorgen om uiterlijk
  --     10.00 uur") hoort bij die huurchalets. Of Camping Vis zelf kampeerplaatsen heeft, staat er niet: onbekend.
  --   campland-arcen-arcen: campland.nl/accommodaties: "Drie type podhouses"; "Inchecken kan vanaf 15:00, uitchecken
  --     is rond 10:30" staat bij de pods. Geen kampeerplaats op de site.
  --   de-akker-ommeren: bbdeakker.nl: "Heerlijk overnachten in één van onze pipowagens", "U heeft bij ons de keuze uit
  --     2 verschillende pipowagens"; "Uitchecktijd: 11:00" geldt voor de pipowagens.
  --   de-pindabult-nijverdal: reggegroep.nl: "De Pindabult Primitief kampterrein geschikt voor maximaal 40 personen",
  --     verhuur aan groepen (scoutingkampen, schoolkampen); de 12.00 is de dag van de blokhuthuur.
  --   de-roerdomp-oost-west-en-middelbeers: deroerdomp.nl: "groepsaccommodatie voor groepen van 10 tot 300 personen";
  --     kamperen alleen als groep. FAQ: "De slaapzalen moeten om 10.00u al leeg zijn".
  --   schreiershoek-dokkum: schreiershoek.nl: vakantiepark met "unieke vakantieaccommodaties", FAQ: "Je kunt vanaf
  --     15:00 uur inchecken in jouw vakantieverblijf"; geen kampeerplaats op de site.
  --   waterpark-langelille-langelille en -2: Dormio Waterpark Langelille, "Luxe strandlodges en watervilla's"; de
  --     tijden (16.00 / 10.00) horen bij die huurverblijven. Waarschijnlijk dezelfde plek twee keer.
  update public.places p set departure = null, checkout_until = null, checkin_from = null, checkin_until = null,
    times_note = null,
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'checkin_until', 'times_note'])
  where p.slug in ('camping-vis-west-terschelling', 'campland-arcen-arcen', 'de-akker-ommeren', 'de-pindabult-nijverdal',
    'de-roerdomp-oost-west-en-middelbeers', 'schreiershoek-dokkum', 'waterpark-langelille-langelille',
    'waterpark-langelille-langelille-2')
    and p.departure = 'vast' and p.checkout_until is not null and p.departure_check is null;
  get diagnostics n = row_count; if n <> 8 then raise exception 'leegmaken: % rijen', n; end if;

  -- Erve Raewyck: 12 kampeerplaatsen voor tent, caravan of camper (raewyck.nl/huren/kamperen). Goed om te weten
  -- (raewyck.nl/het-park/goed-om-te-weten): "Wanneer je verbleef op een kampeerplaats dien je voor 12.00 uur uit te
  -- checken." en "Kom je kamperen dan kan je vanaf 13.00 uur inchecken." De 12:00 klopte; notitie bijgewerkt.
  update public.places p set checkin_from = '13:00',
    times_note = 'Wanneer je verbleef op een kampeerplaats dien je voor 12.00 uur uit te checken. · Kom je kamperen dan kan je vanaf 13.00 uur inchecken.',
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
  where p.slug = 'erve-raewyck-radewijk' and p.departure = 'vast' and p.checkout_until = '12:00' and p.checkin_from is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'raewyck: % rijen', n; end if;

  -- Gloeiend Groen: natuurkampeerterrein (gloeiend-groen.nl/natuurkampeerterrein): "Je bent welkom vanaf 13:00 uur.
  -- Op de dag van vertrek vragen we je om je plek om 12:00 uur vrij te maken". De 12:00 klopte; notitie bijgewerkt.
  update public.places p set checkin_from = '13:00',
    times_note = 'Op de dag van vertrek vragen we je om je plek om 12:00 uur vrij te maken · Je bent welkom vanaf 13:00 uur.',
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'times_note'])
  where p.slug = 'natuurkampeerterrein-gloeiend-groen-gassel' and p.departure = 'vast' and p.checkout_until = '12:00'
    and p.checkin_from is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'gloeiend groen: % rijen', n; end if;

  -- Landgoed Wilgenheerd: 13 kampeerplekken voor tent, vouwwagen, kleine caravan en kampeerbusje tot 5 meter
  -- (wilgenheerd.nl/logeren-op-de-camping): "Welkom tussen 15-19 uur, vertrek voor 11.30 uur." Op 12 december is de
  -- 11:30 leeggemaakt omdat hij niet in de bewaarde tekst stond (die ging over de boerderij); de kampeerpagina noemt hem
  -- wel. Let op: dezelfde pagina zegt "In 2027 is Wilgenheerd gesloten voor gasten" (zie verslag, open punt).
  update public.places p set departure = 'vast', checkout_until = '11:30', checkin_from = '15:00', checkin_until = '19:00',
    times_note = 'Welkom tussen 15-19 uur, vertrek voor 11.30 uur.',
    sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'checkin_from', 'checkin_until', 'times_note'])
  where p.slug = 'landgoed-wilgenheerd-ulrum' and p.departure is null and p.checkout_until is null;
  get diagnostics n = row_count; if n <> 1 then raise exception 'wilgenheerd: % rijen', n; end if;
end $$;

select slug, status, departure, checkout_until::text, checkin_from::text, checkin_until::text, times_note,
  sources->'beheer' beheer
from public.places where slug in (select slug from private.b67d_alleen_huur_20261213) order by slug;
commit;
