-- A10 (20261208200000_autopilot_log): logboek van de autopilot. Meldingen gaan erin via private.autopilot_meld,
-- geheimen en e-mailadressen worden geweigerd, oude meldingen worden opgeruimd en alleen een beheerder leest het
-- overzicht met public.admin_autopilot(). Eén transactie.
\set ON_ERROR_STOP 1
begin;

-- 1. Meldingen van twee runs; de tweede run is klaar
select private.autopilot_meld('claude/bouwer-test-a', 'bouwer', 'start', 'Begonnen', 'A10 autopilot', 'claude/bouwer-test-a', null);
select private.autopilot_meld('claude/bouwer-test-a', 'bouwer', 'mijlpaal', 'PR geopend', null, null, 245);
select private.autopilot_meld('bewaker-test-b', 'bewaker', 'start', null, 'PR''s nakijken', null, null);
select private.autopilot_meld('bewaker-test-b', 'bewaker', 'klaar', '#245 gemerged', null, null, null);

-- 2. Weigeren: onbekende rol of stap, e-mailadres, sleutels, rare runnaam, te lang bericht
do $$
declare
  fout text;
  geval text[];
begin
  foreach geval slice 1 in array array[
    array['r', 'hacker', 'start', 'x'],
    array['r', 'bouwer', 'bezig', 'x'],
    array['r', 'bouwer', 'start', 'Mail naar iemand@voorbeeld.nl gestuurd'],
    array['r', 'bouwer', 'start', 'token sbp_0123456789abcdef'],
    array['r', 'bouwer', 'start', 'ghp_abcdefghijklmnopqrstuvwxyz0123456789'],
    array['r', 'bouwer', 'start', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.x'],
    array['r', 'bouwer', 'start', 'sk-ABCDEFGHIJKLMNOPQRSTUV'],
    array['r', 'bouwer', 'start', 'sleutel sk-ant-api03-abcdefghijklmnop'],
    array['r', 'bouwer', 'start', 'sb_secret_abcdefghijklmnop'],
    array['r', 'bouwer', 'start', 'AKIAABCDEFGHIJKLMNOP'],
    array['sbp_0123456789abcdef', 'bouwer', 'start', 'geheim in de runnaam'],
    array['a b''; drop', 'bouwer', 'start', 'x'],
    array['r', 'bouwer', 'start', repeat('x', 501)]]
  loop
    fout := null;
    begin
      perform private.autopilot_meld(geval[1], geval[2], geval[3], geval[4], null, null, null);
    exception when check_violation then fout := 'check';
    end;
    assert fout = 'check', format('melding hoorde geweigerd te worden: %s', geval);
  end loop;
  -- ook in de taak geen e-mailadres
  fout := null;
  begin
    perform private.autopilot_meld('r', 'bouwer', 'start', null, 'iemand@voorbeeld.nl', null, null);
  exception when check_violation then fout := 'check';
  end;
  assert fout = 'check', 'e-mailadres in de taak hoorde geweigerd te worden';
  -- ook in de branch geen sleutel
  fout := null;
  begin
    perform private.autopilot_meld('r', 'bouwer', 'start', null, null, 'claude/ghp_abcdefghijklmnop', null);
  exception when check_violation then fout := 'check';
  end;
  assert fout = 'check', 'sleutel in de branch hoorde geweigerd te worden';
  -- een gewone zin met een PR-nummer en tijd mag wel, net als woorden als desk-research
  perform private.autopilot_meld('r', 'bouwer', 'mijlpaal', 'npm run check groen, 747 tests, PR #245 om 20:31', 'desk-research-bronnenonderzoek', null, null);
  delete from private.autopilot_log where run = 'r';
end $$;

-- 3. Bewaartermijn: een melding van 91 dagen oud verdwijnt bij de volgende melding
insert into private.autopilot_log (ts, run, rol, stap, bericht) values (now() - interval '91 days', 'oud-run', 'planner', 'klaar', 'oud');
insert into private.autopilot_log (ts, run, rol, stap, bericht) values (now() - interval '8 days', 'vorige-week', 'planner', 'klaar', 'vorige week');
select private.autopilot_meld('claude/bouwer-test-a', 'bouwer', 'mijlpaal', 'Tests groen', null, null, null);
do $$ begin
  assert not exists (select 1 from private.autopilot_log where run = 'oud-run'), 'melding ouder dan 90 dagen niet opgeruimd';
  assert exists (select 1 from private.autopilot_log where run = 'vorige-week'), 'melding van 8 dagen hoort te blijven';
end $$;

-- 3b. Dezelfde run die na een uitkomst opnieuw start, is weer bezig: de oude uitkomst telt niet meer
select private.autopilot_meld('herstart-run', 'planner', 'start', 'eerste keer', null, null, null);
select private.autopilot_meld('herstart-run', 'planner', 'klaar', 'klaar', null, null, null);
select private.autopilot_meld('herstart-run', 'planner', 'start', 'tweede keer', null, null, null);

-- 4. Bezoekers en ingelogde gebruikers kunnen het logboek niet lezen of schrijven. Eerst de rechten zelf (los van het
-- ontbrekende usage op schema private), dan de aanroepen.
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_table_privilege(r, 'private.autopilot_log', 'select, insert, update, delete'), format('%s heeft rechten op het logboek', r);
    assert not has_function_privilege(r, 'private.autopilot_meld(text, text, text, text, text, text, integer)', 'execute'),
      format('%s mag autopilot_meld aanroepen', r);
  end loop;
  assert not has_function_privilege('anon', 'public.admin_autopilot()', 'execute'), 'anon mag admin_autopilot aanroepen';
  assert not has_function_privilege('service_role', 'public.admin_autopilot()', 'execute'), 'service_role mag admin_autopilot aanroepen';
  assert has_function_privilege('authenticated', 'public.admin_autopilot()', 'execute'), 'authenticated hoort admin_autopilot te mogen aanroepen (de functie toetst zelf)';
end $$;
set local role anon;
do $$ begin
  begin
    perform 1 from private.autopilot_log;
    assert false, 'anon leest private.autopilot_log';
  exception when insufficient_privilege then null;
  end;
  begin
    perform private.autopilot_meld('x', 'bouwer', 'start', null, null, null, null);
    assert false, 'anon kan melden';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_autopilot();
    assert false, 'anon roept admin_autopilot aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'beheer-a10@example.nl');
insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-0000000000a1', 'beheer-a10@example.nl', 'admin');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a2', 'gebruiker-a10@example.nl');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated", "aal": "aal2"}';
do $$ begin
  begin
    perform public.admin_autopilot();
    assert false, 'een gewone gebruiker roept admin_autopilot aan';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from private.autopilot_log;
    assert false, 'authenticated leest private.autopilot_log';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 5. De beheerder ziet beide runs met taak, PR, uitkomst en stappen; de run van vorige week valt erbuiten
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "aal": "aal2"}';
do $$
declare
  d jsonb := public.admin_autopilot();
  a jsonb;
  b jsonb;
begin
  select r into a from jsonb_array_elements(d -> 'runs') r where r ->> 'run' = 'claude/bouwer-test-a';
  select r into b from jsonb_array_elements(d -> 'runs') r where r ->> 'run' = 'bewaker-test-b';
  assert jsonb_array_length(d -> 'runs') = 3, format('verwacht 3 runs, kreeg %s', d -> 'runs');
  assert (select r ->> 'uitkomst' from jsonb_array_elements(d -> 'runs') r where r ->> 'run' = 'herstart-run') is null,
    'een run die opnieuw startte, hoort geen oude uitkomst te tonen';
  assert a ->> 'taak' = 'A10 autopilot' and a ->> 'branch' = 'claude/bouwer-test-a' and (a ->> 'pr')::int = 245,
    format('taak, branch of PR van run a klopt niet: %s', a);
  assert a ->> 'uitkomst' is null and a ->> 'last_stap' = 'mijlpaal' and a ->> 'last_bericht' = 'Tests groen',
    format('laatste stap van run a klopt niet: %s', a);
  assert jsonb_array_length(a -> 'stappen') = 3 and a -> 'stappen' -> 0 ->> 'stap' = 'start', format('stappen van run a: %s', a -> 'stappen');
  assert b ->> 'uitkomst' = 'klaar' and b ->> 'rol' = 'bewaker' and b ->> 'taak' = 'PR''s nakijken', format('run b klopt niet: %s', b);
end $$;

-- Zonder tweestap (aal1) geen toegang, ook niet als beheerder
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "aal": "aal1"}';
do $$ begin
  begin
    perform public.admin_autopilot();
    assert false, 'beheerder zonder tweestap roept admin_autopilot aan';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

rollback;
