-- Backlog 74 (12 december 2026): Landal- en EuroParcs-plekken nagelopen op de tijd van de kampeerplaats in plaats van de
-- accommodatie. Elke update controleert dat het citaat nog in de bewaarde tekst (private.page_texts) staat en dat de oude
-- waarde er nog staat. Elk aangeraakt veld krijgt een slot in sources.beheer (R61). Back-up: private.b74_landal_20261212.
-- EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set checkin_from = b.checkin_from, checkout_until = b.checkout_until, times_note = b.times_note,
--     sources = b.sources from private.b74_landal_20261212 b where p.id = b.id;
begin;
create table if not exists private.b74_landal_20261212 as
  select id, slug, status, departure, checkin_from, checkout_until, times_note, sources, now() as bewaard_op
  from public.places where slug in ('kustpark-egmond-aan-zee-egmond-aan-zee', 'bospark-t-wolfsven-mierlo');
alter table private.b74_landal_20261212 enable row level security;
revoke all on private.b74_landal_20261212 from anon, authenticated;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'kustpark-egmond-aan-zee-egmond-aan-zee' and p.checkout_until = '10:00'
      and position('Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: kustpark-egmond-aan-zee-egmond-aan-zee'; end if; end $$;
update public.places p set checkin_from = '13:00', checkout_until = '12:00',
  times_note = 'Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken',
  sources = pg_temp.slot(p.sources, array['checkin_from', 'checkout_until', 'times_note'])
where p.slug = 'kustpark-egmond-aan-zee-egmond-aan-zee' and p.checkout_until = '10:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'bospark-t-wolfsven-mierlo' and p.checkout_until = '10:00'
      and position('Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: bospark-t-wolfsven-mierlo'; end if; end $$;
update public.places p set checkin_from = '13:00', checkout_until = '12:00',
  times_note = 'Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken',
  sources = pg_temp.slot(p.sources, array['checkin_from', 'checkout_until', 'times_note'])
where p.slug = 'bospark-t-wolfsven-mierlo' and p.checkout_until = '10:00';

select slug, status, departure, checkin_from::text, checkout_until::text, times_note, departure_check from public.places where slug in ('kustpark-egmond-aan-zee-egmond-aan-zee', 'bospark-t-wolfsven-mierlo') order by slug;
commit;
