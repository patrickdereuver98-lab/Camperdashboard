-- D2 rest (20261212040000_alarmmail): web/scripts/alarm.mjs leest met private.alarm_lees wat de vorige run zag en
-- legt elke run vast met private.alarm_schrijf. Gemeld telt alleen een run waarvan de mail goed afliep; het adres staat
-- in één rij; geen e-mailadres of sleutel in alarm_run; alleen de eigenaar mag erbij. Eén transactie.
\set ON_ERROR_STOP 1
begin;

-- 1. Leeg: geen vorige run, niets gemeld, geen adres; de site-controles uit admin_logs, nieuwste eerst, zonder pending
delete from private.alarm_run;
update private.alarm_instelling set adres = null;
delete from public.admin_logs where kind = 'api' and source = 'site';
insert into public.admin_logs (ts, kind, source, status, message) values
  (now() - interval '40 minutes', 'api', 'site', 'ok', 'HTTP 200'),
  (now() - interval '30 minutes', 'api', 'site', 'failed', 'HTTP 500'),
  (now() - interval '20 minutes', 'api', 'site', 'failed', 'HTTP 500'),
  (now() - interval '10 minutes', 'api', 'site', 'failed', 'time-out'),
  (now(), 'api', 'site', 'pending', null);
do $$
declare l jsonb := private.alarm_lees();
begin
  assert l -> 'vorige_health' = 'null'::jsonb and l -> 'gemeld' = 'null'::jsonb, format('lege stand verwacht: %s', l);
  assert l -> 'adres' = 'null'::jsonb, 'adres hoort leeg te beginnen (vraag P24)';
  assert jsonb_array_length(l -> 'site') = 3, format('drie afgeronde controles verwacht: %s', l -> 'site');
  assert l -> 'site' -> 0 ->> 'bericht' = 'time-out' and l -> 'site' -> 2 ->> 'status' = 'failed', format('volgorde of inhoud fout: %s', l -> 'site');
end $$;

-- 2. Gemeld = de laatste run met verstuurd of niets_nieuw; vorige_health = de allerlaatste run
select private.alarm_schrijf('{"health": {"published": 2500}, "alarmen": [{"sleutel": "site", "bericht": "De site antwoordt niet"}], "mail": "verstuurd", "nieuw": 1}');
select private.alarm_schrijf('{"health": {"published": 2490}, "alarmen": [{"sleutel": "site", "bericht": "De site antwoordt niet"}, {"sleutel": "backup:1", "bericht": "Back-up mislukt"}], "mail": "mislukt", "nieuw": 1, "reden": "Resend gaf HTTP 500: fout bij Resend"}');
-- health() onbereikbaar en geen adres: telt niet als gemeld, en vorige_health blijft die van de run ervoor
select private.alarm_schrijf('{"health": null, "alarmen": [{"sleutel": "health:onbereikbaar", "bericht": "health() is niet op te halen"}], "mail": "geen_adres", "nieuw": 1, "reden": "Geen adres in private.alarm_instelling (vraag P24)"}');
do $$
declare l jsonb := private.alarm_lees();
begin
  assert (l -> 'vorige_health' ->> 'published')::int = 2490, format('vorige_health hoort van de laatste run met health te zijn: %s', l);
  assert jsonb_array_length(l -> 'gemeld') = 1 and l -> 'gemeld' -> 0 ->> 'sleutel' = 'site',
    format('gemeld hoort van de laatste verstuurde run te zijn, niet van de mislukte: %s', l -> 'gemeld');
end $$;

-- 3. Het adres: één rij, een geldig adres wordt bewaard, een ongeldig geweigerd, een tweede rij kan niet
update private.alarm_instelling set adres = 'alarm@example.nl', gewijzigd_at = now();
do $$ begin
  assert private.alarm_lees() ->> 'adres' = 'alarm@example.nl', 'adres niet gelezen';
  begin
    update private.alarm_instelling set adres = 'geen adres';
    assert false, 'ongeldig adres geaccepteerd';
  exception when check_violation then null;
  end;
  begin
    insert into private.alarm_instelling (id, adres) values (false, 'tweede@example.nl');
    assert false, 'tweede rij geaccepteerd';
  exception when check_violation then null;
  end;
end $$;

-- 4a. Gewone alarmtekst gaat erdoor, ook met een kolomnaam als score_location of een foutmelding met HTTP en tijden
select private.alarm_schrijf(jsonb_build_object('alarmen', jsonb_build_array(
  jsonb_build_object('sleutel', 'site', 'bericht', 'De site antwoordt niet: de laatste 3 controles (elke 10 minuten) mislukten (HTTP 200 met doorverwijzing (login of verhuisd?))'),
  jsonb_build_object('sleutel', 'backup:19876543210', 'bericht', 'De wekelijkse back-up van 2026-12-06 is mislukt (GitHub Actions, workflow backup)'),
  jsonb_build_object('sleutel', 'health:Stealth-lezer pakt werk niet op: # plekken', 'bericht', 'Stealth-lezer pakt werk niet op: 4 plekken staan al 26 uur klaar (meer dan 24 uur; workflow Stealth-lezer)'),
  jsonb_build_object('sleutel', 'health:x', 'bericht', 'kolom score_location, departure_visitors en store_document')),
  'mail', 'niets_nieuw', 'reden', 'Resend gaf HTTP 403: zonder eigen domein mailt Resend alleen naar het adres van het account'));

-- 4b. Weigeren: onbekende mailstand, geen lijst, e-mailadres of sleutel in een alarm of reden, te groot
do $$
declare
  geval jsonb;
  fout text;
begin
  foreach geval in array array[
    '{"alarmen": [], "mail": "misschien"}'::jsonb,
    '{"alarmen": {"sleutel": "x"}, "mail": "verstuurd"}',
    '{"alarmen": [{"sleutel": "x", "bericht": "mail naar iemand@voorbeeld.nl"}], "mail": "verstuurd"}',
    '{"alarmen": [], "mail": "mislukt", "reden": "sleutel re_AbCdEfGh1234567890abcdefXYZ geweigerd"}',
    '{"alarmen": [{"sleutel": "x", "bericht": "ghp_abcdefghijklmnopqrstuvwxyz0123456789"}], "mail": "geen_adres"}',
    jsonb_build_object('alarmen', jsonb_build_array(repeat('x', 20001)), 'mail', 'verstuurd')]
  loop
    fout := null;
    begin
      perform private.alarm_schrijf(geval);
    exception when check_violation or not_null_violation then fout := 'geweigerd';
    end;
    assert fout = 'geweigerd', format('run hoorde geweigerd te worden: %s', left(geval::text, 120));
  end loop;
end $$;

-- 5. Een run ouder dan 30 dagen verdwijnt bij de volgende
insert into private.alarm_run (gedraaid_at, alarmen, mail) values (now() - interval '31 days', '[]', 'niets_nieuw');
select private.alarm_schrijf('{"health": null, "alarmen": [], "mail": "niets_nieuw"}');
do $$ begin
  assert not exists (select 1 from private.alarm_run where gedraaid_at < now() - interval '30 days'), 'oude run niet opgeruimd';
  assert (select count(*) from private.alarm_run) = 5, 'de vijf recente runs horen te blijven';
end $$;

-- 6. Rechten: niemand anders dan de eigenaar leest of schrijft
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_table_privilege(r, 'private.alarm_run', 'select, insert, update, delete'), format('%s heeft rechten op alarm_run', r);
    assert not has_table_privilege(r, 'private.alarm_instelling', 'select, insert, update, delete'), format('%s heeft rechten op alarm_instelling', r);
    assert not has_function_privilege(r, 'private.alarm_lees()', 'execute'), format('%s mag alarm_lees aanroepen', r);
    assert not has_function_privilege(r, 'private.alarm_schrijf(jsonb)', 'execute'), format('%s mag alarm_schrijf aanroepen', r);
  end loop;
end $$;

do $$ begin raise notice 'alarmmail geslaagd'; end $$;
rollback;
