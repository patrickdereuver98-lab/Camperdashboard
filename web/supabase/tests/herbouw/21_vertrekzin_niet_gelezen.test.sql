-- Backlog 82 (20261212120000_vertrekzin_niet_gelezen): een lezing die de oude bronzin van de vertrekregel nergens las
-- (`_vertrekzin_niet_gelezen` van de pipeline), maakt geen voorstel om de regel te wissen. Regel, tijd en notitie
-- blijven staan, de plek blijft gepubliceerd en het tijdstip staat in sources.vertrekzin_niet_gelezen. Zonder de vlag
-- werkt het zoals voorheen (één voorstel, zie 06). Naar het geval De Karnemelkplaats (portie 4, 12 december).
-- Testplekken met status_locked = true, zodat de publicatieregel hun status niet verandert. Eén transactie.
\set ON_ERROR_STOP 1
begin;

insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, departure,
                           checkout_until, times_note, sources) values
  ('00000000-0000-4000-8000-000000000821', 'vertrekzin-niet-gelezen', 'Camping Vertrekzin', 'camping', 52.8, 4.8,
   'https://vertrekzin.voorbeeld.nl', 'published', true, 20, 'vast', '11:00', 'Vertrektijd camping voor 11 uur',
   '{"website_fields": ["price_eur", "departure", "checkout_until", "times_note"], "website_parser": "47"}'),
  ('00000000-0000-4000-8000-000000000822', 'vertrekzin-wel-gelezen', 'Camping Wel Gelezen', 'camping', 52.9, 4.9,
   'https://welgelezen.voorbeeld.nl', 'published', true, 20, 'vast', '10:00', 'Aankomst vanaf 14.00 uur, vertrek voor 10.00 uur',
   '{"website_fields": ["price_eur", "departure", "checkout_until", "times_note"], "website_parser": "47"}');

-- 1. Nieuwe parser, geen vertrekregel en de bronzin niet gelezen: niets gewist, geen voorstel, tijdstip vastgelegd
select public.apply_scrape('00000000-0000-4000-8000-000000000821',
  '{"_parser": "51", "price_eur": 20, "_vertrekzin_niet_gelezen": 1}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'vertrekzin-niet-gelezen';
  assert p.departure = 'vast' and p.checkout_until = '11:00', format('vertrekregel gewist (%s %s)', p.departure, p.checkout_until);
  assert p.times_note = 'Vertrektijd camping voor 11 uur', format('bronzin weg (%s)', p.times_note);
  assert p.status = 'published', format('plek niet meer gepubliceerd (%s)', p.status);
  assert p.sources ? 'vertrekzin_niet_gelezen', 'tijdstip van de lezing zonder bronzin niet vastgelegd';
  assert p.sources->'website_fields' ? 'departure', 'vertrekregel niet meer aan de website toegeschreven';
  select count(*) into n from public.updates_queue where place_id = p.id and status = 'pending'
     and field_changed in ('departure', 'checkout_until', 'times_note');
  assert n = 0, format('toch een voorstel om te wissen (%s)', n);
  select count(*) into n from private.field_log where place_id = p.id and field in ('departure', 'checkout_until', 'times_note');
  assert n = 0, format('wissing in het veldlog (%s)', n);
end $$;

-- 2. Een haperende lezing laat het tijdstip staan
select public.apply_scrape('00000000-0000-4000-8000-000000000821',
  '{"_parser": "51", "price_eur": 20, "_pages_failed": 1}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'vertrekzin-niet-gelezen';
  assert p.sources ? 'vertrekzin_niet_gelezen', 'tijdstip weg na een haperende lezing';
end $$;

-- 3. Een lezing die de zin wel las maar er geen regel uit haalt (geen vlag): één voorstel zoals voorheen, tijdstip weg
select public.apply_scrape('00000000-0000-4000-8000-000000000821', '{"_parser": "51", "price_eur": 20}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-000000000822', '{"_parser": "51", "price_eur": 20}'::jsonb);
do $$ declare n int; begin
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug in ('vertrekzin-niet-gelezen', 'vertrekzin-wel-gelezen') and q.field_changed = 'departure'
     and q.source = 'pipeline' and q.status = 'pending' and q.new_value = 'null'::jsonb;
  assert n = 2, format('verwacht 2 voorstellen zonder vlag, kreeg %s', n);
  select count(*) into n from public.places
   where slug in ('vertrekzin-niet-gelezen', 'vertrekzin-wel-gelezen') and sources ? 'vertrekzin_niet_gelezen';
  assert n = 0, format('tijdstip blijft staan na een lezing zonder vlag (%s)', n);
  select count(*) into n from public.places
   where slug in ('vertrekzin-niet-gelezen', 'vertrekzin-wel-gelezen') and departure = 'vast' and status = 'published';
  assert n = 2, format('vertrekregel of publicatie kwijt (%s van 2)', n);
end $$;

-- 4. Een open voorstel blijft open bij een latere lezing met de vlag (niets wordt automatisch beslist)
select public.apply_scrape('00000000-0000-4000-8000-000000000821',
  '{"_parser": "51", "price_eur": 20, "_vertrekzin_niet_gelezen": 1}'::jsonb);
do $$ declare n int; begin
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug = 'vertrekzin-niet-gelezen' and q.field_changed = 'departure' and q.status = 'pending';
  assert n = 1, format('open voorstel veranderd (%s)', n);
end $$;

-- 5. Review: de vlag bij een haperende lezing of bij een vertrekregel op slot (beheer) zet geen tijdstip
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, departure,
                           checkout_until, times_note, sources) values
  ('00000000-0000-4000-8000-000000000823', 'vertrekzin-hapert', 'Camping Hapert', 'camping', 52.7, 4.7,
   'https://hapert.voorbeeld.nl', 'published', true, 20, 'vast', '11:00', 'Vertrek voor 11.00 uur op de vertrekdag',
   '{"website_fields": ["price_eur", "departure", "checkout_until", "times_note"], "website_parser": "47"}'),
  ('00000000-0000-4000-8000-000000000824', 'vertrekzin-op-slot', 'Camping Op Slot', 'camping', 52.6, 4.6,
   'https://opslot.voorbeeld.nl', 'published', true, 20, 'vast', '11:00', 'Vertrek voor 11.00 uur op de vertrekdag',
   '{"website_fields": ["price_eur"], "website_parser": "47", "beheer": ["departure", "checkout_until", "times_note"]}');
select public.apply_scrape('00000000-0000-4000-8000-000000000823',
  '{"_parser": "51", "price_eur": 20, "_vertrekzin_niet_gelezen": 1, "_pages_failed": 1}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-000000000824',
  '{"_parser": "51", "price_eur": 20, "_vertrekzin_niet_gelezen": 1}'::jsonb);
do $$ declare n int; begin
  select count(*) into n from public.places
   where slug in ('vertrekzin-hapert', 'vertrekzin-op-slot') and sources ? 'vertrekzin_niet_gelezen';
  assert n = 0, format('tijdstip gezet bij haperende lezing of slot (%s)', n);
  select count(*) into n from public.places
   where slug in ('vertrekzin-hapert', 'vertrekzin-op-slot') and departure = 'vast' and checkout_until = '11:00';
  assert n = 2, format('vertrekregel kwijt (%s van 2)', n);
end $$;

-- 6. Review: een plek zonder statusslot houdt zijn status (de publicatieregel kijkt niet naar sources)
insert into public.places (id, slug, name, kind, lat, lng, website, status, price_eur, departure, checkout_until,
                           times_note, sources) values
  ('00000000-0000-4000-8000-000000000825', 'vertrekzin-zonder-slot', 'Camping Zonder Slot', 'camping', 52.5, 4.5,
   'https://zonderslot.voorbeeld.nl', 'published', 20, 'vast', '11:00', 'Vertrek voor 11.00 uur op de vertrekdag',
   '{"website_fields": ["price_eur", "departure", "checkout_until", "times_note"], "website_parser": "47"}');
create temp table vz_voor as select status, completeness from public.places where slug = 'vertrekzin-zonder-slot';
select public.apply_scrape('00000000-0000-4000-8000-000000000825',
  '{"_parser": "51", "price_eur": 20, "_vertrekzin_niet_gelezen": 1}'::jsonb);
do $$ declare p public.places; v record; begin
  select * into p from public.places where slug = 'vertrekzin-zonder-slot';
  select * into v from vz_voor;
  assert p.status = v.status and p.completeness is not distinct from v.completeness,
    format('status of score veranderd (%s -> %s, %s -> %s)', v.status, p.status, v.completeness, p.completeness);
  assert p.departure = 'vast' and p.sources ? 'vertrekzin_niet_gelezen', 'vertrekregel of tijdstip ontbreekt';
end $$;

rollback;
select 'vertrekzin niet gelezen: alle tests geslaagd' as uitkomst;
