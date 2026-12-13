-- Backlog 91 (20261213160000_goedkeuren_lockvolgorde): public.admin_apply_update lockt eerst de plek en dan de
-- voorstelrijen, net als public.apply_scrape. Deel 1 controleert in één transactie (rollback) dat goedkeuren nog
-- hetzelfde doet. Deel 2 draait met een tweede sessie (dblink) de echte botsing na: de lezer houdt de plek vast en
-- wijst daarna het voorstel af, terwijl beheer hetzelfde voorstel goedkeurt. Met de oude volgorde gaf dat een
-- deadlock; nu wacht beheer op de plek en krijgt daarna "al afgehandeld". Deel 2 moet committen (de tweede sessie
-- ziet anders niets) en ruimt alles op. Testplekken met status_locked = true.
\set ON_ERROR_STOP 1
\if :{?db_wachtwoord}
\else
  \set db_wachtwoord postgres
\endif

-- Deel 1: functioneel gelijk
begin;
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, departure, checkout_until,
                           sources) values
  ('00000000-0000-4000-8000-000000000b91', 'lockvolgorde-groep', 'Camping Lockvolgorde', 'camping', 52.1, 4.4,
   'https://lock.voorbeeld.nl', 'published', true, 'vrij', null, '{"website_parser": "51"}');
insert into public.updates_queue (id, place_id, field_changed, old_value, new_value, source, reading_id) values
  ('00000000-0000-4000-8000-0000000b9101', '00000000-0000-4000-8000-000000000b91', 'checkout_until', 'null', '"11:00"', 'pipeline', '00000000-0000-4000-8000-0000000b91ff'),
  ('00000000-0000-4000-8000-0000000b9102', '00000000-0000-4000-8000-000000000b91', 'departure', '"vrij"', '"vast"', 'pipeline', '00000000-0000-4000-8000-0000000b91ff');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000b99', 'beheer-lock@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-000000000b99', 'beheer-lock@example.nl', 'admin');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000b99';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000b99", "role": "authenticated", "aal": "aal2"}';

do $$ declare r jsonb; p public.places; n int; fout text; begin
  -- Goedkeuren van de tijd neemt de regel uit dezelfde lezing mee (eerst de regel, dan de tijd)
  r := public.admin_apply_update('00000000-0000-4000-8000-0000000b9101');
  assert r->>'status' = 'approved', format('uitkomst %s', r);
  assert jsonb_array_length(r->'ids') = 2, format('groep niet compleet: %s', r->'ids');
  select * into p from public.places where id = '00000000-0000-4000-8000-000000000b91';
  assert p.departure = 'vast' and p.checkout_until = '11:00', format('niet toegepast (%s, %s)', p.departure, p.checkout_until);
  assert p.departure_checked_by = 'beheer' and p.departure_checked_at is not null, 'vertrekcontrole niet gezet';
  select count(*) into n from public.updates_queue where place_id = p.id and status = 'approved';
  assert n = 2, format('verwacht 2 goedgekeurd, kreeg %s', n);

  -- Een afgehandeld voorstel opnieuw goedkeuren geeft dezelfde melding als voorheen
  begin
    perform public.admin_apply_update('00000000-0000-4000-8000-0000000b9102');
  exception when others then fout := sqlerrm; end;
  assert fout = 'Deze update is al afgehandeld', format('melding bij tweede keer: %s', fout);

  fout := null;
  begin
    perform public.admin_apply_update('00000000-0000-4000-8000-0000000b91aa');
  exception when others then fout := sqlerrm; end;
  assert fout = 'Onbekende update', format('melding bij onbekend: %s', fout);
end $$;

reset request.jwt.claim.sub;
reset request.jwt.claims;
do $$ declare fout text; begin
  begin perform public.admin_apply_update('00000000-0000-4000-8000-0000000b9102');
  exception when insufficient_privilege then fout := sqlerrm; end;
  assert fout = 'Geen toegang', 'zonder beheerrol kan goedkeuren nog';
end $$;
rollback;

-- Deel 2: twee sessies tegelijk. Eerst resten van een afgebroken eerdere run weg (eigen DATABASE_URL buiten CI).
create extension if not exists dblink with schema extensions;
delete from public.places where id in ('00000000-0000-4000-8000-000000000b92', '00000000-0000-4000-8000-000000000b93');
delete from public.admins where user_id = '00000000-0000-0000-0000-000000000b98';
delete from auth.users where id = '00000000-0000-0000-0000-000000000b98';
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, price_eur, sources) values
  ('00000000-0000-4000-8000-000000000b92', 'lockvolgorde-botsing', 'Camping Botsing', 'camping', 52.2, 4.5,
   'https://botsing.voorbeeld.nl', 'published', true, 18, '{"website_parser": "51"}');
insert into public.updates_queue (id, place_id, field_changed, old_value, new_value, source) values
  ('00000000-0000-4000-8000-0000000b9201', '00000000-0000-4000-8000-000000000b92', 'price_eur', '18', 'null', 'pipeline'),
  ('00000000-0000-4000-8000-0000000b9202', '00000000-0000-4000-8000-000000000b92', 'season', 'null', '"april tot oktober"', 'pipeline');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000b98', 'beheer-botsing@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-000000000b98', 'beheer-botsing@example.nl', 'admin');

select extensions.dblink_connect('beheer', format('host=%s port=%s dbname=%s user=%s password=%s',
  coalesce(host(inet_server_addr()), '127.0.0.1'), current_setting('port'), current_database(), current_user, :'db_wachtwoord'));
select extensions.dblink_exec('beheer', $s$set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000b98'$s$);
select extensions.dblink_exec('beheer', $s$set request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000b98", "role": "authenticated", "aal": "aal2"}'$s$);
select extensions.dblink_exec('beheer', $s$set lock_timeout = '20s'$s$);
select extensions.dblink_exec('beheer', $s$set application_name = 'herbouw-lockvolgorde'$s$);

-- 2a. Beheer heeft de plek gelockt vóórdat het op de voorstelrij wacht. Deze sessie houdt de voorstelrij vast.
begin;
select 1 from public.updates_queue where id = '00000000-0000-4000-8000-0000000b9202' for update;
select extensions.dblink_send_query('beheer', $s$select public.admin_apply_update('00000000-0000-4000-8000-0000000b9202')$s$);
do $$ declare i int := 0; vast boolean := false; begin
  loop
    perform pg_stat_clear_snapshot();
    exit when exists (select 1 from pg_stat_activity where application_name = 'herbouw-lockvolgorde' and wait_event_type = 'Lock');
    i := i + 1;
    assert i < 200, 'de beheersessie wacht na 20 s nog niet op een lock';
    perform pg_sleep(0.1);
  end loop;
  begin
    perform 1 from public.places where id = '00000000-0000-4000-8000-000000000b92' for update nowait;
  exception when lock_not_available then vast := true; end;
  assert vast, 'admin_apply_update wacht op de voorstelrij zonder de plek te locken (oude volgorde: deadlock mogelijk met apply_scrape)';
end $$;
commit;
do $$ declare r jsonb; begin
  select t.r into r from extensions.dblink_get_result('beheer') as t(r jsonb);
  assert r->>'status' = 'approved', format('goedkeuren na het wachten mislukte: %s', r);
  assert (select season from public.places where id = '00000000-0000-4000-8000-000000000b92') = 'april tot oktober', 'seizoen niet toegepast';
end $$;
select * from extensions.dblink_get_result('beheer') as t(r jsonb);

-- 2b. De lezer (apply_scrape) lockt de plek en wijst daarna het wis-voorstel af; intussen keurt beheer hetzelfde
-- voorstel goed. Oude volgorde: deadlock. Nu: beheer wacht op de plek, ziet daarna de nieuwe status en meldt
-- "al afgehandeld"; de prijs blijft staan.
begin;
select 1 from public.places where id = '00000000-0000-4000-8000-000000000b92' for update;
select extensions.dblink_send_query('beheer', $s$select public.admin_apply_update('00000000-0000-4000-8000-0000000b9201')$s$);
do $$ declare i int := 0; begin
  loop
    perform pg_stat_clear_snapshot();
    exit when exists (select 1 from pg_stat_activity where application_name = 'herbouw-lockvolgorde' and wait_event_type = 'Lock');
    i := i + 1;
    assert i < 200, 'de beheersessie wacht na 20 s nog niet op een lock';
    perform pg_sleep(0.1);
  end loop;
end $$;
set local lock_timeout = '5s';
update public.updates_queue set status = 'rejected', decided_at = now()
 where id = '00000000-0000-4000-8000-0000000b9201' and status = 'pending';
commit;
do $$ declare r jsonb; fout text; begin
  select t.r into r from extensions.dblink_get_result('beheer', false) as t(r jsonb);
  fout := extensions.dblink_error_message('beheer');
  assert r is null and fout like '%Deze update is al afgehandeld%', format('verwacht "al afgehandeld", kreeg %s / %s', r, fout);
  assert (select price_eur from public.places where id = '00000000-0000-4000-8000-000000000b92') = 18, 'prijs toch gewist';
  assert (select status from public.updates_queue where id = '00000000-0000-4000-8000-0000000b9201') = 'rejected', 'status overschreven';
end $$;
select * from extensions.dblink_get_result('beheer', false) as t(r jsonb);

-- 2c. Review: de plek wordt verwijderd (het voorstel gaat mee via cascade) terwijl beheer op de plek wacht. Dan
-- "Onbekende update", niet een stille goedkeuring.
insert into public.places (id, slug, name, kind, lat, lng, website, status, status_locked, sources) values
  ('00000000-0000-4000-8000-000000000b93', 'lockvolgorde-weg', 'Camping Weg', 'camping', 52.3, 4.6,
   'https://weg.voorbeeld.nl', 'draft', true, '{"website_parser": "51"}');
insert into public.updates_queue (id, place_id, field_changed, old_value, new_value, source) values
  ('00000000-0000-4000-8000-0000000b9301', '00000000-0000-4000-8000-000000000b93', 'season', 'null', '"hele jaar"', 'pipeline');
begin;
select 1 from public.places where id = '00000000-0000-4000-8000-000000000b93' for update;
select extensions.dblink_send_query('beheer', $s$select public.admin_apply_update('00000000-0000-4000-8000-0000000b9301')$s$);
do $$ declare i int := 0; begin
  loop
    perform pg_stat_clear_snapshot();
    exit when exists (select 1 from pg_stat_activity where application_name = 'herbouw-lockvolgorde' and wait_event_type = 'Lock');
    i := i + 1;
    assert i < 200, 'de beheersessie wacht na 20 s nog niet op een lock';
    perform pg_sleep(0.1);
  end loop;
end $$;
delete from public.places where id = '00000000-0000-4000-8000-000000000b93';
commit;
do $$ declare r jsonb; fout text; begin
  select t.r into r from extensions.dblink_get_result('beheer', false) as t(r jsonb);
  fout := extensions.dblink_error_message('beheer');
  assert r is null and fout like '%Onbekende update%', format('verwacht "Onbekende update", kreeg %s / %s', r, fout);
end $$;
select * from extensions.dblink_get_result('beheer', false) as t(r jsonb);

-- Opruimen
select extensions.dblink_disconnect('beheer');
delete from public.updates_queue where place_id = '00000000-0000-4000-8000-000000000b92';
delete from private.field_log where place_id = '00000000-0000-4000-8000-000000000b92';
delete from public.places where id = '00000000-0000-4000-8000-000000000b92';
delete from public.admins where user_id = '00000000-0000-0000-0000-000000000b98';
delete from auth.users where id = '00000000-0000-0000-0000-000000000b98';
drop extension dblink;
select 'goedkeuren lockvolgorde: alle tests geslaagd' as uitkomst;
