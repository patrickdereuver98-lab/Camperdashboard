-- A3 deel 1 (20261209040000_plekken_dagstand): de getallen van de Plekken-zone, de dagstand en admin_plekken_zone().
-- Testplekken met status_locked = true, zodat de publicatieregel hun status niet verandert. Eén transactie.
\set ON_ERROR_STOP 1
begin;

create temp table t0 as select private.plekken_tellen() as t;

-- 1. Testplekken aan de oostgrens (Dollard), ver van andere plekken, zodat ze geen paar vormen met bestaande plekken
insert into public.places (id, slug, name, kind, lat, lng, status, status_locked, departure, price_eur, price_note) values
  -- camping op naam (geen kind), onder € 8, met vertrekregel: gepubliceerd, vertrekregel, verdacht
  ('00000000-0000-4000-8000-0000000000d1', 'a3-camping-testduin', 'Camping Testduin', null, 53.50000, 7.20000, 'published', true, 'vast', 5, null),
  -- 33 m verderop, zonder prijs: gepubliceerd, zonder prijs, en een dubbel paar met d1
  ('00000000-0000-4000-8000-0000000000d2', 'a3-testduin-2', 'Testduin twee', 'camperplaats', 53.50030, 7.20000, 'published', true, null, null, null),
  -- concept met een vanaf-prijs ver onder het hoogste tarief (29,25 / 5 > 4): concept, verdacht
  ('00000000-0000-4000-8000-0000000000d3', 'a3-vanaf', 'A3 vanaf', 'camperplaats', 53.40000, 7.00000, 'draft', true, null, 12,
   'vanaf € 5,00 per nacht; hoogste genoemde tarief € 29,25'),
  -- verborgen camping onder € 8: telt nergens mee
  ('00000000-0000-4000-8000-0000000000d4', 'a3-verborgen', 'Camping Verborgen', 'camping', 53.30000, 6.90000, 'hidden', true, null, 3, null),
  -- 'Campingweg' is geen camping (woordgrens, zoals \b in price-check.ts): gepubliceerd, niet verdacht
  ('00000000-0000-4000-8000-0000000000d5', 'a3-campingweg', 'Parkeerplaats Campingweg', 'parkeerplaats', 53.20000, 6.80000, 'published', true, null, 6, null),
  -- naast de verborgen plek: geen dubbel paar, want verborgen telt niet
  ('00000000-0000-4000-8000-0000000000d6', 'a3-naast-verborgen', 'Naast verborgen', 'camperplaats', 53.30020, 6.90000, 'published', true, 'vrij', 0, null),
  -- vanaf € 0,00: geen deling door nul (de meting en de RPC mogen niet stuklopen), niet verdacht
  ('00000000-0000-4000-8000-0000000000d7', 'a3-vanaf-nul', 'A3 vanaf nul', 'camperplaats', 53.10000, 6.70000, 'draft', true, null, 10,
   'vanaf € 0,00 per nacht; hoogste genoemde tarief € 25,00');

do $$
declare
  a jsonb := (select t from t0);
  b jsonb := private.plekken_tellen();
  d text;
begin
  foreach d in array array['gepubliceerd', 'concept', 'met_vertrekregel', 'zonder_prijs', 'verdachte_prijs', 'dubbelen'] loop
    assert b ? d, format('plekken_tellen mist %s: %s', d, b);
  end loop;
  assert (b ->> 'gepubliceerd')::int - (a ->> 'gepubliceerd')::int = 4, format('gepubliceerd: %s -> %s', a, b);
  assert (b ->> 'concept')::int - (a ->> 'concept')::int = 2, format('concept: %s -> %s', a, b);
  assert (b ->> 'met_vertrekregel')::int - (a ->> 'met_vertrekregel')::int = 2, format('met_vertrekregel: %s -> %s', a, b);
  assert (b ->> 'zonder_prijs')::int - (a ->> 'zonder_prijs')::int = 1, format('zonder_prijs: %s -> %s', a, b);
  assert (b ->> 'verdachte_prijs')::int - (a ->> 'verdachte_prijs')::int = 2, format('verdachte_prijs: %s -> %s', a, b);
  assert (b ->> 'dubbelen')::int - (a ->> 'dubbelen')::int = 1, format('dubbelen: %s -> %s', a, b);
end $$;

-- 2. Een weggewuifd paar telt niet meer als dubbel
insert into public.duplicate_dismissals (a, b) values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d2');
do $$ begin
  assert (private.plekken_tellen() ->> 'dubbelen')::int = ((select t from t0) ->> 'dubbelen')::int,
    'een weggewuifd paar telt nog als dubbel';
end $$;

-- 3. Meten schrijft één rij voor vandaag (Nederlandse datum); opnieuw meten overschrijft dezelfde dag
select private.plekken_dagstand_meten();
update public.places set status = 'draft' where id = '00000000-0000-4000-8000-0000000000d5';
select private.plekken_dagstand_meten();
insert into private.plekken_dagstand (dag, gepubliceerd, concept, met_vertrekregel, zonder_prijs, verdachte_prijs, dubbelen)
values ((now() at time zone 'Europe/Amsterdam')::date - 20, 1, 1, 1, 1, 1, 1)
on conflict (dag) do nothing;
do $$
declare
  vandaag date := (now() at time zone 'Europe/Amsterdam')::date;
  t jsonb := private.plekken_tellen();
begin
  assert (select count(*) from private.plekken_dagstand where dag = vandaag) = 1, 'meer dan één dagstand voor vandaag';
  assert (select gepubliceerd from private.plekken_dagstand where dag = vandaag) = (t ->> 'gepubliceerd')::int,
    'de tweede meting heeft de eerste niet overschreven';
  assert exists (select 1 from cron.job where jobname = 'plekken-dagstand' and schedule = '50 21 * * *'),
    'cron plekken-dagstand ontbreekt';
end $$;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'beheer-a3@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000e1', 'beheer-a3@example.nl', 'admin');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e2', 'gebruiker-a3@example.nl');

-- 4. Een beheerder met tweestap krijgt nu, nieuw en alleen de dagstanden van de laatste 14 dagen
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "aal": "aal2"}';
do $$
declare
  z jsonb := public.admin_plekken_zone();
  vandaag date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  assert z ?& array['generated_at', 'vandaag', 'nu', 'nieuw_vandaag', 'nieuw_week', 'nieuw_per_dag', 'dagstand', 'eerste_meting'],
    format('admin_plekken_zone mist sleutels: %s', z);
  assert (z ->> 'vandaag')::date = vandaag, format('vandaag is geen Nederlandse datum: %s', z ->> 'vandaag');
  -- d1, d2, d3, d5, d6 en d7 zijn vandaag toegevoegd; de verborgen d4 telt niet
  assert (z ->> 'nieuw_vandaag')::int >= 6, format('nieuw_vandaag: %s', z ->> 'nieuw_vandaag');
  assert (z ->> 'nieuw_week')::int >= (z ->> 'nieuw_vandaag')::int, 'nieuw_week is kleiner dan nieuw_vandaag';
  assert exists (select 1 from jsonb_array_elements(z -> 'nieuw_per_dag') e
                  where (e ->> 'dag')::date = vandaag and (e ->> 'n')::int = (z ->> 'nieuw_vandaag')::int),
    format('nieuw_per_dag mist vandaag: %s', z -> 'nieuw_per_dag');
  -- Alleen de laatste 14 dagen; vandaag staat erin, de meting van 20 dagen terug niet (ook als er al echte historie is)
  assert not exists (select 1 from jsonb_array_elements(z -> 'dagstand') e where (e ->> 'dag')::date <= vandaag - 14),
    format('dagstand bevat een dag buiten de 14 dagen: %s', z -> 'dagstand');
  assert exists (select 1 from jsonb_array_elements(z -> 'dagstand') e where (e ->> 'dag')::date = vandaag),
    format('dagstand mist vandaag: %s', z -> 'dagstand');
  assert (z ->> 'eerste_meting')::date <= vandaag - 20, format('eerste_meting: %s', z ->> 'eerste_meting');
end $$;

-- 5. Een gewone gebruiker en een beheerder zonder tweestap komen er niet in
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated", "aal": "aal2"}';
do $$ begin
  begin
    perform public.admin_plekken_zone();
    assert false, 'een gewone gebruiker roept admin_plekken_zone aan';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated", "aal": "aal1"}';
do $$ begin
  begin
    perform public.admin_plekken_zone();
    assert false, 'beheerder zonder tweestap roept admin_plekken_zone aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 6. Rechten: anon en authenticated kunnen de tabel en de hulpfuncties niet bereiken; vaste lege search_path
do $$ begin
  assert not has_function_privilege('anon', 'public.admin_plekken_zone()', 'execute'), 'anon mag admin_plekken_zone aanroepen';
  assert not has_function_privilege('authenticated', 'private.plekken_tellen()', 'execute'), 'authenticated mag plekken_tellen aanroepen';
  assert not has_function_privilege('authenticated', 'private.plekken_dagstand_meten()', 'execute'), 'authenticated mag meten';
  assert not has_table_privilege('authenticated', 'private.plekken_dagstand', 'select'), 'authenticated leest de dagstand';
  assert not has_table_privilege('anon', 'private.plekken_dagstand', 'select'), 'anon leest de dagstand';
  assert (select proconfig from pg_proc where oid = 'public.admin_plekken_zone()'::regprocedure) = array['search_path=""'],
    'admin_plekken_zone heeft geen vaste lege search_path';
  assert (select proconfig from pg_proc where oid = 'private.plekken_tellen()'::regprocedure) = array['search_path=""'],
    'plekken_tellen heeft geen vaste lege search_path';
  raise notice 'plekken_dagstand geslaagd';
end $$;

rollback;
