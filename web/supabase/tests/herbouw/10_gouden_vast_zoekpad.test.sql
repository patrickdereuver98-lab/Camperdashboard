-- Kwaliteitscontrole 8 december (20261208210000_gouden_vast_zoekpad): de hulpfuncties van de gouden set hebben een
-- vaste, lege search_path, geven dezelfde uitkomst als voorheen en zijn niet uitvoerbaar voor anon en authenticated.
\set ON_ERROR_STOP 1
begin;

do $$
declare
  f text;
begin
  foreach f in array array['private.gouden_tekst(text)', 'private.gouden_kaal(text)', 'private.gouden_venster(text)'] loop
    assert (select proconfig from pg_proc where oid = f::regprocedure) = array['search_path=""'],
      f || ' heeft geen vaste lege search_path';
    assert not has_function_privilege('anon', f, 'execute'), 'anon mag ' || f || ' uitvoeren';
    assert not has_function_privilege('authenticated', f, 'execute'), 'authenticated mag ' || f || ' uitvoeren';
    assert has_function_privilege('service_role', f, 'execute'), 'service_role mag ' || f || ' niet uitvoeren';
  end loop;
end $$;

-- Regressie op de uitkomst (gelijk aan live). Het bewijs voor het zoekpad zit in de proconfig-controle hierboven:
-- pg_catalog wordt altijd eerst doorzocht, dus een andere search_path van de aanroeper verandert hier niets.
set local search_path = private;
do $$
declare
  html constant text := '<html><head><title>x</title></head><body><script>var a=1;</script>'
    || '<h1>Camperplaats De Wei</h1><!-- notitie --><p>Welkom&nbsp;bij ons</p>'
    || '<table><tr><td>Tarief per nacht</td><td>&euro; 15,00</td></tr></table>'
    || '<div class="x"><span>Vertrek voor 12:00 uur</span></div><p>Honden welkom</p><p>Fietsverhuur</p></body></html>';
  tekst text;
begin
  -- Uitkomst gelijk aan live vóór deze migratie (8 december). Let op: `\b` is in Postgres-regex een backspace, geen
  -- woordgrens, dus de tagpatronen met `\b` vangen niets en script-inhoud blijft staan. Bewust ongewijzigd gelaten.
  tekst := private.gouden_tekst(html);
  assert tekst = 'x var a=1; Camperplaats De Wei Welkom bij ons Tarief per nacht € 15,00 Vertrek voor 12:00 uur Honden welkom Fietsverhuur',
    'gouden_tekst gaf: ' || coalesce(tekst, '<null>');
  assert private.gouden_kaal(html) = ' x var a=1; Camperplaats De Wei Welkom&nbsp;bij ons Tarief per nacht &euro; 15,00 Vertrek voor 12:00 uur Honden welkom Fietsverhuur ',
    'gouden_kaal gaf: ' || coalesce(private.gouden_kaal(html), '<null>');
  assert private.gouden_venster(E'Openingstijden\nWelkom\nHonden\nFietsverhuur\nPrijs per nacht € 15\nWifi\nSlot') = E'Openingstijden\nWelkom\nFietsverhuur\nPrijs per nacht € 15\nWifi',
    'gouden_venster gaf: ' || coalesce(private.gouden_venster(E'Openingstijden\nWelkom\nHonden\nFietsverhuur\nPrijs per nacht € 15\nWifi\nSlot'), '<null>');
  assert private.gouden_venster('niets relevants') is null, 'gouden_venster zonder treffer is niet leeg';
end $$;

rollback;
