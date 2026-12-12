-- web_stuck (20261212220000_afgebroken_lezing_niet_herhalen): een rij die drie keer is opgepakt en nooit afgerond (de
-- worker stopte zonder apply_scrape) wordt door private.enqueue_stale_scrape() afgesloten zoals apply_scrape na drie
-- fouten, en dezelfde aanroep zet de plek niet meteen opnieuw in de wachtrij. Eén transactie, alles terug met rollback.
\set ON_ERROR_STOP 1
begin;

-- Testplekken vastgezet (status_locked), zodat de publicatieregels ze niet verschuiven
insert into public.places (id, slug, name, lat, lng, status, status_locked, website, sources) values
  -- vast: drie pogingen, de laatste meer dan een uur voorbij, nooit gelezen
  ('00000000-0000-4000-8000-0000000000e1', 'ws-vast', 'WS vast', 52.1, 5.1, 'draft', true, 'https://vast.example.nl/', '{"osm": {}}'),
  -- vast, maar de derde poging is nog geen uur voorbij: nog niet afsluiten
  ('00000000-0000-4000-8000-0000000000e2', 'ws-net', 'WS net', 52.2, 5.2, 'draft', true, 'https://net.example.nl/', '{}'),
  -- nooit gelezen en niet in de wachtrij: hoort er wel in te komen
  ('00000000-0000-4000-8000-0000000000e3', 'ws-nieuw', 'WS nieuw', 52.3, 5.3, 'draft', true, 'https://nieuw.example.nl/', '{}'),
  -- vast met een eigen foutmelding van een eerdere poging: die blijft de reden
  ('00000000-0000-4000-8000-0000000000e4', 'ws-fout', 'WS fout', 52.4, 5.4, 'draft', true, 'https://fout.example.nl/', '{}'),
  -- niet vastgezet en zonder de vereiste velden: de publicatieregels rekenen opnieuw, de plek blijft concept
  ('00000000-0000-4000-8000-0000000000e5', 'ws-los', 'WS los', 52.5, 5.5, 'draft', false, 'https://los.example.nl/', '{}');

-- Alleen de testplekken tellen: de rest van de wachtrij leeg en andere plekken niet oud (in deze transactie)
delete from private.scrape_queue;
update public.places set last_scraped_at = now()
 where website is not null and (last_scraped_at is null or last_scraped_at < now() - interval '14 days')
   and id not in ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000e2',
                  '00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e4',
                  '00000000-0000-4000-8000-0000000000e5');

insert into private.scrape_queue (place_id, attempts, next_attempt_at, done_at, last_error) values
  ('00000000-0000-4000-8000-0000000000e1', 3, now() - interval '70 minutes', null, null),
  ('00000000-0000-4000-8000-0000000000e2', 3, now() - interval '10 minutes', null, null),
  ('00000000-0000-4000-8000-0000000000e4', 3, now() - interval '2 hours', null, 'Site te traag (45 s)'),
  ('00000000-0000-4000-8000-0000000000e5', 3, now() - interval '3 hours', null, null);

do $$ begin
  assert (select status from public.places where id = '00000000-0000-4000-8000-0000000000e5') = 'draft', 'los begint niet als concept';
  assert (public.health() ->> 'web_stuck')::int = 4, format('vooraf vier vast: %s', public.health() ->> 'web_stuck');
end $$;

select private.enqueue_stale_scrape();

do $$
declare
  q record;
  p record;
begin
  -- 1. De vaste rij is afgesloten en niet teruggezet (vroeger: attempts 0 en last_error leeg in dezelfde aanroep)
  select * into q from private.scrape_queue where place_id = '00000000-0000-4000-8000-0000000000e1';
  assert q.done_at is not null and q.attempts = 3 and q.last_error = 'Afgebroken zonder resultaat',
    format('vaste rij weer in de wachtrij gezet: %s', row_to_json(q));
  -- en de plek draagt de fout zoals na drie fouten in apply_scrape; bestaande bronnen blijven staan
  select * into p from public.places where id = '00000000-0000-4000-8000-0000000000e1';
  assert p.last_scraped_at is not null, 'last_scraped_at niet gezet';
  assert p.sources -> 'website_error' ->> 'error' = 'Afgebroken zonder resultaat', format('website_error: %s', p.sources);
  assert p.sources ? 'osm', format('bestaande bron weg: %s', p.sources);
  assert p.status = 'draft', 'status verschoven';

  -- 2. Een eigen foutmelding blijft de reden, ook op de plek
  select * into q from private.scrape_queue where place_id = '00000000-0000-4000-8000-0000000000e4';
  assert q.done_at is not null and q.last_error = 'Site te traag (45 s)', format('fout-rij: %s', row_to_json(q));
  assert (select sources -> 'website_error' ->> 'error' from public.places where id = '00000000-0000-4000-8000-0000000000e4')
         = 'Site te traag (45 s)', 'reden op de plek klopt niet';

  -- Ook zonder status_locked: alleen last_scraped_at en sources veranderen, de status blijft
  select * into p from public.places where id = '00000000-0000-4000-8000-0000000000e5';
  assert p.status = 'draft' and p.sources ? 'website_error' and p.last_scraped_at is not null, format('losse plek: %s %s', p.status, p.sources);

  -- 3. Nog geen uur voorbij: blijft open en vast, de plek blijft ongemoeid
  select * into q from private.scrape_queue where place_id = '00000000-0000-4000-8000-0000000000e2';
  assert q.done_at is null and q.attempts = 3, format('te vroeg afgesloten: %s', row_to_json(q));
  assert (select last_scraped_at is null and sources = '{}'::jsonb from public.places where id = '00000000-0000-4000-8000-0000000000e2'),
    'plek met open rij aangeraakt';

  -- 4. De gewone werking blijft: een nooit gelezen plek komt in de wachtrij, klaar om op te pakken (kan alleen omdat
  --    de test hierboven alle andere oude plekken vers maakte; anders bepalen order by en limit 10 wie erin komt)
  select * into q from private.scrape_queue where place_id = '00000000-0000-4000-8000-0000000000e3';
  assert found and q.done_at is null and q.attempts = 0 and q.next_attempt_at <= now(), 'nieuwe plek niet in de wachtrij';

  -- 5. health(): alleen de rij die nog geen uur voorbij is telt als vast
  assert (public.health() ->> 'web_stuck')::int = 1, format('web_stuck na afsluiten: %s', public.health() ->> 'web_stuck');
end $$;

-- 6. Een tweede aanroep zet de afgesloten plekken ook niet terug (14 dagen rust zonder vertrektijd)
select private.enqueue_stale_scrape();
do $$ begin
  assert (select done_at is not null and attempts = 3 from private.scrape_queue
           where place_id = '00000000-0000-4000-8000-0000000000e1'), 'tweede aanroep zette de plek terug';
end $$;

-- 7. Rechten ongewijzigd: alleen de eigenaar (cron) roept hem aan
do $$ begin
  assert not has_function_privilege('anon', 'private.enqueue_stale_scrape(integer, integer)', 'execute'), 'anon mag hem aanroepen';
  assert not has_function_privilege('authenticated', 'private.enqueue_stale_scrape(integer, integer)', 'execute'), 'authenticated mag hem aanroepen';
  assert not has_function_privilege('service_role', 'private.enqueue_stale_scrape(integer, integer)', 'execute'), 'service_role mag hem aanroepen';
  assert (select proconfig from pg_proc where oid = 'private.enqueue_stale_scrape(integer, integer)'::regprocedure) = array['search_path=""'],
    'geen vaste lege search_path';
end $$;

rollback;
