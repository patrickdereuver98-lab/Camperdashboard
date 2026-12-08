-- A2 (20261208230000_statusbalk): admin_dashboard() geeft de bronnen voor de statusbalk in de sleutel 'status'.
-- Back-up en deploy komen uit de laatste afgeronde melding in admin_logs (zonder melding: null, nooit een verzonnen
-- datum), admin_logs aanvaardt kind 'backup', en de functie blijft alleen voor beheerders met tweestap. Eén transactie.
\set ON_ERROR_STOP 1
begin;

-- 1. kind 'backup' mag, een onbekende soort niet
insert into public.admin_logs (ts, kind, source, status, message) values
  (now() - interval '3 days', 'backup', 'backup.yml', 'ok', 'Back-up en hersteltest geslaagd'),
  (now() - interval '1 hour', 'backup', 'backup.yml', 'pending', 'loopt nog'),
  (now() - interval '2 hours', 'deploy', 'vercel', 'ok', 'Productie bijgewerkt');
do $$ begin
  begin
    insert into public.admin_logs (kind, source, status) values ('onbekend', 'x', 'ok');
    assert false, 'admin_logs aanvaardt een onbekende kind';
  exception when check_violation then null;
  end;
end $$;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'beheer-a2@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000b1', 'beheer-a2@example.nl', 'admin');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b2', 'gebruiker-a2@example.nl');

-- 2. Een beheerder met tweestap krijgt 'status' met alle sleutels; back-up is de laatste afgeronde, niet de lopende
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "aal": "aal2"}';
do $$
declare
  d jsonb := public.admin_dashboard();
  s jsonb := d -> 'status';
begin
  assert s is not null, 'admin_dashboard() mist de sleutel status';
  assert s ?& array['web_last', 'stealth_last', 'scrape_paused', 'rem_paused_at', 'backup', 'deploy'],
    format('status mist sleutels: %s', s);
  assert jsonb_typeof(s -> 'scrape_paused') = 'boolean', format('scrape_paused is geen boolean: %s', s -> 'scrape_paused');
  assert s -> 'backup' ->> 'status' = 'ok' and s -> 'backup' ->> 'message' = 'Back-up en hersteltest geslaagd',
    format('back-up hoort de laatste afgeronde melding te zijn: %s', s -> 'backup');
  assert s -> 'deploy' ->> 'status' = 'ok', format('deploy klopt niet: %s', s -> 'deploy');
  -- De bestaande sleutels blijven (achterwaarts compatibel voor de tellers in shell.tsx en ui.tsx)
  assert d ?& array['generated_at', 'core', 'drafts', 'queues', 'apis', 'jobs', 'errors', 'activity', 'updates'],
    'admin_dashboard() mist een bestaande sleutel';
end $$;
reset role;

-- 3. Zonder meldingen: back-up en deploy zijn null
delete from public.admin_logs where kind in ('backup', 'deploy');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "aal": "aal2"}';
do $$
declare s jsonb := public.admin_dashboard() -> 'status';
begin
  assert jsonb_typeof(s -> 'backup') = 'null' and jsonb_typeof(s -> 'deploy') = 'null',
    format('zonder melding hoort back-up en deploy null te zijn: %s', s);
end $$;

-- 4. Een gewone gebruiker en een beheerder zonder tweestap komen er niet in; anon mag de functie niet aanroepen
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "aal": "aal2"}';
do $$ begin
  begin
    perform public.admin_dashboard();
    assert false, 'een gewone gebruiker roept admin_dashboard aan';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "aal": "aal1"}';
do $$ begin
  begin
    perform public.admin_dashboard();
    assert false, 'beheerder zonder tweestap roept admin_dashboard aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
do $$ begin
  assert not has_function_privilege('anon', 'public.admin_dashboard()', 'execute'), 'anon mag admin_dashboard aanroepen';
  assert (select proconfig from pg_proc where oid = 'public.admin_dashboard()'::regprocedure) = array['search_path=""'],
    'admin_dashboard heeft geen vaste lege search_path';
end $$;

rollback;
