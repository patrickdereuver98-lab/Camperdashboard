-- Taak T4 (backlog 40, B1 vervolg): herlees-portie 2. Plekken met een website maar zonder prijs of vertrekregel die
-- nog niet met parser 47 of hoger gelezen zijn, 200 gepubliceerde plekken in één portie. Parser 47 tot 49 verschillen
-- op de 3.363 bewaarde teksten in 3 plekken (droge proef 9 december), dus een plek die al met 47+ gelezen is, levert
-- bij herlezen nauwelijks iets op; de portie neemt alleen de oudere lezingen (38, 43, 45 of geen parser).
-- Volgorde: al in de stealth-wachtrij (cron stealth-enqueue van 05:23), dan zonder vertrekregel, dan de oudste
-- stealth-lezing. Plekken uit portie 1 (private.herlees_20261209) doen niet mee.
-- Eerst de stand in private.herlees_20261210 (back-up, RLS aan, geen rechten voor anon en authenticated), daarna pas
-- in de wachtrij. De herlees-rem blijft aan: apply_scrape wist prijs, seizoen, open hele jaar en vertrekregel nooit
-- stil (voorstel in de Triage Inbox). Veilig herhaalbaar: een plek die al in de back-up staat, wordt niet opnieuw
-- gekozen. Geen contactvelden in de back-up.
begin;
create table if not exists private.herlees_20261210 (like private.herlees_20261209 including all);
alter table private.herlees_20261210 enable row level security;
revoke all on private.herlees_20261210 from anon, authenticated;

with kandidaat as (
  select p.id,
         exists (select 1 from private.stealth_queue q where q.place_id = p.id and q.done_at is null) as in_wachtrij
    from public.places p
   where p.status = 'published' and p.merged_into is null and p.website is not null
     and (p.departure is null or p.price_eur is null)
     and not coalesce((p.sources->'stealth'->>'blocked')::boolean, false)
     and coalesce(nullif(regexp_replace(coalesce(p.sources->>'website_parser', ''), '\D', '', 'g'), '')::int, 0) < 47
     and not exists (select 1 from private.herlees_20261209 h where h.place_id = p.id)
     and not exists (select 1 from private.herlees_20261210 h where h.place_id = p.id)
   order by 2 desc, (p.departure is null) desc, (p.sources->'stealth'->>'at')::timestamptz nulls first, p.id
   limit greatest(0, 200 - (select count(*) from private.herlees_20261210))
), snap as (
  insert into private.herlees_20261210
    (place_id, reason, queued_at, snap_at, status, has_website, price_eur, price_extras, departure, checkout_until,
     checkin_from, season, open_all_year, times_note, last_scraped_at, stealth_before, parser_before, field_log_max_id)
  select k.id, case when k.in_wachtrij then 'wachtrij' else 'portie' end, now(), now(), p.status, true,
         p.price_eur, p.price_extras, p.departure, p.checkout_until, p.checkin_from, p.season, p.open_all_year,
         p.times_note, p.last_scraped_at, p.sources->'stealth', p.sources->>'website_parser',
         (select max(id) from private.field_log)
    from kandidaat k join public.places p on p.id = k.id
  returning place_id
)
insert into private.stealth_queue (place_id, reason)
select place_id, 'kernfeit' from snap
on conflict (place_id) do update
  set reason = excluded.reason, done_at = null, attempts = 0, next_attempt_at = now(), last_error = null
  where private.stealth_queue.done_at is not null;
commit;
select reason, parser_before, count(*) n, count(*) filter (where departure is null) zonder_vertrek,
       count(*) filter (where price_eur is null) zonder_prijs
  from private.herlees_20261210 group by 1, 2 order by 1, 2;
