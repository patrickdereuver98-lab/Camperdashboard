-- Taak 19 (B1): vul de stealth-wachtrij aan tot 200 gepubliceerde plekken zonder prijs of vertrekregel.
-- Grootste kans eerst: nooit door de stealth-lezer gelezen, dan zonder vertrekregel, dan de oudste lezing.
-- Eerst de stand in private.herlees_20261209 (back-up), daarna pas in de wachtrij. De herlees-rem blijft aan:
-- apply_stealth/apply_scrape wissen prijs, seizoen, open hele jaar en vertrekregel nooit stil (voorstel in de inbox).
-- Live uitgevoerd op 9 december 2026 om 06:08 UTC (57 plekken). Na de review veilig herhaalbaar gemaakt: een plek die al
-- in de back-up staat, wordt niet opnieuw gekozen, en de insert noemt zijn kolommen.
begin;
with extra as (
  select p.id
    from public.places p
   where p.status = 'published' and p.merged_into is null and p.website is not null
     and (p.departure is null or p.price_eur is null)
     and not coalesce((p.sources->'stealth'->>'blocked')::boolean, false)
     and not exists (select 1 from private.stealth_queue q where q.place_id = p.id and q.done_at is null)
     and not exists (select 1 from private.herlees_20261209 h where h.place_id = p.id)
   order by (p.sources->'stealth' is null) desc, (p.departure is null) desc,
            (p.sources->'stealth'->>'at')::timestamptz nulls first, p.id
   limit greatest(0, 200 - (select count(*) from private.herlees_20261209 where status = 'published'))
), snap as (
  insert into private.herlees_20261209
    (place_id, reason, queued_at, snap_at, status, has_website, price_eur, price_extras, departure, checkout_until,
     checkin_from, season, open_all_year, times_note, last_scraped_at, stealth_before, parser_before, field_log_max_id)
  select e.id, 'aanvulling', now(), now(), p.status, true,
         p.price_eur, p.price_extras, p.departure, p.checkout_until, p.checkin_from, p.season, p.open_all_year, p.times_note,
         p.last_scraped_at, p.sources->'stealth', p.sources->>'website_parser', (select max(id) from private.field_log)
    from extra e join public.places p on p.id = e.id
  returning place_id
)
insert into private.stealth_queue (place_id, reason)
select place_id, 'kernfeit' from snap
on conflict (place_id) do update
  set reason = excluded.reason, done_at = null, attempts = 0, next_attempt_at = now(), last_error = null
  where private.stealth_queue.done_at is not null;
commit;
select reason, count(*) n, count(*) filter (where status = 'published') publ from private.herlees_20261209 group by 1;
