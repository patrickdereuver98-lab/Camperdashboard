-- Kwaliteitscontrole 8 december 2026 (punt b): de hulpfuncties van de gouden set (private.gouden_tekst,
-- private.gouden_kaal, private.gouden_venster) stonden live zonder vaste search_path en in geen enkele migratie.
-- Ze zetten de HTML van een bronpagina om naar leesbare tekst (tekst), naar kale HTML (kaal) en knippen de regels
-- rond vertrektijden en prijzen eruit (venster); alleen voor handmatig onderzoek met web/scripts/sql.sh, niets in de
-- site, de pipeline of een cron roept ze aan (pg_depend en prosrc gecontroleerd: geen afhankelijke objecten).
--
-- Deze migratie legt ze vast zoals ze live staan (lichaam letterlijk uit pg_get_functiondef) en voegt alleen
-- `set search_path = ''` toe. Ze gebruiken uitsluitend ingebouwde functies uit pg_catalog (regexp_replace, replace,
-- btrim, unnest, string_to_array, string_agg, length, abs), die altijd gevonden worden; de uitkomst verandert dus
-- niet. Daarnaast uitvoerrecht alleen voor postgres en service_role: het schema private is toch al dicht voor anon en
-- authenticated (geen usage), dit haalt alleen het standaardrecht van PUBLIC weg.
--
-- Achterwaarts compatibel en idempotent (create or replace, zelfde signatuur en zelfde uitkomst). Los van de code uit
-- te rollen. Let op: een SQL-functie met een SET-clausule wordt niet meer ingelijnd door de planner; voor handmatig
-- gebruik maakt dat niets uit.

create or replace function private.gouden_tekst(h text)
returns text
language sql
immutable
set search_path = ''
as $function$
  select btrim(regexp_replace(regexp_replace(
    replace(replace(replace(replace(replace(replace(
    regexp_replace(regexp_replace(regexp_replace(regexp_replace(
      regexp_replace(h, '<(script|style|svg|noscript|head|iframe|template|select|button)\b.*?</\1>', ' ', 'gis'),
      '<!--.*?-->', ' ', 'gs'),
      '</?(td|th)\b[^>]*>', ' | ', 'gi'),
      '</?(p|div|li|tr|h[1-6]|br|section|article|table|dt|dd|header|footer|nav|ul|ol)\b[^>]*>', E'\n', 'gi'),
      '<[^>]*>', ' ', 'g'),
    '&nbsp;', ' '), '&euro;', '€'), '&amp;', '&'), '&#8364;', '€'), '&#39;', ''''), '&quot;', '"'),
    '[ \t\r\f]+', ' ', 'g'), '\s*\n[\s|]*', E'\n', 'g'))
$function$;

create or replace function private.gouden_kaal(h text)
returns text
language sql
immutable
set search_path = ''
as $function$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    regexp_replace(h, '<(script|style|svg|noscript|head|iframe|template|form|select)\b.*?</\1>', ' ', 'gis'),
    '<!--.*?-->', ' ', 'gs'),
    '<(/?)(p|div|li|ul|ol|tr|td|th|table|tbody|thead|h[1-6]|br|section|article|main|header|footer|nav|span|strong|b|em|i|a|dl|dt|dd)\b[^>]*>', '<\1\2>', 'gi'),
    '<(?!/?(p|div|li|ul|ol|tr|td|th|table|tbody|thead|h[1-6]|br|section|article|main|header|footer|nav|span|strong|b|em|i|a|dl|dt|dd)\b)[^>]*>', ' ', 'gi'),
    '<(span|div|section|article|main|a|em|i|b|strong)>\s*</\1>', '', 'gi'),
    '[ \t\r\f]+', ' ', 'g'),
    '\s*\n\s*', E'\n', 'g'),
    '(<(span|div|section|article|main)>)+', '<div>', 'gi')
$function$;

create or replace function private.gouden_venster(t text)
returns text
language sql
immutable
set search_path = ''
as $function$
  with r as (select l, n from unnest(string_to_array(t, E'\n')) with ordinality as x(l, n)),
  hit as (select n from r where l ~* '(vertrek|aankom|check|uitcheck|inchecken|tarie|prijs|€|euro|per nacht|24 uur|toerist|persoon|personen|kampeerpla|camperpla|tijden|\muur\M|seizoen|geopend|stroom)')
  select string_agg(l, E'\n' order by n) from r where exists (select 1 from hit where abs(hit.n - r.n) <= 1) and length(l) < 600
$function$;

revoke all on function private.gouden_tekst(text), private.gouden_kaal(text), private.gouden_venster(text)
  from public, anon, authenticated;
grant execute on function private.gouden_tekst(text), private.gouden_kaal(text), private.gouden_venster(text)
  to service_role;

comment on function private.gouden_tekst(text) is
  'Gouden set: HTML van een bronpagina naar leesbare tekst met regels en tabelscheiders. Alleen voor handmatig onderzoek.';
comment on function private.gouden_kaal(text) is
  'Gouden set: HTML teruggebracht tot kale opmaak (alleen tekstblokken, geen attributen). Alleen voor handmatig onderzoek.';
comment on function private.gouden_venster(text) is
  'Gouden set: alleen de regels rond vertrektijden, prijzen en openingstijden (met één regel ervoor en erna).';
