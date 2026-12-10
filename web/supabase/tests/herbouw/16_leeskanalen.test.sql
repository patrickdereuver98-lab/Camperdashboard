-- D2 (20261210040000_leeskanalen): health() en admin_dashboard() geven per leeskanaal de laatste eigen lezing en het
-- werk dat klaarstaat. Een lezing van de stealth-lezer (apply_stealth vinkt via apply_scrape ook scrape_queue af, met
-- dezelfde now()) telt niet als lezing van de gewone lezer. Klaar is: done_at leeg, attempts < 3 en next_attempt_at
-- voorbij, net als bij het oppakken. Eén transactie, alles terug met rollback.
\set ON_ERROR_STOP 1
begin;

-- Testplekken vastgezet (status_locked), zodat de publicatieregels ze niet verschuiven
insert into public.places (id, slug, name, lat, lng, status, status_locked) values
  ('00000000-0000-4000-8000-0000000000d1', 'd2-gewone-lezing', 'D2 gewone lezing', 52.1, 5.1, 'draft', true),
  ('00000000-0000-4000-8000-0000000000d2', 'd2-stealth-lezing', 'D2 stealth-lezing', 52.2, 5.2, 'draft', true),
  ('00000000-0000-4000-8000-0000000000d3', 'd2-klaar-oud', 'D2 klaar oud', 52.3, 5.3, 'draft', true),
  ('00000000-0000-4000-8000-0000000000d4', 'd2-klaar-nieuw', 'D2 klaar nieuw', 52.4, 5.4, 'draft', true),
  ('00000000-0000-4000-8000-0000000000d5', 'd2-opgegeven', 'D2 opgegeven', 52.5, 5.5, 'draft', true),
  ('00000000-0000-4000-8000-0000000000d6', 'd2-later', 'D2 later', 52.6, 5.6, 'draft', true);

-- Alleen de testrijen tellen: de rest van de wachtrijen leeg (in deze transactie)
delete from private.scrape_queue;
delete from private.stealth_queue;

insert into private.scrape_queue (place_id, attempts, next_attempt_at, done_at, last_error) values
  -- eigen lezing van de gewone lezer
  ('00000000-0000-4000-8000-0000000000d1', 1, now() - interval '2 days', '2026-12-08 09:37:00+00', null),
  -- via de stealth-lezer afgevinkt: zelfde done_at als in stealth_queue
  ('00000000-0000-4000-8000-0000000000d2', 1, now() - interval '2 days', '2026-12-09 21:48:00+00', null),
  -- klaar sinds 4 uur en sinds 10 minuten
  ('00000000-0000-4000-8000-0000000000d3', 0, now() - interval '4 hours', null, null),
  ('00000000-0000-4000-8000-0000000000d4', 1, now() - interval '10 minutes', null, null),
  -- drie pogingen: wordt niet meer opgepakt, telt niet als klaar
  ('00000000-0000-4000-8000-0000000000d5', 3, now() - interval '9 hours', null, null),
  -- volgende poging pas later
  ('00000000-0000-4000-8000-0000000000d6', 1, now() + interval '1 hour', null, null);

insert into private.stealth_queue (place_id, reason, attempts, next_attempt_at, done_at, last_error, created_at) values
  ('00000000-0000-4000-8000-0000000000d2', 'test', 1, now() - interval '2 days', '2026-12-09 21:48:00+00', null, now() - interval '3 days'),
  ('00000000-0000-4000-8000-0000000000d3', 'test', 2, now() - interval '30 hours', null, 'Startpagina niet te lezen', now() - interval '3 days'),
  ('00000000-0000-4000-8000-0000000000d5', 'test', 3, now() - interval '40 hours', null, 'mislukt', now() - interval '3 days');

-- 1. health(): web_last is de eigen lezing, niet die van de stealth-lezer; klaar telt alleen wat opgepakt kan worden
do $$
declare h jsonb := public.health();
begin
  assert h ?& array['web_last', 'stealth_last', 'web_ready', 'web_ready_since', 'stealth_ready', 'stealth_ready_since',
                    'scrape_open', 'stealth_open', 'published', 'last_scrape', 'scrape_paused', 'rem_paused_at'],
    format('health() mist sleutels: %s', h);
  assert (h ->> 'web_last')::timestamptz = '2026-12-08 09:37:00+00', format('web_last telt de stealth-lezing mee: %s', h ->> 'web_last');
  assert (h ->> 'stealth_last')::timestamptz = '2026-12-09 21:48:00+00', format('stealth_last klopt niet: %s', h ->> 'stealth_last');
  assert (h ->> 'web_ready')::int = 2, format('web_ready hoort 2 te zijn: %s', h ->> 'web_ready');
  assert (h ->> 'web_ready_since')::timestamptz < now() - interval '3 hours 59 minutes', format('web_ready_since: %s', h ->> 'web_ready_since');
  assert (h ->> 'stealth_ready')::int = 1, format('stealth_ready hoort 1 te zijn: %s', h ->> 'stealth_ready');
  assert (h ->> 'stealth_ready_since')::timestamptz < now() - interval '29 hours', format('stealth_ready_since: %s', h ->> 'stealth_ready_since');
  -- Drie keer opgepakt en nooit afgerond (d5): niet klaar, wel apart geteld
  assert (h ->> 'web_stuck')::int = 1 and (h ->> 'stealth_stuck')::int = 1, format('vastgelopen rijen: %s', h);
  -- Bestaande tellers blijven gelijk (open telt ook wat nog niet klaar is)
  assert (h ->> 'scrape_open')::int = 4 and (h ->> 'stealth_open')::int = 2, format('open-tellers veranderd: %s', h);
end $$;

-- 2. Niets klaar: 0 en null, geen fout
update private.scrape_queue set done_at = now() where done_at is null;
update private.stealth_queue set done_at = now() where done_at is null;
do $$
declare h jsonb := public.health();
begin
  assert (h ->> 'web_ready')::int = 0 and jsonb_typeof(h -> 'web_ready_since') = 'null', format('web zonder werk: %s', h);
  assert (h ->> 'stealth_ready')::int = 0 and jsonb_typeof(h -> 'stealth_ready_since') = 'null', format('stealth zonder werk: %s', h);
  assert (h ->> 'web_stuck')::int = 0 and (h ->> 'stealth_stuck')::int = 0, format('niets vastgelopen: %s', h);
end $$;

-- 3. admin_dashboard() geeft dezelfde sleutels in 'status', voor een beheerder met tweestap
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d9', 'beheer-d2@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000d9', 'beheer-d2@example.nl', 'admin');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d9';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d9", "role": "authenticated", "aal": "aal2"}';
do $$
declare
  d jsonb := public.admin_dashboard();
  s jsonb := d -> 'status';
begin
  assert s ?& array['web_last', 'stealth_last', 'web_ready', 'web_ready_since', 'stealth_ready', 'stealth_ready_since',
                    'scrape_paused', 'rem_paused_at', 'backup', 'deploy'],
    format('status mist sleutels: %s', s);
  assert (s ->> 'web_ready')::int = 0, format('status.web_ready: %s', s);
  assert d ?& array['generated_at', 'core', 'drafts', 'queues', 'apis', 'jobs', 'errors', 'activity', 'updates'],
    'admin_dashboard() mist een bestaande sleutel';
end $$;
reset role;

-- 4. Rechten: de hulpfunctie is niet van buiten aan te roepen; health() blijft voor anon, admin_dashboard() niet
do $$ begin
  assert not has_function_privilege('anon', 'private.leeskanalen()', 'execute'), 'anon mag private.leeskanalen aanroepen';
  assert not has_function_privilege('authenticated', 'private.leeskanalen()', 'execute'), 'authenticated mag private.leeskanalen aanroepen';
  assert not has_function_privilege('service_role', 'private.leeskanalen()', 'execute'), 'service_role mag private.leeskanalen aanroepen';
  assert has_function_privilege('anon', 'public.health()', 'execute'), 'anon mag health() niet meer aanroepen (bewaking)';
  assert not has_function_privilege('anon', 'public.admin_dashboard()', 'execute'), 'anon mag admin_dashboard aanroepen';
  assert (select proconfig from pg_proc where oid = 'private.leeskanalen()'::regprocedure) = array['search_path=""'],
    'leeskanalen heeft geen vaste lege search_path';
end $$;

rollback;
