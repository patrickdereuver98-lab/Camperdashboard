-- Overpass-servers (README 160, 3 december 2026)
--
-- overpass.kumi.systems en overpass.private.coffee geven HTTP 200 met een foutpagina ("open64: No such file or
-- directory /opt/osm/db//osm3s_osm_base"): hun database is weg. Twee van de drie pogingen gingen daardoor naar een
-- kapotte server; Zeeland kwam op 3 december pas na zeven pogingen niet door, en sinds november liep elke provincie
-- vast op de tweede en derde poging. Nu wisselen we tussen overpass-api.de en maps.mail.ru (beide getest op
-- 3 december: Zeeland in 17 s, 203 kB). maps.mail.ru staat al in de pipeline en de data-collectors.

create or replace function private.overpass_get(p_name text, p_region text, p_mirror integer default 0)
 returns bigint
 language sql
 security definer
 set search_path to ''
as $function$
  select net.http_get(
    (array['https://overpass-api.de/api/interpreter',
           'https://maps.mail.ru/osm/tools/overpass/api/interpreter'])[1 + (p_mirror % 2)],
    params := jsonb_build_object('data', format((select template from public.osm_queries where name = p_name), p_region)),
    headers := '{"User-Agent":"VrijStaanBot/1.0 (+https://vrijstaan.nl/bot)"}'::jsonb,
    timeout_milliseconds := 120000);
$function$;

