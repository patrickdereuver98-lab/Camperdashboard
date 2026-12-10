-- A7 (admin-redesign, backlog 26): de Groei-zone op de beheer-startpagina, met deze periode naast de vorige.
--
--   public.admin_groei(p_days)   alleen beheerders (is_admin, met tweestap): bezoeken, paginaweergaven, zoekopdrachten,
--                                doorkliks naar website en telefoon (R45) en geopende routes over de laatste p_days dagen
--                                en over de p_days dagen daarvoor, plus de eerste opgeslagen meting zodat de pagina geen
--                                vergelijking toont met een periode die (deels) niet gemeten is.
--
-- Alleen bestaande bronnen: public.events (alleen bezoekers die statistieken toestonden) en public.consent_log, met
-- dezelfde tellingen als public.admin_stats (private.is_contact_click en private.is_route_open). Geen nieuwe tracking.
-- Bezoeken = verschillende session_id per venster, net als admin_stats; een bezoek over de grens telt in beide vensters.
-- Vensters: vorige = [van, grens), nu = [grens, now()]. Een event met een tijd in de toekomst (klok van de bezoeker)
-- telt hier niet mee, in admin_stats wel; dat verschil is verwaarloosbaar.
-- Achterwaarts compatibel: alleen een nieuwe functie, niets bestaands verandert.

create or replace function public.admin_groei(p_days integer default 7)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 180));
  tot timestamptz := now();
  grens timestamptz := tot - make_interval(days => d);
  van timestamptz := tot - make_interval(days => 2 * d);
begin
  if not public.is_admin() then raise exception 'Geen toegang' using errcode = '42501'; end if;

  return (
    select jsonb_build_object(
      'generated_at', tot,
      'dagen', d,
      'grens', grens,
      'van', van,
      -- De oudste opgeslagen meting (events worden na 13 maanden gewist); goedkoop via events_ts_idx
      'eerste_meting', (select min(x.ts) from public.events x),
      'nu', jsonb_build_object(
        'bezoeken', count(distinct e.session_id) filter (where e.ts >= grens),
        'weergaven', count(*) filter (where e.ts >= grens and e.name = 'page_view'),
        'zoekopdrachten', count(*) filter (where e.ts >= grens and e.name = 'search'),
        'websites', count(*) filter (where e.ts >= grens and private.is_contact_click(e) and e.props ->> 'soort' = 'website'),
        'gebeld', count(*) filter (where e.ts >= grens and private.is_contact_click(e) and e.props ->> 'soort' = 'telefoon'),
        'routes', count(*) filter (where e.ts >= grens and private.is_route_open(e))),
      'vorige', jsonb_build_object(
        'bezoeken', count(distinct e.session_id) filter (where e.ts < grens),
        'weergaven', count(*) filter (where e.ts < grens and e.name = 'page_view'),
        'zoekopdrachten', count(*) filter (where e.ts < grens and e.name = 'search'),
        'websites', count(*) filter (where e.ts < grens and private.is_contact_click(e) and e.props ->> 'soort' = 'website'),
        'gebeld', count(*) filter (where e.ts < grens and private.is_contact_click(e) and e.props ->> 'soort' = 'telefoon'),
        'routes', count(*) filter (where e.ts < grens and private.is_route_open(e))),
      -- Keuzes in de cookiebalk in deze periode (laatste keuze per bezoeker), zodat het getal bezoeken uitleg heeft
      'toestemming', (select jsonb_build_object('keuzes', count(*), 'statistieken', count(*) filter (where c.analytics))
          from (select distinct on (consent_id) consent_id, analytics from public.consent_log
                 where ts >= grens and ts <= tot order by consent_id, ts desc) c)
    )
    from public.events e
    where e.ts >= van and e.ts <= tot
  );
end $$;
revoke all on function public.admin_groei(integer) from public, anon, authenticated, service_role;
grant execute on function public.admin_groei(integer) to authenticated;
grant execute on function public.admin_groei(integer) to service_role;

comment on function public.admin_groei(integer) is
  'A7: Groei-zone van de beheer-startpagina. Bezoek, zoekopdrachten, doorkliks en routes over p_days dagen en de periode daarvoor, alleen uit public.events en public.consent_log. Alleen beheerders.';
