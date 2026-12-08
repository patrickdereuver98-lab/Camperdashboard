-- R75 stap 2: anon en ingelogde bezoekers kunnen email, phone en sources van places niet meer lezen (review 16 november:
-- 1.938 e-mailadressen in bulk via REST). Pas live toe nadat de code uit dezelfde PR draait (de site vraagt dan
-- contact op via place_contact() en beheer leest via places_beheer); zie 20261208170000_plekcontact_apart.sql.
-- service_role en de schrijfrechten van beheer (insert/update) blijven zoals ze waren.

revoke select on table public.places from anon, authenticated;

-- Let op: de kolomlijst staat hiermee vast. Een nieuwe kolom op places is niet leesbaar voor anon en authenticated tot een
-- migratie er `grant select (kolom)` voor geeft (bewust: veilig als standaard). Ook places_beheer (p.*) pakt hem niet vanzelf op.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'places' and column_name not in ('email', 'phone', 'sources');
  execute format('grant select (%s) on table public.places to anon, authenticated', cols);
end $$;
