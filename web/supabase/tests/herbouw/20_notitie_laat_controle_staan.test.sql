-- Backlog 75 (20261212060000_notitie_laat_vertrekcontrole_staan): een goedgekeurd voorstel voor de tijdnotitie laat
-- de vertrekcontrole staan als vertrekregel en tijd gelijk blijven (zelfde controle, datum en wie). Een voorstel voor
-- de vertrekregel zet de controle nog steeds opnieuw, en een notitie die buiten de inbox verandert maakt de controle
-- nog steeds leeg (de trigger blijft streng). Testplekken met status_locked = true. Eén transactie, niets blijft staan.
\set ON_ERROR_STOP 1
begin;

insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, departure, checkout_until,
                           times_note, departure_check, departure_checked_at, departure_checked_by, sources) values
  ('00000000-0000-4000-8000-000000000a51', 'controle-notitie-nieuw', 'Camping Notitie Nieuw', 'camping', 52.1, 4.4,
   'https://nieuw.voorbeeld.nl', 'published', true, 'vast', '11:00', 'Vertrek vóór 11.00 uur', 'bevestigd',
   '2026-11-20 10:00+00', 'beheer', '{"website_parser": "51", "beheer": ["departure", "checkout_until", "times_note"]}'),
  ('00000000-0000-4000-8000-000000000a52', 'controle-notitie-wis', 'Camping Notitie Wis', 'camping', 52.2, 4.5,
   'https://wis.voorbeeld.nl', 'published', true, 'vrij', null, 'Vertrekken kan wanneer je wilt', null,
   '2026-11-21 10:00+00', 'eigenaar', '{"website_parser": "51", "beheer": ["departure", "checkout_until", "times_note"]}'),
  ('00000000-0000-4000-8000-000000000a53', 'controle-regel-nieuw', 'Camping Regel Nieuw', 'camping', 52.3, 4.6,
   'https://regel.voorbeeld.nl', 'published', true, 'vast', '11:00', 'Vertrek vóór 11.00 uur', 'bevestigd',
   '2026-11-22 10:00+00', 'eigenaar', '{"website_parser": "51"}'),
  ('00000000-0000-4000-8000-000000000a54', 'controle-zonder', 'Camping Zonder Controle', 'camping', 52.4, 4.7,
   'https://zonder.voorbeeld.nl', 'published', true, 'vast', '12:00', 'Vertrek vóór 12.00 uur', null, null, null,
   '{"website_parser": "51"}');

insert into public.updates_queue (place_id, field_changed, old_value, new_value, source) values
  ('00000000-0000-4000-8000-000000000a51', 'times_note', '"Vertrek vóór 11.00 uur"', '"Uitchecken uiterlijk 11.00 uur"', 'pipeline'),
  ('00000000-0000-4000-8000-000000000a52', 'times_note', '"Vertrekken kan wanneer je wilt"', 'null', 'pipeline'),
  ('00000000-0000-4000-8000-000000000a53', 'checkout_until', '"11:00"', '"10:30"', 'pipeline'),
  ('00000000-0000-4000-8000-000000000a54', 'times_note', '"Vertrek vóór 12.00 uur"', '"Uitchecken uiterlijk 12.00 uur"', 'pipeline');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000a59', 'beheer-controle@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-000000000a59', 'beheer-controle@example.nl', 'admin');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000a59';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000a59", "role": "authenticated", "aal": "aal2"}';
select public.admin_apply_update(q.id) from public.updates_queue q
 where q.place_id in ('00000000-0000-4000-8000-000000000a51', '00000000-0000-4000-8000-000000000a52',
                      '00000000-0000-4000-8000-000000000a53', '00000000-0000-4000-8000-000000000a54')
   and q.status = 'pending';
reset request.jwt.claim.sub;
reset request.jwt.claims;

do $$ declare p public.places; n int; begin
  -- 1. Nieuwe notitie goedgekeurd: notitie veranderd, controle ongewijzigd (zelfde datum en wie, niet "nu")
  select * into p from public.places where slug = 'controle-notitie-nieuw';
  assert p.times_note = 'Uitchecken uiterlijk 11.00 uur', format('notitie niet toegepast (%s)', p.times_note);
  assert p.departure_check = 'bevestigd', format('controle leeggemaakt door notitie (%s)', p.departure_check);
  assert p.departure_checked_at = '2026-11-20 10:00+00', format('controledatum veranderd (%s)', p.departure_checked_at);
  assert p.departure_checked_by = 'beheer', format('gecontroleerd door veranderd (%s)', p.departure_checked_by);
  assert p.status = 'published', format('status veranderd (%s)', p.status);

  -- 2. Notitie gewist: controle (datum zonder oordeel, door eigenaar) blijft precies zoals hij was
  select * into p from public.places where slug = 'controle-notitie-wis';
  assert p.times_note is null, format('notitie niet gewist (%s)', p.times_note);
  assert p.departure_check is null, format('controle-oordeel verzonnen (%s)', p.departure_check);
  assert p.departure_checked_at = '2026-11-21 10:00+00', format('controledatum weg na wissen (%s)', p.departure_checked_at);
  assert p.departure_checked_by = 'eigenaar', format('gecontroleerd door veranderd (%s)', p.departure_checked_by);

  -- 3. Een voorstel voor de tijd zet de controle opnieuw, door beheer en met de datum van nu (zoals voorheen)
  select * into p from public.places where slug = 'controle-regel-nieuw';
  assert p.checkout_until = '10:30', format('tijd niet toegepast (%s)', p.checkout_until);
  assert p.departure_checked_at > '2026-11-22 10:00+00' and p.departure_checked_by = 'beheer',
    format('controle niet vernieuwd (%s, %s)', p.departure_checked_at, p.departure_checked_by);
  assert p.departure_check = 'bevestigd', format('vaste regel niet bevestigd (%s)', p.departure_check);

  -- 4. Zonder eerdere controle komt er ook geen controle bij
  select * into p from public.places where slug = 'controle-zonder';
  assert p.times_note = 'Uitchecken uiterlijk 12.00 uur', format('notitie niet toegepast (%s)', p.times_note);
  assert p.departure_check is null and p.departure_checked_at is null and p.departure_checked_by is null,
    format('controle verzonnen (%s, %s, %s)', p.departure_check, p.departure_checked_at, p.departure_checked_by);

  select count(*) into n from public.updates_queue
   where place_id in ('00000000-0000-4000-8000-000000000a51', '00000000-0000-4000-8000-000000000a52',
                      '00000000-0000-4000-8000-000000000a53', '00000000-0000-4000-8000-000000000a54')
     and status = 'approved';
  assert n = 4, format('verwacht 4 goedgekeurde voorstellen, kreeg %s', n);
end $$;

-- 5. Buiten de inbox (een lezing of een directe wijziging) maakt een andere notitie de controle nog steeds leeg
update public.places set times_note = 'Vertrek tot 11.00 uur' where slug = 'controle-notitie-nieuw';
do $$ declare p public.places; begin
  select * into p from public.places where slug = 'controle-notitie-nieuw';
  assert p.departure_check is null and p.departure_checked_at is null and p.departure_checked_by is null,
    format('trigger maakt de controle niet meer leeg (%s, %s)', p.departure_check, p.departure_checked_at);
end $$;

rollback;
select 'notitie laat vertrekcontrole staan: alle tests geslaagd' as uitkomst;
