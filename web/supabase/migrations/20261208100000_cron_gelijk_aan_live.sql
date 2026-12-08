-- Crons als migratie (C.2, review november 2026 R67): alle cron-taken van live op 8 december 2026.
--
-- Tot nu toe kwam een deel van de cron-taken alleen uit baseline/cron.sql (met het oude ritme: `discover` elke minuut) en
-- een deel uit losse migraties. Een herbouw gaf daardoor een ander cron-rooster dan live. Deze migratie zet elke taak
-- die live draait op dezelfde naam, hetzelfde ritme en dezelfde opdracht: ontbreekt ze, dan wordt ze gemaakt; wijkt ze af,
-- dan wordt ze gelijkgetrokken; staat ze al goed, dan gebeurt er niets. Op live is dit dus een no-op (achterwaarts
-- compatibel, geen jobid verandert). De opdrachten lezen sleutels uit private.secrets; er staan geen geheimen in.
-- De aan/uit-stand (`active`) blijft ongemoeid: de herlees-rem (reread_guard) mag taken pauzeren en een migratie heft dat niet op.
-- De herbouwtest (web/supabase/tests/herbouw.sh) vergelijkt het resultaat met baseline/cron-live.txt.
-- Een nieuwe of gewijzigde cron-taak: voeg haar hier of in een nieuwe migratie toe en ververs baseline/cron-live.txt met
-- web/scripts/baseline/cron-live.sh.
do $cronmigratie$
declare
  j record;
  v_id bigint;
begin
  for j in select * from (values
    ('ai-lezer', '* * * * *',
     $cron$select private.call_pipeline('{"action":"ai","n":20,"background":true}'::jsonb) where exists (select 1 from private.page_texts t where t.ai_hash is distinct from t.hash and t.ai_tries < 3 and (t.ai_at is null or t.ai_at < now() - interval '1 hour'))$cron$),
    ('ai-tekst', '* * * * *',
     $cron$select private.call_pipeline('{"action":"ai_text","n":10,"background":true}'::jsonb) where exists (select 1 from private.text_candidates())$cron$),
    ('bekendmakingen', '47 4 * * 1',
     $cron$select private.call_pipeline('{"action":"bekendmakingen","background":true}'::jsonb)$cron$),
    ('crowd-retention', '17 3 * * *',
     $cron$delete from public.crowd_reports where created_at < now() - interval '30 days'$cron$),
    ('departure-recheck', '41 3 * * *',
     $cron$
  update public.places set departure_check = null, departure_checked_at = null, departure_checked_by = null
  where departure_check is not null and departure_checked_at < now() - interval '1 year'
$cron$),
    ('discover', '*/10 * * * *',
     $cron$select private.call_discover(6) where exists (select 1 from public.places p where p.website is null and p.status in ('draft','published') and coalesce(p.name_is_generic,false) = false and p.name is not null and not (coalesce(p.sources,'{}'::jsonb) ? 'discovery'))$cron$),
    ('google-reviews-retention', '43 3 * * *',
     $cron$delete from private.place_google_reviews
     where published_at is null and fetched_at < now() - interval '30 days'
        or published_at < now() - interval '24 months'$cron$),
    ('handmatig-markeren', '23 6 * * *',
     $cron$select private.markeer_handmatig()$cron$),
    ('herlees-rem', '19 * * * *',
     $cron$select private.reread_guard()$cron$),
    ('marketing-opruimen', '41 3 * * *',
     $cron$select private.marketing_cleanup()$cron$),
    ('onbereikbaar-opruimen', '13 6 * * *',
     $cron$select private.verwijder_onbereikbare_plekken(false)$cron$),
    ('ops-probe', '*/10 * * * *',
     $cron$select private.ops_probe()$cron$),
    ('osm-collect', '*/5 * * * *',
     $cron$select private.collect_osm() where exists (select 1 from public.osm_regions where places_req is not null or points_req is not null)$cron$),
    ('osm-regions', '*/3 * * * *',
     $cron$select private.next_osm_region()$cron$),
    ('osm-staging', '*/5 * * * *',
     $cron$select public.process_osm_staging(300) where exists (select 1 from public.osm_staging where processed_at is null)$cron$),
    ('outreach-retention', '33 3 * * *',
     $cron$delete from private.outreach_log where claimed_at < now() - interval '24 months'$cron$),
    ('owner-replies-retention', '23 3 * * *',
     $cron$delete from public.owner_replies where received_at < now() - interval '12 months'$cron$),
    ('pdok-adres', '*/10 * * * *',
     $cron$select private.call_pipeline('{"action":"adres","n":40,"background":true}'::jsonb) where exists (select 1 from public.places where merged_into is null and (street is null or postcode is null) and not (coalesce(sources, '{}'::jsonb) ? 'pdok'))$cron$),
    ('plekgeschiedenis-opschonen', '29 3 * * *',
     $cron$select private.place_history_prune()$cron$),
    ('retention', '17 3 * * *',
     $cron$select private.apply_retention()$cron$),
    ('review-lezer', '*/10 * * * *',
     $cron$select private.call_pipeline('{"action":"reviews","n":5,"background":true}'::jsonb) where exists (select 1 from private.place_google_reviews r where r.analysed_at is null)$cron$),
    ('scrape', '15 seconds',
     $cron$select private.call_pipeline('{"action":"scrape","n":8,"background":true}'::jsonb) from generate_series(1, 10) where exists (select 1 from private.scrape_queue where done_at is null and next_attempt_at <= now() and attempts < 3)$cron$),
    ('scrape-enqueue', '*/30 * * * *',
     $cron$select public.enqueue_scrape(true)$cron$),
    ('scrape-refresh', '7,37 * * * *',
     $cron$select private.enqueue_stale_scrape()$cron$),
    ('servicepunten-opruimen', '41 3 * * *',
     $cron$delete from public.service_points where updated_at < now() - interval '30 days'$cron$),
    ('stealth-enqueue', '23 5 * * *',
     $cron$select private.enqueue_stealth(30, 300)$cron$),
    ('veldlog-opschonen', '29 3 * * *',
     $cron$delete from private.field_log where at < now() - interval '180 days'$cron$)
  ) as t(name, schedule, command)
  loop
    select jobid into v_id from cron.job where jobname = j.name;
    if v_id is null then
      perform cron.schedule(j.name, j.schedule, j.command);
    elsif exists (select 1 from cron.job where jobid = v_id and (schedule is distinct from j.schedule or command is distinct from j.command)) then
      perform cron.alter_job(v_id, schedule := j.schedule, command := j.command);
    end if;
  end loop;
  -- Taken die live niet (meer) bestaan en alleen door een oudere stap zijn gemaakt:
  perform cron.unschedule(jobname) from cron.job where jobname = 'retention-cron-log';
end
$cronmigratie$;
