-- T5 (backlog 88, 13 december 2026): twee gepubliceerde plekken met een opgeslagen website die de lezer niet kon lezen.
-- Het veld website wordt vervangen door het werkende adres van de eigen site en krijgt een slot in sources.beheer (R61).
-- Back-up: private.t5_website_20261213. EENMALIG uitgevoerd op 13 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set website = b.website, sources = b.sources from private.t5_website_20261213 b where p.id = b.id;
begin;
create table if not exists private.t5_website_20261213 as
  select id, slug, status, website, sources, now() as bewaard_op
  from public.places where slug in ('voscheheugte-mantinge', 'erve-vleerbosch-tubbergen');
alter table private.t5_website_20261213 enable row level security;
revoke all on private.t5_website_20261213 from anon, authenticated;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;
update public.places p set website = 'https://www.voscheheugte.nl/kamperen', sources = pg_temp.slot(p.sources, array['website'])
 where p.slug = 'voscheheugte-mantinge' and p.website = 'https://www.voscheheugte.nl/nl/Natuurkampeerterrein';
update public.places p set website = 'https://ervevleerbosch.nl/mini-camping/', sources = pg_temp.slot(p.sources, array['website'])
 where p.slug = 'erve-vleerbosch-tubbergen' and p.website = 'https://www.erve-vleerbosch.nl';
select slug, status, website, sources->'beheer' as beheer from public.places
 where slug in ('voscheheugte-mantinge', 'erve-vleerbosch-tubbergen') order by slug;
commit;
