-- T3 (backlog 85, 13 december 2026): twee gepubliceerde plekken met een website vol casinospam. Het veld website wordt leeg
-- gezet en krijgt een slot in sources.beheer (R61), zodat de lezer het niet terugzet. Back-up: private.t3_casino_20261213.
-- EENMALIG uitgevoerd op 13 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set website = b.website, sources = b.sources from private.t3_casino_20261213 b where p.id = b.id;
begin;
create table if not exists private.t3_casino_20261213 as
  select id, slug, status, website, sources, now() as bewaard_op
  from public.places where slug in ('slutkeboer-tubbergen', 'landgoedcamping-de-lathmer-wilp');
alter table private.t3_casino_20261213 enable row level security;
revoke all on private.t3_casino_20261213 from anon, authenticated;
update public.places p set website = null,
  sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb)) x union select 'website') y))
where p.slug in ('slutkeboer-tubbergen', 'landgoedcamping-de-lathmer-wilp') and p.website is not null;
select slug, status, website, sources->'beheer' as beheer from public.places
 where slug in ('slutkeboer-tubbergen', 'landgoedcamping-de-lathmer-wilp') order by slug;
commit;
