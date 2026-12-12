-- Backlog 79, aanvulling (12 december 2026): twee notities zonder tijd die geen vertrekzin zijn, gevonden bij de
-- natelling. Back-up in dezelfde tabel private.b79_tijdnotitie_20261212 (rijen erbij). EENMALIG uitgevoerd.
-- Loverendale: notitie "Melktap 24/7 geopend" wordt de vertrekzin van de eigen site (citaat gecontroleerd).
-- De Lathmer: de bewaarde tekst van campingdelathmer.nl (20 november) is een casinopagina; de notitie ("De beste
-- casino's bieden meerdere contactmogelijkheden en zijn 24/7 bereikbaar") is geen bron en wordt leeg. De vertrektijd
-- (12:00, slot van beheer) blijft staan; de website zelf is een aparte taak (zie backlog).
-- Terugzetten: zie de kop van correcties.sql (zelfde back-uptabel).
begin;
insert into private.b79_tijdnotitie_20261212
  select id, slug, status, departure, checkout_until, times_note, departure_check, departure_checked_at,
    departure_checked_by, sources, now() from public.places
  where slug in ('loverendale-ter-linde-veere', 'landgoedcamping-de-lathmer-wilp');
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;
do $$ declare n int; begin
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'loverendale-ter-linde-veere' and p.checkout_until = '12:00' and p.times_note = 'Melktap 24/7 geopend'
      and position('Op de dag van vertrek willen wij graag vanaf 12u de plaats gereed kunnen maken voor onze volgende gasten' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: loverendale'; end if;
  update public.places p set times_note = 'Op de dag van vertrek willen wij graag vanaf 12u de plaats gereed kunnen maken voor onze volgende gasten',
    sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'loverendale-ter-linde-veere' and p.times_note = 'Melktap 24/7 geopend';
  get diagnostics n = row_count; if n <> 1 then raise exception 'loverendale: % rijen', n; end if;
  update public.places p set times_note = null, sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'landgoedcamping-de-lathmer-wilp' and p.times_note like 'De beste casino%';
  get diagnostics n = row_count; if n <> 1 then raise exception 'lathmer: % rijen', n; end if;
end $$;
select slug, status, checkout_until, times_note, departure_check from public.places
where slug in ('loverendale-ter-linde-veere', 'landgoedcamping-de-lathmer-wilp') order by slug;
commit;
