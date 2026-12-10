-- A7 (20261210030000_admin_groei): de Groei-zone telt deze periode en de periode daarvoor uit public.events, met
-- dezelfde regels als admin_stats, en alleen voor een beheerder met tweestap. Geen plekken nodig. Eén transactie.
\set ON_ERROR_STOP 1
begin;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'beheer-a7@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000f1', 'beheer-a7@example.nl', 'admin');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f2', 'gebruiker-a7@example.nl');

-- 1. Stand vóór de testgebeurtenissen (live staan er al echte)
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated", "aal": "aal2"}';
create temp table g0 as select public.admin_groei(7) as g;
reset role;

-- 2. Testgebeurtenissen: deze week (1 dag terug), vorige week (8 dagen terug) en buiten beide (20 dagen terug)
insert into public.events (ts, name, path, props, session_id) values
  -- deze week: twee bezoeken, drie weergaven, één zoekopdracht, één website, één telefoon, twee routes
  (now() - interval '1 day', 'page_view', '/', '{}', 'a7-nu-1'),
  (now() - interval '1 day', 'page_view', '/zoeken', '{}', 'a7-nu-1'),
  (now() - interval '1 day', 'page_view', '/plek/a7', '{}', 'a7-nu-2'),
  (now() - interval '1 day', 'search', '/zoeken', '{"waar": "a7"}', 'a7-nu-1'),
  (now() - interval '1 day', 'outbound', '/plek/a7', '{"soort": "website", "slug": "a7"}', 'a7-nu-2'),
  (now() - interval '1 day', 'outbound', '/plek/a7', '{"soort": "telefoon", "slug": "a7"}', 'a7-nu-2'),
  (now() - interval '1 day', 'outbound', '/plek/a7', '{"soort": "route", "slug": "a7"}', 'a7-nu-2'),
  (now() - interval '1 day', 'route', '/plek/a7', '{"app": "google"}', 'a7-nu-2'),
  -- 'outbound' zonder soort is geen doorklik en geen route (zoals admin_stats)
  (now() - interval '1 day', 'outbound', '/plek/a7', '{}', 'a7-nu-2'),
  -- vorige week: één bezoek, één weergave, één website
  (now() - interval '8 days', 'page_view', '/', '{}', 'a7-vorige-1'),
  (now() - interval '8 days', 'outbound', '/plek/a7', '{"soort": "website"}', 'a7-vorige-1'),
  -- precies op de randen: op grens hoort bij nu, op van bij vorige; één bezoek in beide vensters telt in beide
  (now() - interval '7 days', 'page_view', '/', '{}', 'a7-beide'),
  (now() - interval '14 days', 'page_view', '/', '{}', 'a7-beide'),
  -- buiten beide vensters: telt nergens mee
  (now() - interval '20 days', 'page_view', '/', '{}', 'a7-oud-1'),
  (now() - interval '20 days', 'outbound', '/plek/a7', '{"soort": "telefoon"}', 'a7-oud-1');
insert into public.consent_log (ts, consent_id, analytics, marketing, version) values
  (now() - interval '3 days', 'a7-keuze-1', false, false, 'test'),
  (now() - interval '1 day', 'a7-keuze-1', true, false, 'test'),
  (now() - interval '1 day', 'a7-keuze-2', false, false, 'test'),
  (now() - interval '9 days', 'a7-keuze-3', true, false, 'test');

-- 3. Een beheerder met tweestap ziet precies de verschillen
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated", "aal": "aal2"}';
do $$
declare
  a jsonb := (select g from g0);
  b jsonb := public.admin_groei(7);
  verschil_nu jsonb := '{"bezoeken": 3, "weergaven": 4, "zoekopdrachten": 1, "websites": 1, "gebeld": 1, "routes": 2}';
  verschil_vorige jsonb := '{"bezoeken": 2, "weergaven": 2, "zoekopdrachten": 0, "websites": 1, "gebeld": 0, "routes": 0}';
  k text;
begin
  assert b ?& array['generated_at', 'dagen', 'grens', 'van', 'eerste_meting', 'nu', 'vorige', 'toestemming'],
    format('admin_groei mist sleutels: %s', b);
  assert (b ->> 'dagen')::int = 7, format('dagen: %s', b ->> 'dagen');
  assert (b ->> 'grens')::timestamptz = now() - interval '7 days', format('grens: %s', b ->> 'grens');
  assert (b ->> 'van')::timestamptz = now() - interval '14 days', format('van: %s', b ->> 'van');
  for k in select jsonb_object_keys(verschil_nu) loop
    assert (b -> 'nu' ->> k)::int - (a -> 'nu' ->> k)::int = (verschil_nu ->> k)::int,
      format('nu.%s: %s -> %s', k, a -> 'nu', b -> 'nu');
    assert (b -> 'vorige' ->> k)::int - (a -> 'vorige' ->> k)::int = (verschil_vorige ->> k)::int,
      format('vorige.%s: %s -> %s', k, a -> 'vorige', b -> 'vorige');
  end loop;
  -- Laatste keuze per bezoeker in deze periode: keuze-1 (nu ja) en keuze-2 (nee); keuze-3 valt erbuiten
  assert (b -> 'toestemming' ->> 'keuzes')::int - (a -> 'toestemming' ->> 'keuzes')::int = 2,
    format('toestemming.keuzes: %s -> %s', a -> 'toestemming', b -> 'toestemming');
  assert (b -> 'toestemming' ->> 'statistieken')::int - (a -> 'toestemming' ->> 'statistieken')::int = 1,
    format('toestemming.statistieken: %s -> %s', a -> 'toestemming', b -> 'toestemming');
  assert (b ->> 'eerste_meting')::timestamptz <= now() - interval '20 days', format('eerste_meting: %s', b ->> 'eerste_meting');
end $$;

-- 4. Grenzen van p_days: null wordt 7, 0 wordt 1, te groot wordt 180
do $$ begin
  assert (public.admin_groei(null) ->> 'dagen')::int = 7, 'p_days null is niet 7';
  assert (public.admin_groei(0) ->> 'dagen')::int = 1, 'p_days 0 is niet 1';
  assert (public.admin_groei(10000) ->> 'dagen')::int = 180, 'p_days 10000 is niet 180';
end $$;

-- 5. Een gewone gebruiker en een beheerder zonder tweestap komen er niet in
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f2", "role": "authenticated", "aal": "aal2"}';
do $$ begin
  begin
    perform public.admin_groei(7);
    assert false, 'een gewone gebruiker roept admin_groei aan';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated", "aal": "aal1"}';
do $$ begin
  begin
    perform public.admin_groei(7);
    assert false, 'beheerder zonder tweestap roept admin_groei aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 6. Rechten: anon kan de functie niet aanroepen; vaste lege search_path
do $$ begin
  assert not has_function_privilege('anon', 'public.admin_groei(integer)', 'execute'), 'anon mag admin_groei aanroepen';
  assert has_function_privilege('authenticated', 'public.admin_groei(integer)', 'execute'), 'authenticated mist execute';
  assert has_function_privilege('service_role', 'public.admin_groei(integer)', 'execute'), 'service_role mist execute';
  assert not exists (select 1 from pg_proc p, aclexplode(p.proacl) a
                      where p.oid = 'public.admin_groei(integer)'::regprocedure and a.grantee = 0),
    'PUBLIC mag admin_groei aanroepen';
  assert (select proconfig from pg_proc where oid = 'public.admin_groei(integer)'::regprocedure) = array['search_path=""'],
    'admin_groei heeft geen vaste lege search_path';
  raise notice 'admin_groei geslaagd';
end $$;

rollback;
