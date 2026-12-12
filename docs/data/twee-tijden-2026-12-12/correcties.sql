-- Taak T5 (backlog 73, 12 december 2026): plekken met twee tijden op de site, per plek in de bewaarde paginatekst
-- (private.page_texts) nagelopen. Elke update controleert dat het citaat nog in de tekst staat en dat de oude waarde
-- er nog staat. Elk aangeraakt veld krijgt een slot in sources.beheer (R61). Back-up: private.t5_twee_tijden_20261212.
-- EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, times_note = b.times_note,
--     sources = b.sources from private.t5_twee_tijden_20261212 b where p.id = b.id;
begin;
create table if not exists private.t5_twee_tijden_20261212 as
  select id, slug, status, departure, checkout_until, times_note, sources, now() as bewaard_op
  from public.places where slug in ('de-maasterp-maasbracht', 'de-kuilart-koudum', 'de-oase-renesse', 'de-solse-berg-garderen', 'torentjeshoek-dwingeloo');
alter table private.t5_twee_tijden_20261212 enable row level security;
revoke all on private.t5_twee_tijden_20261212 from anon, authenticated;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-maasterp-maasbracht' and p.checkout_until = '11:00' and position('Op de dag van vertrek dien je de camperplaats voor 12:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-maasterp-maasbracht'; end if; end $$;
update public.places p set checkout_until = '12:00', times_note = 'Op de dag van vertrek dien je de camperplaats voor 12:00 uur en de Maasvilla voor 10:00 uur te hebben verlaten',
  sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
where p.slug = 'de-maasterp-maasbracht' and p.checkout_until = '11:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-kuilart-koudum' and p.checkout_until = '12:00' and position('Je dient vóór 12.00 uur van de plaats te vertrekken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-kuilart-koudum'; end if; end $$;
update public.places p set times_note = 'Je kan vanaf 13:00 uur op je plek. Je dient vóór 12.00 uur van de plaats te vertrekken',
  sources = pg_temp.slot(p.sources, array['times_note'])
where p.slug = 'de-kuilart-koudum' and p.checkout_until = '12:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-oase-renesse' and p.checkout_until = '11:00' and position('Voor kampeerplaatsen kun je tot 11:00 uur uitchecken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-oase-renesse'; end if; end $$;
update public.places p set times_note = 'Op onze Nederlandse parken kun je voor kampeerplaatsen tot 11:00 uur uitchecken',
  sources = pg_temp.slot(p.sources, array['times_note'])
where p.slug = 'de-oase-renesse' and p.checkout_until = '11:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-solse-berg-garderen' and p.checkout_until = '11:00' and position('Aankomst is mogelijk vanaf 14.00 uur - vertrek uiterlijk 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-solse-berg-garderen'; end if; end $$;
update public.places p set times_note = 'Aankomst is mogelijk vanaf 14.00 uur - vertrek uiterlijk 11.00 uur',
  sources = pg_temp.slot(p.sources, array['times_note'])
where p.slug = 'de-solse-berg-garderen' and p.checkout_until = '11:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'torentjeshoek-dwingeloo' and p.checkout_until = '11:30' and position('Voor het kamperen gelden andere tijden' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: torentjeshoek-dwingeloo'; end if; end $$;
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'torentjeshoek-dwingeloo' and p.checkout_until = '11:30';

select slug, status, departure, checkout_until::text, times_note, departure_check from public.places where slug in ('de-maasterp-maasbracht', 'de-kuilart-koudum', 'de-oase-renesse', 'de-solse-berg-garderen', 'torentjeshoek-dwingeloo') order by slug;
commit;
