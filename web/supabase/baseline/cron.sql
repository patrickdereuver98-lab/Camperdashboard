-- Cron-taken van live op 2026-12-08 (zonder geheimen: de opdrachten lezen sleutels uit private.secrets).
-- Sinds 8 december staan dezelfde taken ook in de migratie 20261208100000_cron_gelijk_aan_live.sql: bij een nieuw project
-- is dit bestand niet meer nodig. Het blijft als leesbaar overzicht en voor een herstel zonder migraties.
-- Verversen vanaf live: web/scripts/baseline/cron-live.sh. Niet in een testdatabase laten lopen.
select cron.schedule('ai-lezer', '* * * * *', 'select private.call_pipeline(''{"action":"ai","n":20,"background":true}''::jsonb) where exists (select 1 from private.page_texts t where t.ai_hash is distinct from t.hash and t.ai_tries < 3 and (t.ai_at is null or t.ai_at < now() - interval ''1 hour''))');
select cron.schedule('ai-tekst', '* * * * *', 'select private.call_pipeline(''{"action":"ai_text","n":10,"background":true}''::jsonb) where exists (select 1 from private.text_candidates())');
select cron.schedule('bekendmakingen', '47 4 * * 1', 'select private.call_pipeline(''{"action":"bekendmakingen","background":true}''::jsonb)');
select cron.schedule('crowd-retention', '17 3 * * *', 'delete from public.crowd_reports where created_at < now() - interval ''30 days''');
select cron.schedule('departure-recheck', '41 3 * * *', '
  update public.places set departure_check = null, departure_checked_at = null, departure_checked_by = null
  where departure_check is not null and departure_checked_at < now() - interval ''1 year''
');
select cron.schedule('discover', '*/10 * * * *', 'select private.call_discover(6) where exists (select 1 from public.places p where p.website is null and p.status in (''draft'',''published'') and coalesce(p.name_is_generic,false) = false and p.name is not null and not (coalesce(p.sources,''{}''::jsonb) ? ''discovery''))');
select cron.schedule('google-reviews-retention', '43 3 * * *', 'delete from private.place_google_reviews
     where published_at is null and fetched_at < now() - interval ''30 days''
        or published_at < now() - interval ''24 months''');
select cron.schedule('handmatig-markeren', '23 6 * * *', 'select private.markeer_handmatig()');
select cron.schedule('herlees-rem', '19 * * * *', 'select private.reread_guard()');
select cron.schedule('marketing-opruimen', '41 3 * * *', 'select private.marketing_cleanup()');
select cron.schedule('onbereikbaar-opruimen', '13 6 * * *', 'select private.verwijder_onbereikbare_plekken(false)');
select cron.schedule('ops-probe', '*/10 * * * *', 'select private.ops_probe()');
select cron.schedule('osm-collect', '*/5 * * * *', 'select private.collect_osm() where exists (select 1 from public.osm_regions where places_req is not null or points_req is not null)');
select cron.schedule('osm-regions', '*/3 * * * *', 'select private.next_osm_region()');
select cron.schedule('osm-staging', '*/5 * * * *', 'select public.process_osm_staging(300) where exists (select 1 from public.osm_staging where processed_at is null)');
select cron.schedule('outreach-retention', '33 3 * * *', 'delete from private.outreach_log where claimed_at < now() - interval ''24 months''');
select cron.schedule('owner-replies-retention', '23 3 * * *', 'delete from public.owner_replies where received_at < now() - interval ''12 months''');
select cron.schedule('pdok-adres', '*/10 * * * *', 'select private.call_pipeline(''{"action":"adres","n":40,"background":true}''::jsonb) where exists (select 1 from public.places where merged_into is null and (street is null or postcode is null) and not (coalesce(sources, ''{}''::jsonb) ? ''pdok''))');
select cron.schedule('plekgeschiedenis-opschonen', '29 3 * * *', 'select private.place_history_prune()');
select cron.schedule('plekken-dagstand', '50 21 * * *', 'select private.plekken_dagstand_meten()');
select cron.schedule('retention', '17 3 * * *', 'select private.apply_retention()');
select cron.schedule('review-lezer', '*/10 * * * *', 'select private.call_pipeline(''{"action":"reviews","n":5,"background":true}''::jsonb) where exists (select 1 from private.place_google_reviews r where r.analysed_at is null)');
select cron.schedule('scrape', '15 seconds', 'select private.call_pipeline(''{"action":"scrape","n":8,"background":true}''::jsonb) from generate_series(1, 10) where exists (select 1 from private.scrape_queue where done_at is null and next_attempt_at <= now() and attempts < 3)');
select cron.schedule('scrape-enqueue', '*/30 * * * *', 'select public.enqueue_scrape(true)');
select cron.schedule('scrape-refresh', '7,37 * * * *', 'select private.enqueue_stale_scrape()');
select cron.schedule('servicepunten-opruimen', '41 3 * * *', 'delete from public.service_points where updated_at < now() - interval ''30 days''');
select cron.schedule('stealth-enqueue', '23 5 * * *', 'select private.enqueue_stealth(30, 300)');
select cron.schedule('veldlog-opschonen', '29 3 * * *', 'delete from private.field_log where at < now() - interval ''180 days''');
