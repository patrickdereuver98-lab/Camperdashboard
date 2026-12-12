-- Taak T3 (backlog 66, sprintplan B1): herlees-portie 4. 200 gepubliceerde plekken met een website die nog met
-- een parser ouder dan 47 gelezen zijn (in de data op 12 december: 38, 43, 45 en geen; 46 komt niet voor), nu met parser 51 (#324, pipeline 85;
-- kampeertijd bij twee tijden op één pagina, leesfouten in seizoen en vertrek). Eerst zonder prijs of zonder vertrekregel, dan de oudste stealth-lezing.
-- Doen niet mee: portie 1 tot en met 3 en de plekken die sinds 11 december met de hand zijn nagelopen of rechtgezet
-- (wissingen, steekproef 4, correcties portie 3, taak 46 en 46b, T5), zodat een lezing hun werk niet overschrijft.
-- Eerst de stand in private.herlees_20261212 (back-up, RLS aan, geen rechten voor anon en authenticated), daarna pas
-- in de wachtrij. De herlees-rem blijft aan: apply_scrape wist prijs, seizoen, open hele jaar en vertrekregel nooit
-- stil (voorstel in de Triage Inbox). Zoals bij portie 3 krijgen deze 200 een vroegere next_attempt_at, zodat de lezer
-- ze vóór de rest van de wachtrij leest; aan de andere plekken in de wachtrij verandert niets.
-- Een plek die al open in de wachtrij stond, krijgt reason 'kernfeit' en 0 pogingen; de oude reason staat in de
-- back-up alleen als 'wachtrij'. Veilig herhaalbaar: een plek die al in de back-up staat, wordt niet opnieuw gekozen.
-- Geen contactvelden.
begin;
create table if not exists private.herlees_20261212 (like private.herlees_20261209 including all);
alter table private.herlees_20261212 enable row level security;
revoke all on private.herlees_20261212 from anon, authenticated;

with uitgesloten as (
  select place_id as id from private.herlees_20261209
  union select place_id from private.herlees_20261210
  union select place_id from private.herlees_20261211
  union select id from private.wissingen_20261211
  union select id from private.d1_steekproef_20261211
  union select id from private.herlees3_correcties_20261211
  union select id from private.b46_prijs_toeslag_20261212
  union select id from private.b46b_vertrek_20261212
  union select id from private.b46b_vertrektijd_20261212
  union select id from private.t5_twee_tijden_20261212
), kandidaat as (
  select p.id
    from public.places p
   where p.status = 'published' and p.merged_into is null and p.website is not null
     and not coalesce((p.sources->'stealth'->>'blocked')::boolean, false)
     and coalesce(nullif(regexp_replace(coalesce(p.sources->>'website_parser', ''), '\D', '', 'g'), '')::int, 0) < 47
     and not exists (select 1 from uitgesloten u where u.id = p.id)
     and not exists (select 1 from private.herlees_20261212 h where h.place_id = p.id)
   order by (p.price_eur is null or p.departure is null) desc,
            (p.sources->'stealth'->>'at')::timestamptz nulls first, p.id
   limit greatest(0, 200 - (select count(*) from private.herlees_20261212))
), snap as (
  insert into private.herlees_20261212
    (place_id, reason, queued_at, snap_at, status, has_website, price_eur, price_extras, departure, checkout_until,
     checkin_from, season, open_all_year, times_note, last_scraped_at, stealth_before, parser_before, field_log_max_id)
  select k.id,
         case when exists (select 1 from private.stealth_queue q where q.place_id = k.id and q.done_at is null)
              then 'wachtrij' else 'portie' end,
         now(), now(), p.status, true,
         p.price_eur, p.price_extras, p.departure, p.checkout_until, p.checkin_from, p.season, p.open_all_year,
         p.times_note, p.last_scraped_at, p.sources->'stealth', p.sources->>'website_parser',
         (select max(id) from private.field_log)
    from kandidaat k join public.places p on p.id = k.id
  returning place_id
)
insert into private.stealth_queue (place_id, reason, next_attempt_at)
select place_id, 'kernfeit', now() - interval '1 day' from snap
on conflict (place_id) do update
  set reason = excluded.reason, done_at = null, attempts = 0, next_attempt_at = excluded.next_attempt_at,
      last_error = null;
commit;
select reason, coalesce(parser_before, 'geen') parser_before, count(*) n,
       count(*) filter (where departure is null) zonder_vertrek, count(*) filter (where price_eur is null) zonder_prijs
  from private.herlees_20261212 group by 1, 2 order by 1, 2;
