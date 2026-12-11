-- A5 (20261211140000_github_stand): momentopname van GitHub voor de Updates-zone. Schrijven via
-- private.github_stand_schrijf, vorm en geheimen worden gecontroleerd, oude rijen opgeruimd en alleen een beheerder
-- (met tweestap) leest de laatste met public.admin_github_stand(). Eén transactie.
\set ON_ERROR_STOP 1
begin;

-- 1. Zonder momentopname: een beheerder krijgt een lege stand, geen verzonnen waarde
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'beheer-a5@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000b1', 'beheer-a5@example.nl', 'admin');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b2', 'gebruiker-a5@example.nl');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "aal": "aal2"}';
do $$
declare d jsonb := public.admin_github_stand();
begin
  assert d ->> 'generated_at' is not null and d -> 'opgehaald_at' = 'null'::jsonb and d -> 'stand' = 'null'::jsonb,
    format('zonder momentopname hoort de stand leeg te zijn: %s', d);
end $$;
reset role;

-- 2. Twee momentopnamen; een van 8 dagen oud verdwijnt bij de volgende
insert into private.github_stand (opgehaald_at, data)
values (now() - interval '8 days', '{"pulls": [], "deploys": [], "dependabot": null, "fouten": [], "oud": true}');
select private.github_stand_schrijf('{"pulls": [{"nummer": 300, "titel": "eerste"}], "deploys": [], "dependabot": null, "fouten": []}');
select private.github_stand_schrijf(jsonb_build_object(
  'pulls', jsonb_build_array(jsonb_build_object('nummer', 317, 'titel', 'T6 (backlog 55): herlees-portie 3', 'ci', 'groen',
                                                'mergeable', 'clean', 'toegevoegd', 484, 'verwijderd', 4)),
  'deploys', jsonb_build_array(jsonb_build_object('omgeving', 'Production', 'sha', '2094b38', 'stand', 'success')),
  'dependabot', jsonb_build_object('meldingen', null, 'reden', 'Dependabot-meldingen staan uit in de repo'),
  'fouten', '[]'::jsonb));
do $$ begin
  assert not exists (select 1 from private.github_stand where data ? 'oud'), 'momentopname ouder dan 7 dagen niet opgeruimd';
  assert (select count(*) from private.github_stand) = 2, 'beide nieuwe momentopnamen horen te blijven';
end $$;

-- 3. Weigeren: geen object, ontbrekende sleutel, verkeerd type, e-mailadres, sleutelvormen, te groot
do $$
declare
  fout text;
  geval jsonb;
begin
  foreach geval in array array[
    '[]'::jsonb,
    '{"pulls": [], "deploys": [], "dependabot": null}',
    '{"pulls": "veel", "deploys": [], "dependabot": null, "fouten": []}',
    '{"pulls": [], "deploys": [], "dependabot": null, "fouten": null}',
    '{"pulls": [{"titel": "mail iemand@voorbeeld.nl"}], "deploys": [], "dependabot": null, "fouten": []}',
    '{"pulls": [{"titel": "ghp_abcdefghijklmnopqrstuvwxyz0123456789"}], "deploys": [], "dependabot": null, "fouten": []}',
    '{"pulls": [], "deploys": [], "dependabot": null, "fouten": [{"reden": "token sbp_0123456789abcdef"}]}',
    '{"pulls": [], "deploys": [{"sha": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"}], "dependabot": null, "fouten": []}',
    jsonb_build_object('pulls', jsonb_build_array(repeat('x', 200001)), 'deploys', '[]'::jsonb, 'dependabot', null, 'fouten', '[]'::jsonb)]
  loop
    fout := null;
    begin
      perform private.github_stand_schrijf(geval);
    exception when check_violation then fout := 'check';
    end;
    assert fout = 'check', format('momentopname hoorde geweigerd te worden: %s', left(geval::text, 120));
  end loop;
end $$;

-- 4. Rechten: niemand anders dan de eigenaar schrijft of leest de tabel; authenticated mag de RPC aanroepen (die toetst zelf)
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_table_privilege(r, 'private.github_stand', 'select, insert, update, delete'), format('%s heeft rechten op github_stand', r);
    assert not has_function_privilege(r, 'private.github_stand_schrijf(jsonb)', 'execute'), format('%s mag github_stand_schrijf aanroepen', r);
  end loop;
  assert not has_function_privilege('anon', 'public.admin_github_stand()', 'execute'), 'anon mag admin_github_stand aanroepen';
  assert not has_function_privilege('service_role', 'public.admin_github_stand()', 'execute'), 'service_role mag admin_github_stand aanroepen';
  assert has_function_privilege('authenticated', 'public.admin_github_stand()', 'execute'), 'authenticated hoort admin_github_stand te mogen aanroepen';
end $$;
set local role anon;
do $$ begin
  begin
    perform public.admin_github_stand();
    assert false, 'anon roept admin_github_stand aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "aal": "aal2"}';
do $$ begin
  begin
    perform public.admin_github_stand();
    assert false, 'een gewone gebruiker roept admin_github_stand aan';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from private.github_stand;
    assert false, 'authenticated leest private.github_stand';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 5. De beheerder ziet de nieuwste momentopname met het moment van ophalen
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "aal": "aal2"}';
do $$
declare d jsonb := public.admin_github_stand();
begin
  assert (d -> 'stand' -> 'pulls' -> 0 ->> 'nummer')::int = 317, format('niet de nieuwste momentopname: %s', d);
  assert d -> 'stand' -> 'dependabot' -> 'meldingen' = 'null'::jsonb, 'Dependabot uit hoort null te blijven, geen 0';
  assert (d ->> 'opgehaald_at')::timestamptz <= (d ->> 'generated_at')::timestamptz, format('opgehaald_at klopt niet: %s', d);
end $$;

-- Zonder tweestap (aal1) geen toegang, ook niet als beheerder
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "aal": "aal1"}';
do $$ begin
  begin
    perform public.admin_github_stand();
    assert false, 'beheerder zonder tweestap roept admin_github_stand aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$ begin raise notice 'github_stand geslaagd'; end $$;
rollback;
