-- Vier live tijden die de eigen site tegenspreekt (droge proef parser 49, docs/data/droge-proef-parser-2026-12-09.md).
-- Back-up in private.droge_proef_20261209; terugzetten: update vanuit die tabel op id. EENMALIG uitgevoerd op 9 december
-- 2026; niet opnieuw draaien. Velden komen in sources.beheer zodat een herlezing ze niet overschrijft.
begin;
create table if not exists private.droge_proef_20261209 as
  select id, slug, checkout_until, checkin_from, checkin_until, sources, now() as bewaard_op
  from public.places where slug in ('ardoer-camping-duinoord-burgh-haamstede','domein-groot-besselink-almen',
                                    'mounewetter-witmarsum','weilust-den-burg');
update public.places p set
  checkin_from = case p.slug when 'ardoer-camping-duinoord-burgh-haamstede' then '14:00'
                             when 'mounewetter-witmarsum' then '13:00'
                             when 'domein-groot-besselink-almen' then null else p.checkin_from end,
  checkout_until = case p.slug when 'weilust-den-burg' then '12:00' else p.checkout_until end,
  sources = jsonb_set(coalesce(p.sources,'{}'::jsonb), '{beheer}',
    (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer','[]'::jsonb)
      || case p.slug when 'weilust-den-burg' then '["checkout_until"]'::jsonb else '["checkin_from"]'::jsonb end) x))
where p.slug in ('ardoer-camping-duinoord-burgh-haamstede','domein-groot-besselink-almen','mounewetter-witmarsum','weilust-den-burg');
commit;
