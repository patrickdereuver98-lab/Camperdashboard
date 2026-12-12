-- web_stuck (kwaliteitscontrole 12 december 2026): de gewone lezer bleef dezelfde plek oppakken zonder ooit af te ronden.
--
-- Gemeten op live, 12 december 2026 22:05 UTC:
-- - Eén plek (Vierdaagsecamping Warmoes, concept) heeft een startpagina van 2,0 MB. Elke lezing ervan eindigt in
--   "CPU Time exceeded" van de edge function pipeline (functielogs 12 december: 14:07, 14:27, 14:47, 16:37, 16:57,
--   17:17, 19:07, 19:27, 19:47, 21:37, 21:57). De worker stopt dan hard, dus apply_scrape wordt nooit aangeroepen en
--   de rij krijgt geen foutmelding en geen done_at.
-- - Na drie pogingen (next_scrape_batch telt attempts bij het oppakken) staat de rij vast: health() meldt web_stuck = 1.
-- - private.enqueue_stale_scrape() (cron scrape-refresh, :07 en :37) sluit zo'n rij na een uur met
--   'Afgebroken zonder resultaat', maar de insert daaronder in dezelfde aanroep ziet de plek meteen weer als oud
--   (last_scraped_at is leeg) en zet de rij terug op attempts = 0 en last_error = null. Zo begon elke 2,5 uur een
--   nieuwe ronde van drie afgebroken lezingen; in private.scrape_queue staat daarom geen enkele rij met
--   'Afgebroken zonder resultaat'.
--
-- Oplossing: een afgebroken rij wordt afgesloten zoals apply_scrape een rij afsluit na drie fouten (p_error, attempts
-- >= 3): places.last_scraped_at = now() en sources.website_error met tijd en reden. Daarmee:
-- - wacht de gewone lezer de normale termijn (14 dagen zonder vertrektijd, anders 30) voor hij het opnieuw probeert;
-- - zet private.enqueue_stealth() de plek met reden 'onleesbaar' (hoogste voorrang) in de wachtrij van de
--   stealth-lezer, die in een echte browser op GitHub draait en niet aan de CPU-grens van de edge function vastzit;
-- - blijft health() de rij tellen als web_stuck zolang hij vastzit (hoogstens ongeveer twee uur: 20 minuten tot
--   next_attempt_at, een uur wachten en tot 30 minuten tot de volgende scrape-refresh), daarna 0.
--
-- Gevolg voor de publicatie: places_before_write rekent de status opnieuw uit, maar alleen last_scraped_at en sources
-- veranderen, net als bij een gewone mislukte lezing via apply_scrape; geen kernveld verandert. Op 12 december geldt
-- dit voor één plek, en die is al concept.
--
-- Achterwaarts compatibel: zelfde naam, argumenten en rechten; alleen de afsluitstap doet meer. De oude pipeline en
-- de cron-opdracht blijven gelijk. Functie verder gelijk aan live (12 december 22:05 UTC vergeleken).

create or replace function private.enqueue_stale_scrape(p_days integer default 30, p_limit integer default 10)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare n int;
begin
  -- Drie keer opgepakt, nooit afgerond (worker gestopt zonder apply_scrape): afsluiten zoals apply_scrape na drie
  -- fouten, zodat de insert hieronder de plek niet meteen opnieuw in de wachtrij zet
  with afgebroken as (
    update private.scrape_queue
       set done_at = now(), last_error = coalesce(last_error, 'Afgebroken zonder resultaat')
     where done_at is null and attempts >= 3 and next_attempt_at < now() - interval '1 hour'
    returning place_id, last_error
  )
  update public.places p
     set last_scraped_at = now(),
         sources = coalesce(p.sources, '{}'::jsonb)
                   || jsonb_build_object('website_error', jsonb_build_object('at', now(), 'error', left(a.last_error, 200)))
    from afgebroken a
   where p.id = a.place_id;

  insert into private.scrape_queue (place_id)
  select id from public.places
   where website is not null
     and merged_into is null
     and (last_scraped_at is null
          or last_scraped_at < now() - make_interval(days => case when departure is null then least(p_days, 14) else p_days end))
     and not (sources ? 'stealth' and not (sources->'stealth' ? 'error'))
     and not exists (select 1 from private.scrape_queue q where q.place_id = places.id and q.done_at is null)
   order by (departure is null) desc, last_scraped_at nulls first
   limit p_limit
  on conflict (place_id) do update set done_at = null, attempts = 0, next_attempt_at = now(), last_error = null
   where private.scrape_queue.done_at is not null;
  get diagnostics n = row_count;
  return n;
end $function$;

revoke all on function private.enqueue_stale_scrape(integer, integer) from public, anon, authenticated, service_role;
