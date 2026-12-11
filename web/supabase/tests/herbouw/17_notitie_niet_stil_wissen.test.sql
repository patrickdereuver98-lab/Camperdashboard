-- Taak 56 (20261211060000_notitie_en_toeslagen_niet_stil_wissen): de tijdnotitie verdwijnt niet meer stil. Een
-- volledige lezing met een nieuwe parser die geen notitie meer vindt, laat de notitie staan en maakt één voorstel om te
-- wissen; noemt de site weer een notitie, dan vervalt dat voorstel; goedkeuren wist en zet op slot. Ook een R61-voorstel
-- (notitie op slot, site zegt iets anders) is goed te keuren. Naar het geval van 10 december: Haagweg Leiden.
-- Testplekken met status_locked = true, zodat de publicatieregel hun status niet verandert. Eén transactie.
\set ON_ERROR_STOP 1
begin;

insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, times_note, sources) values
  ('00000000-0000-4000-8000-0000000000f1', 'notitie-nieuwe-parser', 'Parkeerterrein Notitie', 'parkeerplaats', 52.1, 4.4,
   'https://notitie.voorbeeld.nl', 'published', true, 25, 'De parkeerplaats is 24 uur per dag open',
   '{"website_fields": ["price_eur", "times_note"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000f2', 'notitie-zelfde-parser', 'Parkeerterrein Zelfde', 'parkeerplaats', 52.2, 4.5,
   'https://zelfde.voorbeeld.nl', 'published', true, 25, 'Open van 8 tot 22 uur',
   '{"website_fields": ["price_eur", "times_note"], "website_parser": "49"}'),
  ('00000000-0000-4000-8000-0000000000f3', 'notitie-mislukt', 'Parkeerterrein Mislukt', 'parkeerplaats', 52.3, 4.6,
   'https://mislukt.voorbeeld.nl', 'published', true, 25, 'Open van 8 tot 22 uur',
   '{"website_fields": ["price_eur", "times_note"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000f4', 'notitie-op-slot', 'Parkeerterrein Slot', 'parkeerplaats', 52.4, 4.7,
   'https://slot.voorbeeld.nl', 'published', true, 25, 'Open van 8 tot 22 uur',
   '{"website_fields": ["price_eur"], "website_parser": "45", "beheer": ["times_note"]}');

-- 1. Nieuwe parser, volledige lezing, geen notitie: notitie blijft, één voorstel, niets in het veldlog
select public.apply_scrape('00000000-0000-4000-8000-0000000000f1', '{"_parser": "49", "price_eur": 25}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-0000000000f1', '{"_parser": "50", "price_eur": 25}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'notitie-nieuwe-parser';
  assert p.times_note = 'De parkeerplaats is 24 uur per dag open', format('notitie stil gewist (%s)', p.times_note);
  assert p.sources->'website_fields' ? 'times_note', 'notitie niet meer aan de website toegeschreven';
  select count(*) into n from private.field_log where place_id = p.id and field = 'times_note';
  assert n = 0, format('bewaarde notitie staat als wissing in het veldlog (%s)', n);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'times_note' and source = 'pipeline' and status = 'pending'
     and new_value = 'null'::jsonb and old_value = to_jsonb(p.times_note);
  assert n = 1, format('verwacht 1 voorstel om de notitie te wissen, kreeg %s', n);
end $$;

-- 2. Noemt de site weer een notitie, dan gaat die erin en vervalt het voorstel
select public.apply_scrape('00000000-0000-4000-8000-0000000000f1',
  '{"_parser": "50", "price_eur": 25, "times_note": "Dag en nacht open"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'notitie-nieuwe-parser';
  assert p.times_note = 'Dag en nacht open', format('nieuwe notitie niet overgenomen (%s)', p.times_note);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'times_note' and status = 'pending';
  assert n = 0, format('voorstel om te wissen nog open na nieuwe notitie (%s)', n);
end $$;

-- 3. Dezelfde parser of mislukte pagina's: notitie blijft en er komt geen voorstel (zoals voorheen)
select public.apply_scrape('00000000-0000-4000-8000-0000000000f2', '{"_parser": "49", "price_eur": 25}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-0000000000f3', '{"_parser": "49", "price_eur": 25, "_pages_failed": 1}'::jsonb);
do $$ declare n int; begin
  select count(*) into n from public.places
   where slug in ('notitie-zelfde-parser', 'notitie-mislukt') and times_note = 'Open van 8 tot 22 uur';
  assert n = 2, format('notitie weg bij dezelfde parser of mislukte pagina''s (%s van 2 over)', n);
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug in ('notitie-zelfde-parser', 'notitie-mislukt') and q.field_changed = 'times_note';
  assert n = 0, format('voorstel bij dezelfde parser of mislukte pagina''s (%s)', n);
end $$;

-- 4. Notitie op slot en de site zegt iets anders (R61): een voorstel met de nieuwe tekst, de notitie blijft
select public.apply_scrape('00000000-0000-4000-8000-0000000000f4',
  '{"_parser": "49", "price_eur": 25, "times_note": "Open van 7 tot 23 uur"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'notitie-op-slot';
  assert p.times_note = 'Open van 8 tot 22 uur', format('notitie op slot overschreven (%s)', p.times_note);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'times_note' and status = 'pending' and new_value = '"Open van 7 tot 23 uur"'::jsonb;
  assert n = 1, format('verwacht 1 R61-voorstel, kreeg %s', n);
end $$;

-- 5. Goedkeuren in de inbox: het wis-voorstel wist en zet op slot, het R61-voorstel zet de nieuwe tekst (voorheen fout
-- "Veld times_note kan niet via de inbox worden aangepast")
select public.apply_scrape('00000000-0000-4000-8000-0000000000f2', '{"_parser": "50", "price_eur": 25}'::jsonb);
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f9', 'beheer-notitie@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000f9', 'beheer-notitie@example.nl', 'admin');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f9';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000f9", "role": "authenticated", "aal": "aal2"}';
select public.admin_apply_update(q.id) from public.updates_queue q join public.places p on p.id = q.place_id
 where p.slug in ('notitie-zelfde-parser', 'notitie-op-slot') and q.field_changed = 'times_note' and q.status = 'pending';
reset request.jwt.claim.sub;
reset request.jwt.claims;
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'notitie-zelfde-parser';
  assert p.times_note is null, format('notitie niet gewist na goedkeuren (%s)', p.times_note);
  assert p.sources->'beheer' ? 'times_note', format('geen slot op de notitie (%s)', p.sources->'beheer');
  select * into p from public.places where slug = 'notitie-op-slot';
  assert p.times_note = 'Open van 7 tot 23 uur', format('R61-voorstel niet toegepast (%s)', p.times_note);
  select count(*) into n from public.updates_queue q join public.places pl on pl.id = q.place_id
   where pl.slug in ('notitie-zelfde-parser', 'notitie-op-slot') and q.field_changed = 'times_note' and q.status = 'approved';
  assert n = 2, format('verwacht 2 goedgekeurde voorstellen, kreeg %s', n);
end $$;

-- 7. Review: verandert de lezing een bestaande vertrekregel, dan gaat de oude notitie (bronzin van die regel) mee weg;
-- geeft een plek zonder vertrekregel er voor het eerst een, dan blijft de notitie met een voorstel
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, departure, times_note, sources) values
  ('00000000-0000-4000-8000-0000000000f5', 'notitie-nieuw-vertrek', 'Camping Nieuw vertrek', 'camping', 52.5, 4.8,
   'https://vertrek.voorbeeld.nl', 'published', true, 'vrij', 'Vertrek wanneer je wilt',
   '{"website_fields": ["departure", "times_note"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000f6', 'notitie-eerste-vertrek', 'Camping Eerste vertrek', 'camping', 52.6, 4.9,
   'https://eerste.voorbeeld.nl', 'published', true, null, 'De slagboom is 24 uur per dag open',
   '{"website_fields": ["times_note"], "website_parser": "45"}');
select public.apply_scrape('00000000-0000-4000-8000-0000000000f5', '{"_parser": "49", "departure": "vast", "checkout_until": "11:00"}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-0000000000f6', '{"_parser": "49", "departure": "vast", "checkout_until": "11:00"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'notitie-nieuw-vertrek';
  assert p.departure = 'vast' and p.times_note is null, format('oude bronzin bleef naast nieuwe regel (%s, %s)', p.departure, p.times_note);
  select count(*) into n from public.updates_queue where place_id = p.id and field_changed = 'times_note';
  assert n = 0, format('voorstel voor notitie bij nieuwe regel (%s)', n);
  select * into p from public.places where slug = 'notitie-eerste-vertrek';
  assert p.times_note = 'De slagboom is 24 uur per dag open', format('notitie stil gewist bij eerste regel (%s)', p.times_note);
  select count(*) into n from public.updates_queue where place_id = p.id and field_changed = 'times_note' and status = 'pending';
  assert n = 1, format('verwacht 1 voorstel bij eerste regel, kreeg %s', n);
end $$;

-- 6. Een inzending of AI-lezing kan nog steeds geen tijdnotitie voorstellen (niet in queue_fields)
do $$ begin
  assert not ('times_note' = any (private.queue_fields())), 'times_note staat in queue_fields';
end $$;

rollback;
select 'tijdnotitie niet stil wissen: alle tests geslaagd' as uitkomst;
