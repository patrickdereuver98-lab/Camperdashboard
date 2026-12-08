-- R75 (20261208170000_plekcontact_apart, 20261208170100_contactvelden_dicht): anon en ingelogde bezoekers lezen
-- email, phone en sources van places niet meer; contact komt per plek via place_contact(); beheer leest via places_beheer.
\set ON_ERROR_STOP 1
begin;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'beheer-r75@example.nl'), ('00000000-0000-0000-0000-0000000000d2', 'bezoeker-r75@example.nl');
insert into public.admins (user_id, email) values ('00000000-0000-0000-0000-0000000000d1', 'beheer-r75@example.nl');

-- Testplekken vastgezet (status_locked), zodat de publicatieregels ze niet terugzetten
insert into public.places (name, slug, lat, lng, status, status_locked, departure, checkout_until, phone, email)
values ('Herbouw contact open', 'herbouw-contact-open', 52.5, 5.5, 'published', true, 'vast', '11:00', '0612345678', 'open@example.nl'),
       ('Herbouw contact concept', 'herbouw-contact-concept', 52.6, 5.6, 'draft', true, 'vast', '11:00', '0687654321', 'concept@example.nl');

-- ── anon ───────────────────────────────────────────────────────────────────────────────────────────────────────
set local role anon;
do $$ declare r record; n int; begin
  begin perform email from public.places; raise exception 'anon leest places.email';
  exception when insufficient_privilege then null; end;
  begin perform phone from public.places; raise exception 'anon leest places.phone';
  exception when insufficient_privilege then null; end;
  begin perform sources from public.places; raise exception 'anon leest places.sources';
  exception when insufficient_privilege then null; end;
  begin perform * from public.places; raise exception 'anon leest places.* (met contactvelden)';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.places_beheer; raise exception 'anon leest places_beheer';
  exception when insufficient_privilege then null; end;

  -- De gewone kolommen blijven leesbaar
  assert (select name from public.places where slug = 'herbouw-contact-open') = 'Herbouw contact open', 'anon leest places.name niet meer';

  -- Contact per plek: alleen gepubliceerd
  select * into r from public.place_contact('herbouw-contact-open');
  assert r.phone = '0612345678' and r.email = 'open@example.nl', 'place_contact geeft het contact van een gepubliceerde plek niet';
  select count(*) into n from public.place_contact('herbouw-contact-concept');
  assert n = 0, 'place_contact geeft contact van een concept';
  select count(*) into n from public.place_contact('bestaat-niet');
  assert n = 0, 'place_contact geeft iets voor een onbekende plek';

  -- Kaartfunctie werkt zonder leesrecht op de contactkolommen en geeft ze leeg terug
  select count(*) into n from public.places_in_bbox(5.4, 52.4, 5.7, 52.7) where slug = 'herbouw-contact-open';
  assert n = 1, 'places_in_bbox mist de gepubliceerde plek';
  select count(*) into n from public.places_in_bbox(5.4, 52.4, 5.7, 52.7) where slug = 'herbouw-contact-concept';
  assert n = 0, 'places_in_bbox geeft een concept';
  select count(*) into n from public.places_in_bbox(5.4, 52.4, 5.7, 52.7) where email is not null or phone is not null or sources is not null;
  assert n = 0, 'places_in_bbox lekt contactvelden of bronnen';
end $$;
reset role;

-- ── ingelogd, geen beheerder ───────────────────────────────────────────────────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d2', true);
do $$ begin
  begin perform email from public.places; raise exception 'ingelogde bezoeker leest places.email';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from public.places_beheer) = 0, 'places_beheer geeft rijen aan een niet-beheerder';
  begin
    insert into public.places_beheer (name, slug, lat, lng, status, status_locked) values ('Niet-beheerder', 'herbouw-niet-beheerder', 52.7, 5.7, 'published', true);
    raise exception 'niet-beheerder schrijft via places_beheer';
  exception when insufficient_privilege then null; end;
  begin
    update public.places_beheer set name = 'x';
    raise exception 'niet-beheerder wijzigt via places_beheer';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ── beheerder ──────────────────────────────────────────────────────────────────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal2"}', true);
do $$ begin
  assert (select email from public.places_beheer where slug = 'herbouw-contact-concept') = 'concept@example.nl', 'beheer leest het contact van een concept niet';
  update public.places set email = 'nieuw@example.nl', phone = '0611111111' where slug = 'herbouw-contact-open';
  assert (select email from public.places_beheer where slug = 'herbouw-contact-open') = 'nieuw@example.nl', 'beheer kan het contact niet meer wijzigen';
end $$;
reset role;

rollback;
select 'contactvelden dicht: alle tests geslaagd' as uitkomst;
