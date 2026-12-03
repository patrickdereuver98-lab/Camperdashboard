-- Opruimronde 3 december 2026 (20261203100000_kernfeit_niet_stil_wissen): prijs, seizoen en open hele jaar verdwijnen
-- nooit stil bij een nieuwe parser; het wissen wordt een voorstel in de Triage Inbox.
\set ON_ERROR_STOP 1
begin;

insert into public.places (name, slug, lat, lng, website, price_eur, price_extras, open_all_year, season, wifi, sources)
values ('Herbouw kernfeit', 'herbouw-kernfeit', 52.5, 5.5, 'https://voorbeeld.nl', 18.5, '[{"label": "Stroom", "eur": 3}]'::jsonb, false,
        '1 april tot en met 31 oktober', true,
        jsonb_build_object('website_fields', jsonb_build_array('price_eur', 'price_extras', 'open_all_year', 'season', 'wifi'),
                           'website_parser', '45'));

-- Nieuwe parser vindt geen prijs, seizoen en wifi meer: prijs en seizoen blijven met een voorstel, wifi gaat weg
select public.apply_scrape((select id from public.places where slug = 'herbouw-kernfeit'), '{"_parser": "47"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'herbouw-kernfeit';
  assert p.price_eur = 18.5, format('prijs stil gewist (%s)', p.price_eur);
  assert p.season is not null and p.open_all_year = false, format('seizoen stil gewist (%s %s)', p.season, p.open_all_year);
  assert p.wifi is null, format('gewoon veld niet gewist (%s)', p.wifi);
  assert p.price_extras is not null, 'toeslagen gewist terwijl de prijs bleef';
  select count(*) into n from private.field_log where place_id = p.id and field in ('price_eur', 'season', 'open_all_year', 'price_extras');
  assert n = 0, format('bewaarde waarden staan als wissing in het veldlog (%s)', n);
  assert p.sources->'website_fields' ? 'price_eur', 'prijs niet meer aan de website toegeschreven';
  assert p.sources->>'website_parser' = '47', 'parserversie niet bijgewerkt';
  select count(*) into n from public.updates_queue
   where place_id = p.id and source = 'pipeline' and status = 'pending' and new_value = 'null'::jsonb
     and field_changed in ('price_eur', 'season', 'open_all_year');
  assert n = 3, format('verwacht 3 voorstellen om te wissen, kreeg %s', n);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_eur' and old_value = '18.5'::jsonb;
  assert n = 1, 'voorstel bevat de oude prijs niet';
end $$;

-- Nog een lezing met een nog nieuwere parser: geen tweede voorstel
select public.apply_scrape((select id from public.places where slug = 'herbouw-kernfeit'), '{"_parser": "48"}'::jsonb);
do $$ declare n int; begin
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug = 'herbouw-kernfeit' and q.field_changed = 'price_eur' and q.status = 'pending';
  assert n = 1, format('dubbel voorstel (%s)', n);
end $$;

-- Een andere prijs van de site wordt gewoon overgenomen
select public.apply_scrape((select id from public.places where slug = 'herbouw-kernfeit'),
  '{"_parser": "48", "price_eur": 21, "price_note": "Camperplaats per nacht € 21"}'::jsonb);
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'herbouw-kernfeit';
  assert p.price_eur = 21, format('nieuwe prijs niet overgenomen (%s)', p.price_eur);
end $$;
-- Het open voorstel om de prijs te wissen is daarmee achterhaald (seizoen niet: daar zei de site niets over)
do $$ declare n int; begin
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug = 'herbouw-kernfeit' and q.field_changed = 'price_eur' and q.status = 'pending';
  assert n = 0, format('voorstel om te wissen nog open na een nieuwe prijs (%s)', n);
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug = 'herbouw-kernfeit' and q.field_changed = 'season' and q.status = 'pending';
  assert n = 1, format('voorstel voor het seizoen onterecht gesloten (%s)', n);
end $$;

-- Goedkeuren van een voorstel om de prijs te wissen: bronzin en toeslagen gaan mee
update public.places set price_note = 'Camperplaats per nacht € 21', price_extras = '[{"label": "Stroom", "eur": 3}]'::jsonb
 where slug = 'herbouw-kernfeit';
insert into public.updates_queue (place_id, field_changed, old_value, new_value, source)
select id, 'price_eur', '21'::jsonb, 'null'::jsonb, 'pipeline' from public.places where slug = 'herbouw-kernfeit';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c7', 'beheer-kernfeit@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000c7', 'beheer-kernfeit@example.nl', 'admin');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c7';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c7", "role": "authenticated", "aal": "aal2"}';
select public.admin_apply_update(q.id) from public.updates_queue q join public.places p on p.id = q.place_id
 where p.slug = 'herbouw-kernfeit' and q.field_changed = 'price_eur' and q.status = 'pending';
reset request.jwt.claim.sub;
reset request.jwt.claims;
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'herbouw-kernfeit';
  assert p.price_eur is null and p.price_note is null and p.price_extras is null,
    format('prijs gewist maar bronzin of toeslagen bleven (%s, %s)', p.price_note, p.price_extras);
  assert p.sources->'beheer' ? 'price_eur' and p.sources->'beheer' ? 'price_extras', format('geen slot op prijs en toeslagen (%s)', p.sources->'beheer');
end $$;

-- Mislukte subpagina's: niets wissen en geen voorstel
insert into public.places (name, slug, lat, lng, website, price_eur, sources)
values ('Herbouw kernfeit 2', 'herbouw-kernfeit-2', 52.6, 5.6, 'https://voorbeeld2.nl', 12,
        jsonb_build_object('website_fields', jsonb_build_array('price_eur'), 'website_parser', '45'));
select public.apply_scrape((select id from public.places where slug = 'herbouw-kernfeit-2'), '{"_parser": "47", "_pages_failed": 2}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'herbouw-kernfeit-2';
  assert p.price_eur = 12, 'prijs gewist bij mislukte pagina''s';
  select count(*) into n from public.updates_queue where place_id = p.id;
  assert n = 0, format('voorstel bij mislukte pagina''s (%s)', n);
end $$;

rollback;
select 'kernfeit niet stil wissen: alle tests geslaagd' as uitkomst;
