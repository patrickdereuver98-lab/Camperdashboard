-- Taak 32 (20261210050000_bewaartermijnen_beheer): apply_retention() kort verwijderde_plekken na zes maanden in tot
-- gegevens zonder persoonsgegevens, gooit ze na 24 maanden weg en ruimt audit_log na 24 maanden op. Geen plekken nodig.
-- Eén transactie.
\set ON_ERROR_STOP 1
begin;

insert into private.verwijderde_plekken (id, osm_type, osm_id, slug, name, website, reden, gegevens, removed_at) values
  ('00000000-0000-0000-0000-00000000b301', 'node', 993201, 'herbouw-b32-recent', 'Recent', null, 'geen website',
   '{"kind": "camping", "lat": 52.1, "lng": 5.1, "email": "a@voorbeeld.nl", "phone": "0301234567", "street": "Dorpsstraat 1"}',
   now() - interval '1 month'),
  ('00000000-0000-0000-0000-00000000b302', 'node', 993202, 'herbouw-b32-oud', 'Oud', 'https://oud.nl', 'geen website',
   '{"kind": "camping", "lat": 52.2, "lng": 5.2, "town": "Ergens", "province": "Utrecht", "status": "draft",
     "created_at": "2026-01-01", "email": "b@voorbeeld.nl", "phone": "0307654321", "street": "Kerkweg 2",
     "postcode": "1234 AB", "operator": "J. Jansen", "sources": {"osm": {"contact:email": "b@voorbeeld.nl"}}}',
   now() - interval '7 months'),
  ('00000000-0000-0000-0000-00000000b303', 'node', 993203, 'herbouw-b32-weg', 'Weg', null, 'geen website',
   '{"kind": "camping", "lat": 52.3, "lng": 5.3}', now() - interval '25 months'),
  -- Al ingekort: telt niet opnieuw mee
  ('00000000-0000-0000-0000-00000000b304', 'node', 993204, 'herbouw-b32-kort', 'Kort', null, 'geen website',
   '{"kind": "camping", "lat": 52.4, "lng": 5.4}', now() - interval '8 months'),
  -- Geen object (array): wordt overgeslagen en laat de hele run niet vallen
  ('00000000-0000-0000-0000-00000000b305', 'node', 993205, 'herbouw-b32-array', 'Array', null, 'geen website',
   '[1, 2]', now() - interval '8 months');

insert into public.audit_log (ts, action, entity, entity_id, actor_email) values
  (now() - interval '1 month', 'herbouw_b32', 'places', 'recent', 'beheer@voorbeeld.nl'),
  (now() - interval '23 months', 'herbouw_b32', 'places', 'bijna', 'beheer@voorbeeld.nl'),
  (now() - interval '25 months', 'herbouw_b32', 'places', 'oud', 'beheer@voorbeeld.nl');

create temp table b32_eerste as select private.apply_retention() as r;

do $$ declare g jsonb; r jsonb := (select r from b32_eerste); begin
  -- Recent (blokkade loopt nog): alles blijft, ook e-mail en telefoon
  select gegevens into g from private.verwijderde_plekken where id = '00000000-0000-0000-0000-00000000b301';
  assert g ? 'email' and g ? 'phone' and g ? 'street', format('recente rij te vroeg ingekort (%s)', g);

  -- Na zes maanden: alleen de vaste sleutels; e-mail, telefoon, adres, beheerder en bronnen weg
  select gegevens into g from private.verwijderde_plekken where id = '00000000-0000-0000-0000-00000000b302';
  assert g is not null, 'rij van 7 maanden verdwenen (hoort tot 24 maanden te blijven)';
  assert g = '{"kind": "camping", "lat": 52.2, "lng": 5.2, "town": "Ergens", "province": "Utrecht", "status": "draft",
               "created_at": "2026-01-01"}'::jsonb, format('rij van 7 maanden niet goed ingekort (%s)', g);
  assert g::text !~ '@', 'e-mailadres staat nog in de ingekorte gegevens';
  -- De kolommen zelf (naam, website, reden) blijven: dat is het spoor
  assert (select website from private.verwijderde_plekken where id = '00000000-0000-0000-0000-00000000b302') = 'https://oud.nl',
         'kolom website gewist';

  -- Na 24 maanden weg
  assert not exists (select 1 from private.verwijderde_plekken where id = '00000000-0000-0000-0000-00000000b303'),
         'rij van 25 maanden niet opgeruimd';

  -- audit_log: 24 maanden
  assert exists (select 1 from public.audit_log where action = 'herbouw_b32' and entity_id = 'recent'), 'recente auditregel weg';
  assert exists (select 1 from public.audit_log where action = 'herbouw_b32' and entity_id = 'bijna'), 'auditregel van 23 maanden weg';
  assert not exists (select 1 from public.audit_log where action = 'herbouw_b32' and entity_id = 'oud'), 'auditregel van 25 maanden niet opgeruimd';

  -- De uitkomst telt de nieuwe blokken (en de bestaande sleutels blijven)
  assert (r->>'verwijderde_plekken_ingekort')::int >= 1 and (r->>'verwijderde_plekken')::int >= 1 and (r->>'audit_log')::int >= 1,
         format('uitkomst telt de nieuwe blokken niet (%s)', r);
  assert r ? 'events' and r ? 'app_logs' and r ? 'cron_runs', format('bestaande sleutels kwijt (%s)', r);
end $$;

-- Tweede keer: niets meer in te korten, de ingekorte rij blijft gelijk
do $$ declare r jsonb := private.apply_retention(); begin
  assert (r->>'verwijderde_plekken_ingekort')::int = 0, format('tweede ronde kortte opnieuw in (%s)', r);
  assert (select gegevens from private.verwijderde_plekken where id = '00000000-0000-0000-0000-00000000b304')
         = '{"kind": "camping", "lat": 52.4, "lng": 5.4}'::jsonb, 'al ingekorte rij veranderd';
  assert (select gegevens from private.verwijderde_plekken where id = '00000000-0000-0000-0000-00000000b305') = '[1, 2]'::jsonb,
         'gegevens zonder object veranderd';
end $$;

-- De blokkade op opnieuw aanmaken werkt nog voor de recente rij (zes maanden, R68)
insert into public.places (name, slug, lat, lng, osm_type, osm_id) values ('Recent terug', 'herbouw-b32-terug', 52.1, 5.1, 'node', 993201);
do $$ begin
  assert not exists (select 1 from public.places where slug = 'herbouw-b32-terug'), 'blokkade werkt niet meer na de bewaartermijn';
end $$;

rollback;
select 'bewaartermijnen beheer: alle tests geslaagd' as uitkomst;
