-- Taak 35 (20261209110000_toeslagen_niet_stil_wissen): noemt de site nog een prijs maar geen enkele toeslag meer, dan
-- blijven de toeslagen staan en wordt het wissen een voorstel in de Triage Inbox. Sinds 20261211060000 (taak 56) ook
-- zonder prijs (geval 4); alleen als de lezing de prijs zelf expliciet wist, gaan ze mee (geval 8a).
-- Testplekken met status_locked = true, zodat de publicatieregel hun status niet verandert. Eén transactie.
\set ON_ERROR_STOP 1
begin;

insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, price_extras, wifi, sources) values
  ('00000000-0000-4000-8000-0000000000e1', 'toeslag-met-prijs', 'Camping Toeslag', 'camping', 52.5, 5.5, 'https://voorbeeld.nl',
   'published', true, 18.5, '[{"label": "Per persoon", "amount": 6, "unit": "per persoon per nacht"}]', true,
   '{"website_fields": ["price_eur", "price_extras", "wifi"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000e2', 'toeslag-zonder-prijs', 'Camping Zonder prijs', 'camping', 52.6, 5.6, 'https://voorbeeld2.nl',
   'draft', true, null, '[{"label": "Stroom", "amount": 0.35, "unit": "per kWh"}]', null,
   '{"website_fields": ["price_extras"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000e3', 'toeslag-prijs-op-slot', 'Camping Prijs op slot', 'camping', 52.7, 5.7, 'https://voorbeeld3.nl',
   'published', true, 12, '[{"label": "Hond", "amount": 2}]', null,
   '{"website_fields": ["price_extras"], "website_parser": "45", "beheer": ["price_eur"]}');

-- 1. Nieuwe parser vindt dezelfde prijs maar geen toeslagen: toeslagen blijven, één voorstel om te wissen
select public.apply_scrape('00000000-0000-4000-8000-0000000000e1', '{"_parser": "49", "price_eur": 18.5}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-met-prijs';
  assert p.price_extras = '[{"label": "Per persoon", "amount": 6, "unit": "per persoon per nacht"}]'::jsonb,
    format('toeslagen stil gewist of veranderd (%s)', p.price_extras);
  assert p.wifi is null, format('gewoon veld niet gewist (%s)', p.wifi);
  assert p.sources->'website_fields' ? 'price_extras', 'toeslagen niet meer aan de website toegeschreven';
  select count(*) into n from private.field_log where place_id = p.id and field = 'price_extras';
  assert n = 0, format('bewaarde toeslagen staan als wissing in het veldlog (%s)', n);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_extras' and source = 'pipeline' and status = 'pending'
     and new_value = 'null'::jsonb and old_value = p.price_extras;
  assert n = 1, format('verwacht 1 voorstel om de toeslagen te wissen, kreeg %s', n);
end $$;

-- 2. Nog een lezing met een nieuwere parser: geen tweede voorstel
select public.apply_scrape('00000000-0000-4000-8000-0000000000e1', '{"_parser": "50", "price_eur": 18.5}'::jsonb);
do $$ declare n int; begin
  select count(*) into n from public.updates_queue
   where place_id = '00000000-0000-4000-8000-0000000000e1' and field_changed = 'price_extras' and status = 'pending';
  assert n = 1, format('dubbel voorstel (%s)', n);
end $$;

-- 3. Noemt de site weer toeslagen, dan gaan die erin en vervalt het voorstel
select public.apply_scrape('00000000-0000-4000-8000-0000000000e1',
  '{"_parser": "50", "price_eur": 18.5, "price_extras": [{"label": "Extra persoon", "amount": 6, "unit": "per persoon per nacht"}]}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-met-prijs';
  assert p.price_extras->0->>'label' = 'Extra persoon', format('nieuwe toeslagen niet overgenomen (%s)', p.price_extras);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_extras' and status = 'pending';
  assert n = 0, format('voorstel om te wissen nog open na nieuwe toeslagen (%s)', n);
end $$;

-- 4. Zonder prijs (taak 56, 11 december): de toeslagen blijven en het wissen wordt een voorstel, zoals met prijs
select public.apply_scrape('00000000-0000-4000-8000-0000000000e2', '{"_parser": "49"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-zonder-prijs';
  assert p.price_extras = '[{"label": "Stroom", "amount": 0.35, "unit": "per kWh"}]'::jsonb,
    format('toeslagen zonder prijs stil gewist (%s)', p.price_extras);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_extras' and status = 'pending' and new_value = 'null'::jsonb;
  assert n = 1, format('verwacht 1 voorstel zonder prijs, kreeg %s', n);
end $$;

-- 5. Prijs op slot bij beheer: de prijs blijft, dus ook hier een voorstel in plaats van stil wissen
select public.apply_scrape('00000000-0000-4000-8000-0000000000e3', '{"_parser": "49"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-prijs-op-slot';
  assert p.price_extras = '[{"label": "Hond", "amount": 2}]'::jsonb, format('toeslagen stil gewist bij prijs op slot (%s)', p.price_extras);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_extras' and status = 'pending' and new_value = 'null'::jsonb;
  assert n = 1, format('verwacht 1 voorstel bij prijs op slot, kreeg %s', n);
end $$;

-- 4b. Review: geen prijs, maar price_eur stond wel in website_fields (en de lezing meldt "price_eur": null): de
-- toeslagen blijven en er komt een voorstel (alleen het wissen van een bestaande prijs neemt ze mee)
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, price_extras, sources) values
  ('00000000-0000-4000-8000-0000000000e4', 'toeslag-prijs-al-leeg', 'Camping Al leeg', 'camping', 52.65, 5.65,
   'https://voorbeeld4.nl', 'draft', true, null, '[{"label": "Hond", "amount": 3.5}]',
   '{"website_fields": ["price_eur", "price_extras"], "website_parser": "45"}');
select public.apply_scrape('00000000-0000-4000-8000-0000000000e4', '{"_parser": "49", "price_eur": null}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-prijs-al-leeg';
  assert p.price_extras = '[{"label": "Hond", "amount": 3.5}]'::jsonb, format('toeslagen stil gewist bij lege prijs (%s)', p.price_extras);
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_extras' and status = 'pending' and new_value = 'null'::jsonb;
  assert n = 1, format('verwacht 1 voorstel bij lege prijs, kreeg %s', n);
end $$;

-- 6. Goedkeuren in de inbox wist de toeslagen en zet ze op slot
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e9', 'beheer-toeslag@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000e9', 'beheer-toeslag@example.nl', 'admin');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e9';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000e9", "role": "authenticated", "aal": "aal2"}';
select public.admin_apply_update(q.id) from public.updates_queue q
 where q.place_id = '00000000-0000-4000-8000-0000000000e3' and q.field_changed = 'price_extras' and q.status = 'pending';
reset request.jwt.claim.sub;
reset request.jwt.claims;
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-prijs-op-slot';
  assert p.price_extras is null, format('toeslagen niet gewist na goedkeuren (%s)', p.price_extras);
  assert p.price_eur = 12, format('prijs veranderd na goedkeuren van toeslagen (%s)', p.price_eur);
  assert p.sources->'beheer' ? 'price_extras', format('geen slot op de toeslagen (%s)', p.sources->'beheer');
  select count(*) into n from public.updates_queue
   where place_id = p.id and field_changed = 'price_extras' and status = 'approved';
  assert n = 1, format('voorstel niet goedgekeurd (%s)', n);
end $$;

-- 8. Randgevallen (review): (a) de lezing wist de prijs expliciet, (b) dezelfde parser zonder toeslagen,
-- (c) mislukte subpagina's, (d) toeslagen op slot bij beheer. Nergens een voorstel voor de toeslagen.
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, price_extras, sources) values
  ('00000000-0000-4000-8000-0000000000ea', 'toeslag-a', 'Camping A', 'camping', 52.81, 5.81, 'https://a.voorbeeld.nl', 'published', true,
   15, '[{"label": "Hond", "amount": 2}]', '{"website_fields": ["price_eur", "price_extras"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000eb', 'toeslag-b', 'Camping B', 'camping', 52.82, 5.82, 'https://b.voorbeeld.nl', 'published', true,
   15, '[{"label": "Hond", "amount": 2}]', '{"website_fields": ["price_eur", "price_extras"], "website_parser": "49"}'),
  ('00000000-0000-4000-8000-0000000000ec', 'toeslag-c', 'Camping C', 'camping', 52.83, 5.83, 'https://c.voorbeeld.nl', 'published', true,
   15, '[{"label": "Hond", "amount": 2}]', '{"website_fields": ["price_eur", "price_extras"], "website_parser": "45"}'),
  ('00000000-0000-4000-8000-0000000000ed', 'toeslag-d', 'Camping D', 'camping', 52.84, 5.84, 'https://d.voorbeeld.nl', 'published', true,
   15, '[{"label": "Hond", "amount": 2}]', '{"website_fields": ["price_eur", "price_extras"], "website_parser": "45", "beheer": ["price_extras"]}');
select public.apply_scrape('00000000-0000-4000-8000-0000000000ea', '{"_parser": "49", "price_eur": null}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-0000000000eb', '{"_parser": "49", "price_eur": 15}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-0000000000ec', '{"_parser": "49", "price_eur": 15, "_pages_failed": 1}'::jsonb);
select public.apply_scrape('00000000-0000-4000-8000-0000000000ed', '{"_parser": "49", "price_eur": 15}'::jsonb);
do $$ declare n int; x jsonb; begin
  select price_extras into x from public.places where slug = 'toeslag-a';
  assert x is null, format('(a) toeslagen bleven terwijl de lezing de prijs wiste (%s)', x);
  select price_extras into x from public.places where slug = 'toeslag-b';
  assert x = '[{"label": "Hond", "amount": 2}]'::jsonb, format('(b) toeslagen weg bij dezelfde parser (%s)', x);
  select price_extras into x from public.places where slug = 'toeslag-c';
  assert x = '[{"label": "Hond", "amount": 2}]'::jsonb, format('(c) toeslagen weg bij mislukte pagina''s (%s)', x);
  select price_extras into x from public.places where slug = 'toeslag-d';
  assert x = '[{"label": "Hond", "amount": 2}]'::jsonb, format('(d) toeslagen op slot toch gewist (%s)', x);
  select count(*) into n from public.updates_queue q join public.places p on p.id = q.place_id
   where p.slug in ('toeslag-a', 'toeslag-b', 'toeslag-c', 'toeslag-d') and q.field_changed = 'price_extras';
  assert n = 0, format('voorstel voor toeslagen in een randgeval (%s)', n);
end $$;

-- 7. Een inzending of AI-lezing kan nog steeds geen toeslagen voorstellen (niet in queue_fields)
do $$ begin
  assert not ('price_extras' = any (private.queue_fields())), 'price_extras staat in queue_fields';
end $$;

rollback;
select 'toeslagen niet stil wissen: alle tests geslaagd' as uitkomst;
