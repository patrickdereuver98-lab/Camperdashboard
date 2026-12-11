-- Taak T6 (backlog 55, B1 vervolg): herlees-portie 3. 200 gepubliceerde plekken met een website die nog met parser 45
-- of ouder gelezen zijn, nu met parser 50 (kampeertijd bij twee vertrektijden, #290) en de stealth-pagina's met de
-- vertrekzin (#296, pipeline 84). Eerst zonder prijs of zonder vertrekregel, dan de oudste stealth-lezing.
-- Plekken uit portie 1 en 2 (private.herlees_20261209, _20261210) doen niet mee.
-- Eerst de stand in private.herlees_20261211 (back-up, RLS aan, geen rechten voor anon en authenticated), daarna pas
-- in de wachtrij. De herlees-rem blijft aan: apply_scrape wist prijs, seizoen, open hele jaar en vertrekregel nooit
-- stil (voorstel in de Triage Inbox). Anders dan bij portie 2 krijgen deze 200 een vroegere next_attempt_at, zodat
-- de lezer ze vóór de 299 plekken van de cron stealth-enqueue (05:23) leest; aan die 299 verandert niets.
-- Een plek die al open in de wachtrij stond, krijgt reason 'kernfeit' en 0 pogingen; de oude reason staat niet in de
-- back-up (alleen 'wachtrij'), dus terugzetten van de wachtrij kan alleen bij benadering. Veilig herhaalbaar: een plek die al in de back-up staat, wordt niet opnieuw gekozen. Geen contactvelden.
begin;
create table if not exists private.herlees_20261211 (like private.herlees_20261209 including all);
alter table private.herlees_20261211 enable row level security;
revoke all on private.herlees_20261211 from anon, authenticated;

with kandidaat as (
  select p.id
    from public.places p
   where p.status = 'published' and p.merged_into is null and p.website is not null
     and (p.departure is null or p.price_eur is null)
     and not coalesce((p.sources->'stealth'->>'blocked')::boolean, false)
     and coalesce(nullif(regexp_replace(coalesce(p.sources->>'website_parser', ''), '\D', '', 'g'), '')::int, 0) < 47
     and not exists (select 1 from private.herlees_20261209 h where h.place_id = p.id)
     and not exists (select 1 from private.herlees_20261210 h where h.place_id = p.id)
     and not exists (select 1 from private.herlees_20261211 h where h.place_id = p.id)
   order by (p.sources->>'website_parser' in ('43', '45')) desc, (p.departure is null) desc,
            (p.sources->'stealth'->>'at')::timestamptz nulls first, p.id
   limit greatest(0, 200 - (select count(*) from private.herlees_20261211))
), snap as (
  insert into private.herlees_20261211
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
select reason, parser_before, count(*) n, count(*) filter (where departure is null) zonder_vertrek,
       count(*) filter (where price_eur is null) zonder_prijs
  from private.herlees_20261211 group by 1, 2 order by 1, 2;
