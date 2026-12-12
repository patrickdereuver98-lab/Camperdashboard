-- Backlog 64 (T2, 12 december 2026): toeristenbelasting 2027 doorvoeren op de plekken in Zwolle, Nunspeet en
-- Ooststellingwerf. Verslag: docs/data/toeristenbelasting-2027-2026-12-12.md.
--
-- NIET DRAAIEN VÓÓR 1 JANUARI 2027 (een tarief van 2027 hoort niet bij een verblijf in 2026; het datumslot hieronder
-- weigert eerder) en NIET ZONDER EEN JA VAN PATRICK (vraag in de PR van T2).
--
-- Werkwijze op of na 1 januari:
--   1. node web/scripts/toeristenbelasting.mjs register 2027 Zwolle Nunspeet Ooststellingwerf
--   2. Lees per gevonden verordening het artikel "Belastingtarief" en vul hieronder een regel in `tarief` in, met het
--      tarief voor een camping, camperplaats of mobiel kampeeronderkomen, de URL en de datum van raadplegen. Geen
--      verordening 2027 gevonden: geen regel. Niets uit een krant, blog of raadsvoorstel.
--   3. Droge proef: vervang de laatste regel `commit;` door `rollback;` en draai met web/scripts/sql.sh -f. De
--      laatste select telt per gemeente wat verandert. Vóór 1 januari kan een proef alleen met de regel
--      `set local vrijstaan.proef = 'ja';` direct na `begin;` (en dus met `rollback;`, nooit met `commit;`).
--   4. Daarna echt, met `commit;`. Idempotent: een tweede ronde verandert niets meer (het bedrag is dan al 2027; een
--      gemeente met een gelijk tarief 2027 slaat het script over). Valt een plek van gepubliceerd naar iets anders
--      (trigger places_before_write), dan stopt het script en verandert er niets.
--
-- Wat het doet: alleen de toeslag "Toeristenbelasting" in `price_extras` van een plek in `plek`, en alleen als ons
-- bedrag gelijk is aan het tarief 2026 uit de verordening (dan is het aantoonbaar het gemeentelijke tarief) en de
-- eenheid leeg of "per persoon per nacht" is. Plekken met toeristenbelasting inbegrepen in de prijs slaat het over
-- (de prijs zelf kennen we voor 2027 niet). Zet `price_extras` in `sources.beheer` (slot, R61: de lezer zet er niets
-- stil overheen) en de bron in `sources.toeristenbelasting` (url, geraadpleegd, jaar). Geschiedenis met bron beheer.
--
-- Back-up: private.b64_toeristenbelasting_2027 (stand vóór de eerste ronde; RLS aan, geen rechten voor anon en
-- authenticated; mag weg na 1 april 2027). Terugzetten:
--   update public.places p set price_extras = b.price_extras, sources = b.sources
--   from private.b64_toeristenbelasting_2027 b where p.id = b.id;
begin;

do $$ begin
  if current_date < date '2027-01-01' and coalesce(current_setting('vrijstaan.proef', true), '') <> 'ja' then
    raise exception 'Niet vóór 1 januari 2027 draaien (backlog 64): een tarief van 2027 hoort niet bij een verblijf in 2026';
  end if;
end $$;

set local vrijstaan.bron = 'beheer';

create temp table tarief (
  gemeente text primary key,
  tarief_2026 numeric not null,
  tarief_2027 numeric not null check (tarief_2027 between 0 and 20),
  bron_url text not null check (bron_url ~ '^https://(zoek\.officielebekendmakingen\.nl|lokaleregelgeving\.overheid\.nl)/'),
  geraadpleegd date not null
) on commit drop;
-- Tarief 2026 per verordening (gelezen 12 december 2026, zie het verslag); tarief 2027 alleen uit de vastgestelde
-- verordening 2027. Voorbeeld van een regel (NIET invullen zonder die verordening):
--   insert into tarief values ('Zwolle', 1.30, <tarief 2027>, 'https://zoek.officielebekendmakingen.nl/gmb-2027-…', '2027-01-0…');
-- Zwolle 2026:           € 1,30  gmb-2025-555022, artikel 7 lid 1 ("op een camping of camperplaats")
-- Nunspeet 2026:         € 1,50  gmb-2025-563422, artikel 6 lid 1
-- Ooststellingwerf 2026: € 1,20  gmb-2024-138296 (CVDR717730, geldend t/m heden), artikel 6 lid 2

create temp table plek (slug text primary key, gemeente text not null) on commit drop;
-- Gepubliceerde plekken met toeristenbelasting in deze gemeenten (PDOK, punt in de gemeente; telling 12 december).
insert into plek values
  ('buitenplaats-de-luwte-zwolle', 'Zwolle'),
  ('molecaten-park-de-agnietenberg-zwolle', 'Zwolle'),
  ('t-hofje-van-hoog-zuthem-zwolle', 'Zwolle'),
  ('terra-nautic-zwolle', 'Zwolle'),
  ('camping-de-plagge-vierhouten', 'Nunspeet'),
  ('camping-de-witte-wieven-nunspeet', 'Nunspeet'),
  ('mennorode-uddel', 'Nunspeet'),
  ('samoza-nunspeet', 'Nunspeet'),
  ('camping-fraai-haulerwijk', 'Ooststellingwerf'),
  ('de-cuynder-donkerbroek', 'Ooststellingwerf');

-- Een bedrag als getal, of null als het geen getal is (een cast in een `and` is niet tegen tekst beschermd).
create function pg_temp.bedrag(e jsonb) returns numeric language sql immutable as $$
  select case when e->>'amount' ~ '^[0-9]+(\.[0-9]+)?$' then (e->>'amount')::numeric end
$$;
-- Het element dat wijzigt: toeristenbelasting, ons bedrag = tarief 2026, eenheid leeg of per persoon per nacht.
create function pg_temp.raak(e jsonb, tarief_2026 numeric) returns boolean language sql immutable as $$
  select coalesce(e->>'label' ilike 'toeristen%' and pg_temp.bedrag(e) = tarief_2026
                  and coalesce(e->>'unit', 'per persoon per nacht') = 'per persoon per nacht', false)
$$;

-- Welke plekken: gepubliceerd, niet inbegrepen, een element dat raakt, en een tarief 2027 dat anders is.
create temp table doel on commit drop as
  select p.id, p.slug, t.gemeente, t.tarief_2026, t.tarief_2027, t.bron_url, t.geraadpleegd
  from public.places p join plek using (slug) join tarief t using (gemeente)
  where p.status = 'published' and coalesce(p.tourist_tax_included, false) = false
    and t.tarief_2027 <> t.tarief_2026
    and exists (select 1 from jsonb_array_elements(
                  case when jsonb_typeof(p.price_extras) = 'array' then p.price_extras else '[]'::jsonb end) e
                where pg_temp.raak(e, t.tarief_2026));

create table if not exists private.b64_toeristenbelasting_2027 (
  id uuid primary key, slug text not null, status text, price_extras jsonb, sources jsonb,
  bewaard_op timestamptz not null default now()
);
alter table private.b64_toeristenbelasting_2027 enable row level security;
revoke all on private.b64_toeristenbelasting_2027 from anon, authenticated;
insert into private.b64_toeristenbelasting_2027 (id, slug, status, price_extras, sources)
  select p.id, p.slug, p.status, p.price_extras, p.sources from public.places p join doel d using (id)
  on conflict (id) do nothing;

update public.places p set
  price_extras = (
    select jsonb_agg(case when pg_temp.raak(e, d.tarief_2026)
                          then jsonb_set(e, '{amount}', to_jsonb(d.tarief_2027)) else e end order by n)
    from jsonb_array_elements(p.price_extras) with ordinality x(e, n)),
  sources = jsonb_set(
    jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct v order by v) from (
      select jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb)) v union select 'price_extras') y)),
    '{toeristenbelasting}', jsonb_build_object('url', d.bron_url, 'geraadpleegd', d.geraadpleegd, 'jaar', 2027))
from doel d
where p.id = d.id;

-- Slot op de uitkomst: geen enkele plek mag van gepubliceerd naar iets anders vallen.
do $$ begin
  if exists (select 1 from doel d join public.places p using (id) where p.status <> 'published') then
    raise exception 'Plek(ken) niet meer gepubliceerd na de doorvoer (places_before_write): niets vastgelegd';
  end if;
end $$;

-- Controle: per gemeente het aantal gewijzigde plekken en het aantal dat niet meer gepubliceerd is (0, zie hierboven).
select d.gemeente, count(*) as gewijzigd, count(*) filter (where p.status <> 'published') as naar_concept
from doel d join public.places p using (id) group by d.gemeente order by d.gemeente;

commit;
