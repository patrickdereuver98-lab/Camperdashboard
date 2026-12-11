-- R76 (20261208150000_limieten_per_afzender): limieten per afzender (gehasht IP) vóór de globale bovengrens.
-- Eén transactie; de header zet PostgREST bij elke aanroep, hier met set_config.
\set ON_ERROR_STOP 1
begin;

insert into public.places (name, slug, lat, lng, status, status_locked)
values ('Herbouw limieten', 'herbouw-limieten', 52.4, 5.4, 'published', true);

-- Afzender kiezen voor de volgende aanroepen
create function pg_temp.als(ip text) returns void language sql as $$
  select set_config('request.headers', case when ip is null then '{}' else jsonb_build_object('cf-connecting-ip', ip)::text end, true);
$$;

-- Hulp: lukt deze aanroep? (true) of geeft hij een fout met deze tekst? (false)
create function pg_temp.inzending(vertrek boolean) returns text language plpgsql as $$
begin
  perform public.submit_place('correctie', (select id from public.places where slug = 'herbouw-limieten'),
    case when vertrek then '{"onderwerp":"vertrektijd","vertrek":"vast","vertrek_uiterlijk":"11:00"}'::jsonb
         else '{"onderwerp":"voorziening","veld":"stroom"}'::jsonb end, null, null);
  return 'ok';
exception when others then
  return sqlerrm;
end $$;

-- 1. Hash: zelfde adres gelijk, ander adres anders, IPv6 per /56, zonder header geen hash, ongeldig adres geen hash
do $$
declare a text; b text; c text; d text; e text;
begin
  perform pg_temp.als('203.0.113.7');   a := private.client_hash();
  perform pg_temp.als('203.0.113.8');   b := private.client_hash();
  perform pg_temp.als('2001:db8:1:aa:aaaa::1');  c := private.client_hash();
  perform pg_temp.als('2001:db8:1:ab:bbbb::9');  d := private.client_hash();
  assert a is not null and a <> b, 'twee IPv4-adressen kregen dezelfde hash of geen';
  assert c = d, 'twee adressen in dezelfde /56 moeten één afzender zijn';
  assert c <> a, 'IPv6 en IPv4 mogen niet samenvallen';
  assert a !~ '203\.0\.113', 'de hash bevat het adres';
  perform pg_temp.als(null);  e := private.client_hash();
  assert e is null, 'zonder header hoort er geen hash te zijn';
  perform set_config('request.headers', '{"cf-connecting-ip":"geen-adres"}', true);
  assert private.client_hash() is null, 'een ongeldig adres hoort geen hash te geven';
  perform set_config('request.headers', 'geen json', true);
  assert private.client_hash() is null, 'kapotte header hoort geen fout te geven';
  -- x-forwarded-for en x-real-ip zijn te vervalsen en tellen dus niet mee
  perform set_config('request.headers', '{"x-forwarded-for":"198.51.100.9","x-real-ip":"198.51.100.9"}', true);
  assert private.client_hash() is null, 'x-forwarded-for en x-real-ip horen niet te tellen';
  -- een vervalste x-real-ip verandert de afzender niet
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.7","x-real-ip":"198.51.100.9"}', true);
  assert private.client_hash() = a, 'cf-connecting-ip hoort te winnen';
  -- backlog 2: ook een vervalste x-forwarded-for (los of als lijst) verandert de afzender niet
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.7","x-forwarded-for":"198.51.100.9, 203.0.113.8"}', true);
  assert private.client_hash() = a, 'een vervalste x-forwarded-for verandert de afzender';
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.7","x-forwarded-for":"203.0.113.8","true-client-ip":"203.0.113.8","forwarded":"for=203.0.113.8"}', true);
  assert private.client_hash() = a, 'andere adresheaders mogen de afzender niet veranderen';
  -- IPv4-adres als IPv4-mapped IPv6 geeft geen fout
  perform set_config('request.headers', '{"cf-connecting-ip":"::ffff:203.0.113.7"}', true);
  assert private.client_hash() is not null, 'IPv4-mapped adres hoort een hash te geven';
  -- er is hooguit één zout, van vandaag
  assert (select count(*) from private.rate_salt) = 1 and (select dag from private.rate_salt) = (now() at time zone 'utc')::date,
    'alleen het zout van vandaag hoort te bestaan';
  -- een oud zout wordt bij de volgende hash gewist en vervangen door dat van vandaag
  update private.rate_salt set dag = dag - 1;
  perform private.client_hash();
  assert (select count(*) from private.rate_salt) = 1 and (select dag from private.rate_salt) = (now() at time zone 'utc')::date,
    'het zout van gisteren hoort gewist te zijn';
end $$;

-- 2. submit_place: afzender A krijgt 10 gewone inzendingen per uur, de 11e niet; afzender B wel; de globale teller
--    telt alleen wat erdoor kwam
do $$
declare i int; r text; g_voor int; g_na int;
begin
  perform pg_temp.als('198.51.100.1');
  for i in 1..10 loop
    r := pg_temp.inzending(false);
    assert r = 'ok', format('inzending %s van A: %s', i, r);
  end loop;
  r := pg_temp.inzending(false);
  assert r like 'Je hebt veel ingestuurd%', 'de 11e inzending van A moest op zijn eigen limiet stranden: ' || r;
  select coalesce(sum(hits), 0) into g_voor from private.rate_counter where bucket = 'submit:uur';
  for i in 1..3 loop
    assert pg_temp.inzending(false) like 'Je hebt veel ingestuurd%', 'A blijft geblokkeerd';
  end loop;
  select coalesce(sum(hits), 0) into g_na from private.rate_counter where bucket = 'submit:uur';
  assert g_voor = 10 and g_na = 10, format('geblokkeerde pogingen van A mogen de globale ruimte niet verbruiken (%s, %s)', g_voor, g_na);

  perform pg_temp.als('198.51.100.2');
  assert pg_temp.inzending(false) = 'ok', 'afzender B moet gewoon kunnen insturen terwijl A geblokkeerd is';

  -- zonder bekend adres geldt alleen de globale grens: teller naar 59, dan 60e ok en 61e geweigerd
  perform pg_temp.als(null);
  update private.rate_counter set hits = 59 where bucket = 'submit:uur';
  assert pg_temp.inzending(false) = 'ok', 'zonder adres hoort de globale grens te gelden (60e)';
  assert pg_temp.inzending(false) like 'Het is even erg druk%', 'globale grens 60 per uur werkt nog';
end $$;

-- 3. Vertrektijden hebben een eigen, ruimere limiet per afzender (30 per uur), los van de gewone inzendingen
do $$
declare i int; r text;
begin
  perform pg_temp.als('198.51.100.1');   -- A zit al aan zijn gewone limiet
  for i in 1..30 loop
    r := pg_temp.inzending(true);
    assert r = 'ok', format('vertrektijd %s van A: %s', i, r);
  end loop;
  assert pg_temp.inzending(true) like 'Je hebt veel ingestuurd%', 'de 31e vertrektijd van A hoort te stranden';
  perform pg_temp.als('198.51.100.3');
  assert pg_temp.inzending(true) = 'ok', 'andere afzender kan nog vertrektijden doorgeven';
end $$;

-- 4. create_ticket: 5 per uur per afzender
do $$
declare i int; r text;
begin
  perform pg_temp.als('198.51.100.4');
  for i in 1..5 loop
    perform public.create_ticket('Test Tester', format('t%s@example.nl', i), 'Vraag over limiet', 'vraag', 'Dit is een testbericht voor de limiet.');
  end loop;
  begin
    perform public.create_ticket('Test Tester', 't6@example.nl', 'Vraag over limiet', 'vraag', 'Dit is een testbericht voor de limiet.');
    assert false, 'het zesde bericht van één afzender had moeten stranden';
  exception when others then
    assert sqlerrm like 'Er is veel verstuurd vanaf deze verbinding%', 'verkeerde fout: ' || sqlerrm;
  end;
  perform pg_temp.als('198.51.100.5');
  perform public.create_ticket('Test Tester', 't7@example.nl', 'Vraag over limiet', 'vraag', 'Dit is een testbericht voor de limiet.');
end $$;

-- 5. track: 120 per minuut per afzender; daarna stil weggelaten (geen fout), andere afzender niet geraakt
do $$
declare i int; n0 int; n1 int;
begin
  select count(*) into n0 from public.events where name = 'page_view';
  perform pg_temp.als('198.51.100.6');
  for i in 1..125 loop
    perform public.track('page_view', '/', '{}'::jsonb, 'herbouw-sessie');
  end loop;
  select count(*) into n1 from public.events where name = 'page_view';
  assert n1 - n0 = 120, format('track: 120 per afzender per minuut, kreeg %s', n1 - n0);
  perform pg_temp.als('198.51.100.7');
  perform public.track('page_view', '/', '{}'::jsonb, 'herbouw-sessie-2');
  select count(*) into n0 from public.events where name = 'page_view';
  assert n0 = n1 + 1, 'andere afzender hoort gewoon geteld te worden';
  -- geblokkeerde pogingen van afzender 6 verbruiken niets van de globale teller: 120 + 1 van afzender 7
  assert (select sum(hits) from private.rate_counter where bucket = 'track:min') = 121,
    'globale track:min telt ook geblokkeerde pogingen mee';
  -- globale grens vol: nieuwe afzenders maken geen rij aan
  update private.rate_counter set hits = 300 where bucket = 'track:min';
  perform pg_temp.als('198.51.100.8');
  perform public.track('page_view', '/', '{}'::jsonb, 'herbouw-sessie-3');
  assert not exists (select 1 from private.rate_counter where bucket like 'track:min:ip:%'
                     and bucket = 'track:min:ip:' || private.client_hash()), 'globaal vol, toch een rij per afzender';
  select count(*) into n1 from public.events where name = 'page_view';
  assert n1 = n0, 'bij een volle globale grens hoort track niets op te slaan';
end $$;

-- 6. Geen adres in de opslag, geen hash in het logboek, alleen via de private functies bereikbaar
do $$
begin
  assert not exists (select 1 from private.rate_counter where bucket ~ '198\.51\.100|203\.0\.113|2001:db8'),
    'een IP-adres staat in rate_counter';
  assert not exists (select 1 from private.rate_counter where bucket like '%:ip:%' and length(split_part(bucket, ':ip:', 2)) <> 24),
    'hash heeft niet de verwachte vorm';
  assert not exists (select 1 from public.app_logs where message ~ ':ip:' or context::text ~ ':ip:'),
    'de hash staat in het logboek';
  assert not has_function_privilege('anon', 'private.client_hash()', 'execute'), 'anon mag client_hash uitvoeren';
  assert not has_function_privilege('anon', 'private.rate_take_client(text,integer,interval)', 'execute'), 'anon mag rate_take_client uitvoeren';
  assert not has_function_privilege('authenticated', 'private.client_hash()', 'execute'), 'authenticated mag client_hash uitvoeren';
  assert not has_function_privilege('authenticated', 'private.rate_take_client(text,integer,interval)', 'execute'), 'authenticated mag rate_take_client uitvoeren';
  assert not has_function_privilege('anon', 'private.rate_full(text,integer,interval)', 'execute'), 'anon mag rate_full uitvoeren';
  assert not has_table_privilege('anon', 'private.rate_salt', 'select'), 'anon leest het zout';
  assert has_function_privilege('anon', 'public.track(text,text,jsonb,text)', 'execute')
     and has_function_privilege('anon', 'public.submit_place(text,uuid,jsonb,text,text)', 'execute')
     and has_function_privilege('anon', 'public.create_ticket(text,text,text,text,text,uuid)', 'execute'),
    'de publieke functies zijn hun rechten voor anon kwijt';
end $$;

rollback;
select 'limieten per afzender: alle tests geslaagd' as uitkomst;
