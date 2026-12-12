-- Backlog 46b (12 december 2026): vertrektijden die uit aankomst-, huur- of andere zinnen kwamen, per plek in de
-- bewaarde paginatekst (private.page_texts) nagelopen. Gemaakt door deze lijst; elke update controleert dat het
-- citaat nog in de tekst staat en dat de foute waarde er nog staat. Elk aangeraakt veld krijgt een slot in
-- sources.beheer (R61). Back-up: private.b46b_vertrektijd_20261212. EENMALIG uitgevoerd; niet opnieuw draaien.
-- Terugzetten:
--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, times_note = b.times_note,
--     sources = b.sources from private.b46b_vertrektijd_20261212 b where p.id = b.id;
begin;
create table if not exists private.b46b_vertrektijd_20261212 as
  select id, slug, status, departure, checkout_until, times_note, sources, now() as bewaard_op
  from public.places where slug in ('bosveen-klazienaveen', 'minicamping-het-vogelbos-erica', 'strandcamping-groede-groede', 'buitengoed-de-boomgaard-bunnik', 'landgoed-wilgenheerd-ulrum', 'landgoedcamping-westerwolde-hoog-soeren');
alter table private.b46b_vertrektijd_20261212 enable row level security;
revoke all on private.b46b_vertrektijd_20261212 from anon, authenticated;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

-- Gecorrigeerd: de tijd van de kampeerplaats stond er niet of verkeerd (3 plekken)
do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'bosveen-klazienaveen' and p.checkout_until = '11:00' and position('Aankomst na 13:00 uur en vertrek voor 12:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: bosveen-klazienaveen'; end if; end $$;
update public.places p set checkout_until = '12:00', times_note = 'Aankomst na 13.00 uur, vertrek vóór 12.00 uur',
  sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
where p.slug = 'bosveen-klazienaveen' and p.checkout_until = '11:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'minicamping-het-vogelbos-erica' and p.checkout_until = '08:00' and position('Inchecken vanaf 15:00 uur, uitchecken tot 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: minicamping-het-vogelbos-erica'; end if; end $$;
update public.places p set checkout_until = '11:00', times_note = 'Inchecken vanaf 15:00 uur, uitchecken tot 11:00 uur',
  sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
where p.slug = 'minicamping-het-vogelbos-erica' and p.checkout_until = '08:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'strandcamping-groede-groede' and p.checkout_until = '10:00' and position('Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: strandcamping-groede-groede'; end if; end $$;
update public.places p set checkout_until = '12:00', times_note = 'Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven',
  sources = pg_temp.slot(p.sources, array['checkout_until', 'times_note'])
where p.slug = 'strandcamping-groede-groede' and p.checkout_until = '10:00';

-- Geleegd: de pagina noemt voor de kampeerplek geen vertrektijd (alleen accommodaties of een andere tijd); bij
-- Wilgenheerd staat de tijd 11.30 helemaal niet in de bewaarde tekst en gaat het om verhuur (3 plekken)
do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'buitengoed-de-boomgaard-bunnik' and p.checkout_until = '12:00' and position('Op de vertrekdag vragen we je vóór 10:30 uur uit te checken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: buitengoed-de-boomgaard-bunnik'; end if; end $$;
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'buitengoed-de-boomgaard-bunnik' and p.checkout_until = '12:00';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'landgoed-wilgenheerd-ulrum' and p.checkout_until = '11:30' and t.text !~ '11[.:]30' and t.text ~ 'huur')
  then raise exception 'citaat of oude waarde ontbreekt: landgoed-wilgenheerd-ulrum'; end if; end $$;
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'landgoed-wilgenheerd-ulrum' and p.checkout_until = '11:30';

do $$ begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'landgoedcamping-westerwolde-hoog-soeren' and p.checkout_until = '08:00' and position('Uitchecktijd 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: landgoedcamping-westerwolde-hoog-soeren'; end if; end $$;
update public.places p set departure = null, checkout_until = null, times_note = null,
  sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'landgoedcamping-westerwolde-hoog-soeren' and p.checkout_until = '08:00';

select slug, status, departure, checkout_until::text, times_note from public.places where slug in ('bosveen-klazienaveen', 'minicamping-het-vogelbos-erica', 'strandcamping-groede-groede', 'buitengoed-de-boomgaard-bunnik', 'landgoed-wilgenheerd-ulrum', 'landgoedcamping-westerwolde-hoog-soeren') order by slug;
commit;
