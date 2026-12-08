-- Bewaking (README 155): health() meldt of de scrape-taken uitstaan en wanneer de herlees-rem voor het laatst
-- pauzeerde. scripts/check-health.mjs maakt van een oude scrape dan een waarschuwing in plaats van een fout, zolang de
-- rem de pauze verklaart. Staan de taken uit zonder rem, of draaien ze maar komt er niets binnen, dan blijft het een fout.
CREATE OR REPLACE FUNCTION public.health()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'ts', now(),
    'published', p.published,
    'with_departure', p.with_departure,
    'with_price', p.with_price,
    'last_scrape', p.last_scrape,
    'net_calls_24h', n.total,
    'net_failed_24h', n.failed,
    'app_errors_24h', (select count(*) from public.app_logs where level = 'error' and ts > now() - interval '24 hours'),
    'db_bytes', pg_database_size(current_database()),
    -- R64: per kanaal
    'web_last', (select max(done_at) from private.scrape_queue where last_error is null),
    'stealth_last', (select max(done_at) from private.stealth_queue where last_error is null),
    'scrape_open', (select count(*) from private.scrape_queue where done_at is null),
    'stealth_open', (select count(*) from private.stealth_queue where done_at is null),
    'stealth_oldest_open', (select min(created_at) from private.stealth_queue where done_at is null),
    'core_changed_24h', (select count(*) from private.field_log where at > now() - interval '24 hours'),
    'core_wiped_24h', (select count(*) from private.field_log
                        where at > now() - interval '24 hours' and (new_value is null or new_value = 'null'::jsonb)
                          and old_value is not null and old_value <> 'null'::jsonb),
    -- Nieuw (dataplan november 2026): wachtende voorstellen en de oudste daarvan
    'updates_pending', (select count(*) from public.updates_queue where status = 'pending'),
    'updates_pending_7d', (select count(*) from public.updates_queue where status = 'pending' and created_at < now() - interval '7 days'),
    'vast_zonder_tijd', (select count(*) from public.places where (departure = 'vast') <> (checkout_until is not null)),
    -- README 155: staat de scraper uit, en zette de herlees-rem hem uit? Dan meldt de bewaking een waarschuwing
    'scrape_paused', not exists (select 1 from cron.job where jobname in ('scrape', 'scrape-refresh') and active),
    'rem_paused_at', (select max(ts) from public.app_logs where source = 'herlees-rem')
  )
  from (select count(*) filter (where status = 'published') as published,
               count(*) filter (where status = 'published' and departure is not null) as with_departure,
               count(*) filter (where status = 'published' and price_eur is not null) as with_price,
               max(last_scraped_at) as last_scrape
          from public.places) p,
       (select count(*) as total,
               count(*) filter (where r.timed_out or r.error_msg is not null or r.status_code >= 500) as failed
          from net._http_response r
         where r.created > now() - interval '24 hours'
           and not exists (select 1 from public.admin_logs l where l.kind = 'api' and l.request_id = r.id)) n;
$function$;

revoke all on function public.health() from public;
grant execute on function public.health() to anon, authenticated, service_role;
