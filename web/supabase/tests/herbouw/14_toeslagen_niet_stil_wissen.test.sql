-- Taak 35 (20261209110000_toeslagen_niet_stil_wissen): noemt de site nog een prijs maar geen enkele toeslag meer, dan
-- blijven de toeslagen staan en wordt het wissen een voorstel in de Triage Inbox. Zonder prijs gaan ze gewoon weg.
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

-- 4. Zonder prijs: toeslagen gaan bij een nieuwe parser gewoon weg, zonder voorstel (zoals voorheen)
select public.apply_scrape('00000000-0000-4000-8000-0000000000e2', '{"_parser": "49"}'::jsonb);
do $$ declare p public.places; n int; begin
  select * into p from public.places where slug = 'toeslag-zonder-prijs';
  assert p.price_extras is null, format('toeslagen zonder prijs niet gewist (%s)', p.price_extras);
  select count(*) into n from public.updates_queue where place_id = p.id;
  assert n = 0, format('voorstel zonder prijs (%s)', n);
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

-- 7. Een inzending of AI-lezing kan nog steeds geen toeslagen voorstellen (niet in queue_fields)
do $$ begin
  assert not ('price_extras' = any (private.queue_fields())), 'price_extras staat in queue_fields';
end $$;

rollback;
select 'toeslagen niet stil wissen: alle tests geslaagd' as uitkomst;
