-- B6 (20261209080000_verdachte_prijs_nagekeken): een verdachte prijs die beheer heeft vastgezet (sources.beheer bevat
-- price_eur) telt niet meer bij verdachte_prijs; zonder slot, of met een slot op een ander veld, telt hij wel.
-- Testplekken met status_locked = true, zodat de publicatieregel hun status niet verandert. Eén transactie.
\set ON_ERROR_STOP 1
begin;

create temp table t0 as select private.plekken_tellen() as t;

insert into public.places (id, slug, name, kind, lat, lng, status, status_locked, price_eur, sources) values
  -- nagekeken: telt niet
  ('00000000-0000-4000-8000-0000000000f1', 'b6-nagekeken', 'Camping Nagekeken', 'camping', 53.45000, 7.15000, 'published', true, 5,
   '{"beheer": ["dogs", "price_eur"]}'),
  -- slot op een ander veld: telt
  ('00000000-0000-4000-8000-0000000000f2', 'b6-ander-slot', 'Camping Ander slot', 'camping', 53.35000, 7.05000, 'published', true, 6,
   '{"beheer": ["dogs"]}'),
  -- lege sources: telt
  ('00000000-0000-4000-8000-0000000000f3', 'b6-zonder', 'Camping Zonder', 'camping', 53.25000, 6.95000, 'draft', true, 7, '{}');

do $$
declare
  a jsonb := (select t from t0);
  b jsonb := private.plekken_tellen();
begin
  assert (b ->> 'verdachte_prijs')::int - (a ->> 'verdachte_prijs')::int = 2, format('verdachte_prijs: %s -> %s', a, b);
  -- De andere getallen blijven gelijk (gepubliceerd en concept veranderen door de testrijen zelf)
  assert (b - 'verdachte_prijs' - 'gepubliceerd' - 'concept') = (a - 'verdachte_prijs' - 'gepubliceerd' - 'concept'),
    format('andere getallen veranderd: %s -> %s', a, b);
end $$;

-- Een object met de sleutel price_eur is geen slot (zoals priceChecked in price-review.ts): telt nog
update public.places set sources = '{"beheer": {"price_eur": true}}' where id = '00000000-0000-4000-8000-0000000000f3';
do $$ begin
  assert (private.plekken_tellen() ->> 'verdachte_prijs')::int - ((select t from t0) ->> 'verdachte_prijs')::int = 2,
    'beheer als object telt als slot';
end $$;

-- Een slot op de prijs zetten haalt de plek uit de telling
update public.places set sources = '{"beheer": ["price_eur"]}' where id = '00000000-0000-4000-8000-0000000000f3';
do $$ begin
  assert (private.plekken_tellen() ->> 'verdachte_prijs')::int - ((select t from t0) ->> 'verdachte_prijs')::int = 1,
    'een vastgezette prijs telt nog als verdacht';
end $$;

do $$ begin
  assert not has_function_privilege('authenticated', 'private.plekken_tellen()', 'execute'), 'authenticated mag plekken_tellen aanroepen';
  assert not has_function_privilege('anon', 'private.plekken_tellen()', 'execute'), 'anon mag plekken_tellen aanroepen';
  assert not has_function_privilege('service_role', 'private.plekken_tellen()', 'execute'), 'service_role mag plekken_tellen aanroepen';
  assert (select proconfig from pg_proc where oid = 'private.plekken_tellen()'::regprocedure) = array['search_path=""'],
    'plekken_tellen heeft geen vaste lege search_path';
  raise notice 'verdachte prijs nagekeken geslaagd';
end $$;

rollback;
