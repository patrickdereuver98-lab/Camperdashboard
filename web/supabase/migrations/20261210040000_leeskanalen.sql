-- D2 (sprintplan, LANCERING 1.4, rest van R64): de bewaking ziet een stil leeskanaal binnen uren in plaats van na dagen.
--
-- Twee gaten, gemeten op live op 10 december 2026 (03:05 UTC):
-- 1. `web_last` ("laatste lezing door de gewone lezer") was niet per kanaal. public.apply_stealth() roept
--    public.apply_scrape() aan, en die vinkt ook private.scrape_queue af. Daardoor gaven web_last en stealth_last
--    allebei 2026-12-09 21:48:57.497578, tot op de microseconde, en telden beide wachtrijen 352 lezingen in 24 uur. De
--    gewone lezer las zelf voor het laatst op 8 december 09:37 (305 eigen lezingen in 7 dagen, 1.499 via de
--    stealth-lezer). Valt de gewone lezer uit terwijl de stealth-lezer draait, dan bleef dat onzichtbaar.
-- 2. "Laatste lezing" zegt niets als een kanaal gewoon geen werk heeft (de gewone lezer heeft op 10 december 0 plekken
--    klaarstaan). Het echte teken van een stil kanaal is werk dat klaarstaat en niet wordt opgepakt. De gewone lezer
--    pakt klaarstaand werk elke 15 seconden op (cron `scrape`), de stealth-lezer elk uur zolang GitHub hem start (in
--    de praktijk elke 8 tot 14 uur).
--
-- private.leeskanalen() geeft per kanaal de laatste eigen lezing, het klaarstaande werk (aantal en sinds wanneer, met
-- dezelfde voorwaarde als het oppakken: done_at is null, attempts < 3, next_attempt_at <= now()) en het aantal
-- vastgelopen rijen (done_at is null, attempts >= 3: drie keer opgepakt, nooit afgerond; live 1 in scrape_queue). public.health() en
-- public.admin_dashboard() ('status') nemen die sleutels over; de drempels staan in web/scripts/check-health.mjs en
-- web/src/lib/admin-status.ts.
--
-- Grens (code-review): komt een stealth-rij later opnieuw in de wachtrij (done_at weer leeg), dan telt de oude
-- stealth-lezing in scrape_queue weer als web_last. Die is dan minstens zo oud als de herhaaltermijn, dus ze verbergt
-- geen stilte van uren; een eigen kolom per lezer is pas nodig als dat ooit schuurt.
--
-- Achterwaarts compatibel: alleen extra sleutels, web_last wordt preciezer (nooit later dan voorheen). De oude site en
-- de oude check-health.mjs lezen de nieuwe sleutels niet en werken door. Beide functies zijn gelijk aan live (10
-- december 03:10 UTC vergeleken met 20261203200000 en 20261208230000) op de wijzigingen hierboven na.

create or replace function private.leeskanalen()
returns jsonb
language sql
stable
set search_path to ''
as $$
  select jsonb_build_object(
    -- Laatste geslaagde lezing van de gewone lezer zelf: niet de lezingen die apply_stealth via apply_scrape afvinkt
    -- (die zetten done_at in beide wachtrijen op dezelfde now() in één transactie)
    'web_last', (select max(q.done_at) from private.scrape_queue q
                  where q.last_error is null and q.done_at is not null
                    and not exists (select 1 from private.stealth_queue s
                                     where s.place_id = q.place_id and s.done_at = q.done_at)),
    'stealth_last', (select max(done_at) from private.stealth_queue where last_error is null),
    -- Werk dat klaarstaat (zelfde voorwaarde als cron scrape en public.next_stealth_batch) en sinds wanneer
    'web_ready', w.n,
    'web_ready_since', w.since,
    'stealth_ready', s.n,
    'stealth_ready_since', s.since,
    -- Vastgelopen: drie keer opgepakt (attempts telt bij het oppakken) maar nooit afgerond en zonder foutmelding.
    -- Wordt niet meer opgepakt en telt dus niet als klaar; apart geteld zodat het niet stil wegvalt (database-review)
    'web_stuck', w.stuck,
    'stealth_stuck', s.stuck)
  from (select count(*) filter (where attempts < 3 and next_attempt_at <= now()) as n,
               min(next_attempt_at) filter (where attempts < 3 and next_attempt_at <= now()) as since,
               count(*) filter (where attempts >= 3) as stuck
          from private.scrape_queue where done_at is null) w,
       (select count(*) filter (where attempts < 3 and next_attempt_at <= now()) as n,
               min(next_attempt_at) filter (where attempts < 3 and next_attempt_at <= now()) as since,
               count(*) filter (where attempts >= 3) as stuck
          from private.stealth_queue where done_at is null) s;
$$;

revoke all on function private.leeskanalen() from public, anon, authenticated;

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
    -- R64: per kanaal (web_last, stealth_last en het wachtende werk komen sinds D2 uit private.leeskanalen(), onderaan)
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
  ) || private.leeskanalen()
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

create or replace function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  out jsonb;
begin
  if not public.is_admin() then raise exception 'Geen toegang' using errcode = '42501'; end if;

  select jsonb_build_object(
    'generated_at', now(),

    -- Kernbelofte: vertrekregel, zonder vaste vertrektijd en prijs, op gepubliceerde plekken (doel 90%, PRD)
    'core', (select jsonb_build_object(
        'published', count(*),
        'departure', count(*) filter (where departure is not null),
        'free', count(*) filter (where departure in ('vrij', 'per24')),
        'price', count(*) filter (where price_eur is not null),
        'goal', 0.9)
      from public.places where status = 'published' and merged_into is null),
    'drafts', (select count(*) from public.places where status = 'draft' and merged_into is null),

    -- Werkvoorraad: aantal en de oudste per wachtrij
    'queues', jsonb_build_array(
      (select jsonb_build_object('key', 'triage', 'count', count(*), 'oldest', min(created_at))
         from public.updates_queue where status = 'pending'),
      (select jsonb_build_object('key', 'vertrektijden', 'count', count(*), 'oldest', min(updated_at))
         from public.places where departure in ('vrij', 'per24') and departure_check is null and status <> 'hidden' and merged_into is null),
      (select jsonb_build_object('key', 'inzendingen', 'count', count(*), 'oldest', min(created_at))
         from public.submissions where status = 'nieuw'),
      (select jsonb_build_object('key', 'support', 'count', count(*), 'oldest', min(created_at))
         from public.tickets where status in ('open', 'in-behandeling', 'wacht-op-klant')),
      (select jsonb_build_object('key', 'reviews', 'count', count(*), 'oldest', min(created_at))
         from public.reviews where status = 'pending'),
      (select jsonb_build_object('key', 'fotos', 'count', count(*), 'oldest', min(created_at))
         from public.place_photos where status = 'pending'),
      (select jsonb_build_object('key', 'kandidaten', 'count', count(*), 'oldest', min(created_at))
         from public.discovery_candidates where status = 'nieuw')),
    'triage_sources', (select coalesce(jsonb_object_agg(source, n), '{}') from (
        select source, count(*) n from public.updates_queue where status = 'pending' group by source) s),

    -- Binnenkomend: de nieuwste open items over alle wachtrijen
    'incoming', (select coalesce(jsonb_agg(i order by i ->> 'at' desc), '[]') from (
        (select jsonb_build_object('kind', 'triage', 'at', u.created_at, 'title', p.name, 'detail', u.field_changed, 'source', u.source) i
           from public.updates_queue u join public.places p on p.id = u.place_id
          where u.status = 'pending' order by u.created_at desc limit 8)
        union all
        (select jsonb_build_object('kind', 'inzendingen', 'at', s.created_at, 'title', coalesce(p.name, s.payload ->> 'naam', 'Nieuwe plek'), 'detail', s.kind, 'source', 'bezoeker')
           from public.submissions s left join public.places p on p.id = s.place_id
          where s.status = 'nieuw' order by s.created_at desc limit 8)
        union all
        (select jsonb_build_object('kind', 'support', 'at', t.updated_at, 'title', t.subject, 'detail', t.status, 'source', 'support')
           from public.tickets t where t.status in ('open', 'in-behandeling', 'wacht-op-klant') order by t.updated_at desc limit 8)
        union all
        (select jsonb_build_object('kind', 'reviews', 'at', r.created_at, 'title', p.name, 'detail', r.rating::text, 'source', 'bezoeker')
           from public.reviews r join public.places p on p.id = r.place_id
          where r.status = 'pending' order by r.created_at desc limit 8)
      ) x),

    -- API's: de laatste afgeronde meting per bron (ops_probe, elke 10 minuten) en de mislukte van 24 uur
    'apis', (select coalesce(jsonb_agg(a order by a ->> 'source'), '[]') from (
        select jsonb_build_object(
                 'source', l.source, 'status', l.status, 'at', l.ts, 'http', l.http_status, 'ms', l.duration_ms, 'message', l.message,
                 'failed_24h', (select count(*) from public.admin_logs f where f.kind = 'api' and f.source = l.source and f.status = 'failed' and f.ts > now() - interval '24 hours'),
                 'total_24h', (select count(*) from public.admin_logs f where f.kind = 'api' and f.source = l.source and f.status <> 'pending' and f.ts > now() - interval '24 hours')) a
          from (select distinct on (source) * from public.admin_logs
                 where kind = 'api' and status <> 'pending' order by source, ts desc) l) x),

    -- Geplande taken (pg_cron): aan of uit, laatste run en mislukte runs van 24 uur
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object(
                 'name', j.jobname, 'active', j.active, 'schedule', j.schedule,
                 'last', d.last_start, 'last_status', d.last_status, 'failed_24h', coalesce(d.failed, 0)) order by j.jobname), '[]')
       from cron.job j
       left join lateral (
         select max(r.start_time) last_start,
                (array_agg(r.status order by r.start_time desc))[1] last_status,
                count(*) filter (where r.status = 'failed' and r.start_time > now() - interval '24 hours') failed
           from cron.job_run_details r where r.jobid = j.jobid and r.start_time > now() - interval '7 days') d on true),

    -- Fouten en waarschuwingen van de laatste 24 uur, per bron, met de nieuwste meldingen
    'errors', (select jsonb_build_object(
        'by_source', (select coalesce(jsonb_agg(jsonb_build_object('source', source, 'level', level, 'count', n) order by n desc), '[]')
                        from (select source, level, count(*) n from public.app_logs
                               where ts > now() - interval '24 hours' and level in ('error', 'warn') group by 1, 2) e),
        'latest', (select coalesce(jsonb_agg(jsonb_build_object('at', ts, 'level', level, 'source', source, 'message', left(message, 220)) order by ts desc), '[]')
                     from (select * from public.app_logs where ts > now() - interval '24 hours' and level in ('error', 'warn')
                            order by ts desc limit 6) e))),

    -- Recente besluiten van beheer
    'decided_24h', (select jsonb_build_object(
        'approved', count(*) filter (where status = 'approved'),
        'rejected', count(*) filter (where status = 'rejected'))
      from public.updates_queue where decided_at > now() - interval '24 hours'),
    -- Alleen besluiten, niet de automatische regels van de tabeltrigger (action update/insert/delete)
    'activity', (select coalesce(jsonb_agg(jsonb_build_object(
                    'at', a.ts, 'action', a.action, 'entity', a.entity, 'who', a.actor_email, 'place', p.name,
                    'field', a.details ->> 'veld', 'note', left(a.details ->> 'notitie', 160)) order by a.ts desc), '[]')
       from (select * from public.audit_log where action not in ('update', 'insert', 'delete') order by ts desc limit 60) a
       left join public.places p on p.id::text = a.entity_id),

    -- A2 (sprintplan 8 december): statusbalk bovenin. Per leeskanaal de laatste lezing en het wachtende werk
    -- (private.leeskanalen(), D2, gelijk aan public.health()), of de scraper uit staat en sinds wanneer de herlees-rem
    -- hem pauzeerde, en de laatste melding van een back-up en een deploy in admin_logs. Back-up en deploy schrijven daar
    -- nog niet zelf (workflow, wacht op Patrick): dan null.
    'status', private.leeskanalen() || jsonb_build_object(
      'scrape_paused', not exists (select 1 from cron.job where jobname in ('scrape', 'scrape-refresh') and active),
      'rem_paused_at', (select max(ts) from public.app_logs where source = 'herlees-rem'),
      'backup', (select jsonb_build_object('at', ts, 'status', status, 'message', left(message, 200))
                   from public.admin_logs where kind = 'backup' and status <> 'pending' order by ts desc limit 1),
      'deploy', (select jsonb_build_object('at', ts, 'status', status, 'message', left(message, 200))
                   from public.admin_logs where kind = 'deploy' and status <> 'pending' order by ts desc limit 1)),

    -- Updates van de app (Dependabot-radar) die nog open staan
    'updates', (select coalesce(jsonb_agg(jsonb_build_object(
                   'package', package_name, 'from', version_from, 'to', version_to, 'type', update_type,
                   'status', status, 'advice', left(ai_advice, 200), 'pr', pr_number, 'url', pr_url, 'at', created_at) order by created_at desc), '[]')
       from (select * from public.dependency_updates where status not in ('merged', 'closed', 'done', 'ignored')
              order by created_at desc limit 10) u)
  ) into out;
  return out;
end $$;

revoke all on function public.admin_dashboard() from public, anon, authenticated, service_role;
grant execute on function public.admin_dashboard() to authenticated;
grant execute on function public.admin_dashboard() to service_role;
