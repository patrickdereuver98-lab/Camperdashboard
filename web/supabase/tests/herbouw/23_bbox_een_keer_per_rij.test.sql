-- Backlog 83 (20261213090000_bbox_een_keer_per_rij): places_in_bbox geeft dezelfde rijen en kolommen als voorheen, zonder
-- contactvelden en bronnen, en leest elke rij één keer (plpgsql-lus) in plaats van één keer per kolom (`(...).*`), want dat
-- liep live als anon tegen de statement_timeout van 3 s aan. Eén transactie, alles terug met rollback.
\set ON_ERROR_STOP 1
begin;

-- Testplekken vastgezet (status_locked), zodat de publicatieregels ze niet verschuiven
insert into public.places (name, slug, lat, lng, status, status_locked, departure, checkout_until, price_eur, power, phone, email, sources)
values ('Bbox aa', 'herbouw-bbox-aa', 52.45, 5.45, 'published', true, 'vast', '10:00', null, null, null, null, '{}'),
       ('Bbox open', 'herbouw-bbox-open', 52.55, 5.55, 'published', true, 'vast', '11:00', 12.5, true, '0612345678', 'bbox@example.nl', '{"osm": {}}'),
       ('Bbox concept', 'herbouw-bbox-concept', 52.56, 5.56, 'draft', true, 'vast', '12:00', null, null, null, null, '{}'),
       ('Bbox buiten', 'herbouw-bbox-buiten', 53.4, 6.9, 'published', true, 'vast', '10:00', null, null, null, null, '{}');

do $$ begin
  -- Regressievlag, geen gedragstest: de trage schrijfwijze kwam live boven de time-out van 3 s voor anon
  assert (select prosrc from pg_proc where oid = 'public.places_in_bbox(double precision, double precision, double precision, double precision)'::regprocedure)
    not like '%)).*%', 'places_in_bbox vult de rij weer per kolom: (jsonb_populate_record(...)).* is traag';
end $$;

set local role anon;
do $$ declare r record; n int; begin
  select count(*) into n from public.places_in_bbox(5.4, 52.4, 5.7, 52.7) where slug like 'herbouw-bbox-%';
  assert n = 2, format('places_in_bbox geeft %s testplekken, verwacht alleen de twee gepubliceerde binnen het vak', n);
  assert (select array_agg(slug) from public.places_in_bbox(5.4, 52.4, 5.7, 52.7) where slug like 'herbouw-bbox-%')
    = array['herbouw-bbox-aa', 'herbouw-bbox-open'], 'places_in_bbox geeft de plekken niet op slug';

  select * into r from public.places_in_bbox(5.4, 52.4, 5.7, 52.7) where slug = 'herbouw-bbox-open';
  assert r.name = 'Bbox open' and r.departure = 'vast' and r.checkout_until = '11:00' and r.price_eur = 12.5 and r.power,
    'places_in_bbox geeft niet dezelfde waarden als de rij';
  assert r.email is null and r.phone is null and r.sources is null, 'places_in_bbox lekt contactvelden of bronnen';
end $$;
reset role;

rollback;
select 'bbox een keer per rij: alle tests geslaagd' as uitkomst;
