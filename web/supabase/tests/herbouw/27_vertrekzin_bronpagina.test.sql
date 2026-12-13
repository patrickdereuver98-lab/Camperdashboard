-- Backlog 95 (20261213200000_vertrekzin_bronpagina): een lezing die de vertrekregel leest, geeft het adres van de
-- pagina met de bronzin mee (`_vertrekzin_url`). apply_scrape bewaart het in sources.vertrekzin_bron met het begin van
-- de notitie, maar alleen als de notitie van die lezing ook opgeslagen wordt. Zonder de sleutel werkt alles zoals
-- voorheen. Testplekken met status_locked = true, zodat de publicatieregel hun status niet verandert. Eén transactie.
\set ON_ERROR_STOP 1
begin;

insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, departure,
                           checkout_until, times_note, sources) values
  ('00000000-0000-4000-8000-000000000951', 'bronpagina-nieuw', 'Camping Bronpagina', 'camping', 52.1, 5.1,
   'https://bronpagina.voorbeeld.nl', 'published', true, 20, null, null, null,
   '{"website_fields": ["price_eur"], "website_parser": "51"}'),
  ('00000000-0000-4000-8000-000000000952', 'bronpagina-beheer', 'Camping Beheerde Notitie', 'camping', 52.2, 5.2,
   'https://beheer.voorbeeld.nl', 'published', true, 20, 'vast', '11:00', 'Vertrek voor 11.00 uur volgens de eigenaar',
   '{"website_fields": ["price_eur", "departure", "checkout_until"], "website_parser": "51", "beheer": ["times_note"]}'),
  ('00000000-0000-4000-8000-000000000953', 'bronpagina-zonder', 'Camping Zonder Adres', 'camping', 52.3, 5.3,
   'https://zonder.voorbeeld.nl', 'published', true, 20, null, null, null,
   '{"website_fields": ["price_eur"], "website_parser": "51"}');

-- 1. Lezing met regel, notitie en adres: het adres staat in sources met het begin van de notitie
select public.apply_scrape('00000000-0000-4000-8000-000000000951',
  jsonb_build_object('_parser', '51', 'price_eur', 20, 'departure', 'vast', 'checkout_until', '10:00',
    'times_note', 'Vertrektijd camping voor 10 uur. ' || repeat('Lange zin over de camping en de regels. ', 6),
    '_vertrekzin_url', 'https://bronpagina.voorbeeld.nl/huisregels'));
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-nieuw';
  assert p.departure = 'vast' and p.checkout_until = '10:00', format('vertrekregel niet gelezen (%s %s)', p.departure, p.checkout_until);
  assert p.sources->'vertrekzin_bron'->>'url' = 'https://bronpagina.voorbeeld.nl/huisregels',
    format('adres niet bewaard (%s)', p.sources->'vertrekzin_bron');
  assert p.sources->'vertrekzin_bron'->>'notitie' = left(p.times_note, 120), 'begin van de notitie klopt niet';
  assert length(p.sources->'vertrekzin_bron'->>'notitie') = 120, 'notitie niet op 120 tekens afgekapt';
  assert p.sources->'vertrekzin_bron' ? 'at', 'tijdstip ontbreekt';
  assert p.status = 'published', format('plek niet meer gepubliceerd (%s)', p.status);
end $$;

-- 2. Een volgende lezing zonder adres (bijvoorbeeld uit een PDF) laat het bewaarde adres staan
select public.apply_scrape('00000000-0000-4000-8000-000000000951',
  '{"_parser": "51", "price_eur": 20, "departure": "vast", "checkout_until": "10:00"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-nieuw';
  assert p.sources->'vertrekzin_bron'->>'url' = 'https://bronpagina.voorbeeld.nl/huisregels', 'adres verdwenen zonder reden';
end $$;

-- 3. Notitie onder beheer: de lezing levert een andere notitie, die niet wordt opgeslagen, dus ook geen adres
select public.apply_scrape('00000000-0000-4000-8000-000000000952',
  '{"_parser": "51", "price_eur": 20, "departure": "vast", "checkout_until": "11:00", "times_note": "Vertrek voor 11 uur",
    "_vertrekzin_url": "https://beheer.voorbeeld.nl/info"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-beheer';
  assert p.times_note = 'Vertrek voor 11.00 uur volgens de eigenaar', format('notitie onder beheer overschreven (%s)', p.times_note);
  assert not (p.sources ? 'vertrekzin_bron'), 'adres bewaard bij een notitie die niet van deze lezing is';
  assert p.sources->'beheer' ? 'times_note', 'beheerslot weg';
end $$;

-- 4. Geen adres van de pipeline, of een adres dat geen http(s) is: niets bewaard, de rest zoals voorheen
select public.apply_scrape('00000000-0000-4000-8000-000000000953',
  '{"_parser": "51", "price_eur": 20, "departure": "vast", "checkout_until": "12:00", "times_note": "Vertrek voor 12 uur"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-zonder';
  assert p.departure = 'vast' and p.times_note = 'Vertrek voor 12 uur', 'lezing zonder adres niet verwerkt';
  assert not (p.sources ? 'vertrekzin_bron'), 'adres bewaard zonder adres in de lezing';
end $$;
select public.apply_scrape('00000000-0000-4000-8000-000000000953',
  '{"_parser": "51", "price_eur": 20, "departure": "vast", "checkout_until": "12:00", "times_note": "Vertrek voor 12 uur",
    "_vertrekzin_url": "javascript:alert(1)"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-zonder';
  assert not (p.sources ? 'vertrekzin_bron'), 'adres zonder http(s) toch bewaard';
  assert p.status = 'published', format('plek niet meer gepubliceerd (%s)', p.status);
end $$;

-- 5. Adres langer dan 500 tekens: niet bewaard (afkappen maakt het kapot)
select public.apply_scrape('00000000-0000-4000-8000-000000000953',
  jsonb_build_object('_parser', '51', 'price_eur', 20, 'departure', 'vast', 'checkout_until', '12:00',
    'times_note', 'Vertrek voor 12 uur', '_vertrekzin_url', 'https://zonder.voorbeeld.nl/' || repeat('a', 480)));
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-zonder';
  assert not (p.sources ? 'vertrekzin_bron'), 'te lang adres toch bewaard';
end $$;

-- 6. Regel blijft staan (lezing zonder vertrekregel) met een andere notitie: geen adres, regel en notitie ongewijzigd
select public.apply_scrape('00000000-0000-4000-8000-000000000953',
  '{"_parser": "51", "price_eur": 20, "times_note": "Aankomst vanaf 14 uur", "_vertrekzin_url": "https://zonder.voorbeeld.nl/a"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-zonder';
  assert p.departure = 'vast' and p.times_note = 'Vertrek voor 12 uur', format('regel of notitie veranderd (%s, %s)', p.departure, p.times_note);
  assert not (p.sources ? 'vertrekzin_bron'), 'adres bewaard bij een regel die bleef staan';
end $$;

-- 7. Notitie onder beheer en de lezing leest letterlijk dezelfde zin: dan staat de zin op die pagina, adres bewaard
select public.apply_scrape('00000000-0000-4000-8000-000000000952',
  '{"_parser": "51", "price_eur": 20, "departure": "vast", "checkout_until": "11:00",
    "times_note": "Vertrek voor 11.00 uur volgens de eigenaar", "_vertrekzin_url": "https://beheer.voorbeeld.nl/info"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'bronpagina-beheer';
  assert p.sources->'vertrekzin_bron'->>'url' = 'https://beheer.voorbeeld.nl/info', 'adres niet bewaard bij dezelfde zin';
end $$;

rollback;
select 'vertrekzin bronpagina: alle tests geslaagd' as uitkomst;
