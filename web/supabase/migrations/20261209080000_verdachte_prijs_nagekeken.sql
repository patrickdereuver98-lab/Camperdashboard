-- B6 (backlog taak 20, 9 december 2026): "verdachte prijzen" telt alleen nog wat nagekeken moet worden.
-- De 70 verdachte nachtprijzen zijn op 9 december in de bron nagelopen (docs/data/verdachte-prijzen-2026-12-09.md); elke
-- nagekeken prijs staat met 'price_eur' in sources.beheer. De weergave Verdachte prijzen op /admin/plekken toont die
-- apart als "Nagekeken door beheer" (price-review.ts, priceChecked). Deze functie telt voor de dagstand en de
-- Plekken-zone dezelfde open lijst, zodat dashboard en beheerscherm hetzelfde getal geven.
--
-- Alleen de telling van verdachte_prijs verandert; handtekening, rechten en de andere getallen blijven gelijk.
-- Net als priceChecked() telt alleen een array met "price_eur" als nagekeken.
-- Achterwaarts compatibel (create or replace). Live zetten na het samenvoegen van de code, en daarna eenmalig
-- `select private.plekken_dagstand_meten();` zodat de dagstand van vandaag de open telling krijgt (de cron van 21:50 UTC
-- doet dat anders pas 's avonds). Oudere dagen blijven zoals gemeten.

create or replace function private.plekken_tellen()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select jsonb_build_object(
    'gepubliceerd', (select count(*) from public.places where status = 'published' and merged_into is null),
    'concept', (select count(*) from public.places where status = 'draft' and merged_into is null),
    'met_vertrekregel', (select count(*) from public.places
                           where status = 'published' and merged_into is null and departure is not null),
    'zonder_prijs', (select count(*) from public.places
                       where status = 'published' and merged_into is null and price_eur is null),
    'verdachte_prijs', (select count(*) from (
        select p.price_eur,
               (p.kind = 'camping' or p.name ~* '\y(camping|vakantiepark|recreatiepark|vakantiecentrum|resort)\y') as camping,
               replace((regexp_match(p.price_note, '^vanaf\s*€\s*(\d+(?:,\d+)?)', 'i'))[1], ',', '.')::numeric as laag,
               replace((regexp_match(p.price_note, 'hoogste[^€]*€\s*(\d+(?:,\d+)?)', 'i'))[1], ',', '.')::numeric as hoog
          from public.places p
         where p.status <> 'hidden' and p.price_eur > 0
           -- B6: een prijs die beheer heeft vastgezet is nagekeken in de bron en telt niet meer als verdacht
           and not coalesce(jsonb_typeof(p.sources -> 'beheer') = 'array' and p.sources -> 'beheer' ? 'price_eur', false)) v
       where (v.camping and v.price_eur < 8)
          or (v.laag > 0 and v.hoog is not null and v.hoog / nullif(v.laag, 0) > 4)),
    'dubbelen', (select count(*)
        from public.places a
        join public.places b
          on a.id < b.id
         and b.geom operator(extensions.&&) extensions.st_expand(a.geom, 150 / 60000.0)
       where a.merged_into is null and b.merged_into is null
         and a.status <> 'hidden' and b.status <> 'hidden'
         and extensions.st_dwithin(a.geom::extensions.geography, b.geom::extensions.geography, 150)
         and not exists (select 1 from public.duplicate_dismissals d where d.a = a.id and d.b = b.id))
  );
$$;
revoke all on function private.plekken_tellen() from public, anon, authenticated, service_role;
