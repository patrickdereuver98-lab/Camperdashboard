-- Backlog 64 (T2, 12 december 2026): telling van de plekken met toeristenbelasting. Alleen lezen.
-- De gemeente staat niet in `places`: die komt per plek van de PDOK Locatieserver (punt in de gemeente), via
-- `node web/scripts/toeristenbelasting.mjs telling Zwolle Nunspeet Ooststellingwerf Teylingen`.

-- Totaal (12 december 2026, 08:20 UTC): 2.507 gepubliceerd, 970 met toeristenbelasting, 288 met "inbegrepen".
select count(*) filter (where status = 'published') as gepubliceerd,
       count(*) filter (where status = 'published' and price_extras::text ilike '%toeristen%') as met_toeristenbelasting,
       count(*) filter (where status = 'published' and tourist_tax_included) as inbegrepen
from public.places;

-- De tien plekken in Zwolle, Nunspeet en Ooststellingwerf (Teylingen: geen) met wat wij tonen.
select slug, price_eur, tourist_tax_included,
       (select jsonb_agg(e) from jsonb_array_elements(price_extras) e where e->>'label' ilike 'toeristen%') as toeristenbelasting
from public.places
where slug in ('buitenplaats-de-luwte-zwolle', 'molecaten-park-de-agnietenberg-zwolle', 't-hofje-van-hoog-zuthem-zwolle',
               'terra-nautic-zwolle', 'camping-de-plagge-vierhouten', 'camping-de-witte-wieven-nunspeet', 'mennorode-uddel',
               'samoza-nunspeet', 'camping-fraai-haulerwijk', 'de-cuynder-donkerbroek')
order by slug;
