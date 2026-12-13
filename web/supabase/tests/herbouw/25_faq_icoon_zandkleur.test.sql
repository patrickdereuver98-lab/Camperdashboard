-- Backlog 92 (20261213140000_faq_icoon_zandkleur): de migratie vervangt alleen de ene zin over het icoon voor onbekend,
-- laat de rest van het antwoord staan en raakt een al herschreven antwoord niet. De herbouw heeft geen FAQ-rijen,
-- dus de test zet er zelf een neer en draait dezelfde update nog eens. Eén transactie, alles terug met rollback.
\set ON_ERROR_STOP 1
begin;

delete from public.faq where id = '48414827-4ab3-44ea-8ef8-8b2d7df8886a';
insert into public.faq (id, category, question, answer, position, published, updated_at)
values ('48414827-4ab3-44ea-8ef8-8b2d7df8886a', 'Herbouw', 'Wat betekenen de icoontjes bij een plek?',
        'Een groen icoontje betekent dat de voorziening er is. Een lichtgrijs icoontje betekent dat we het nog niet weten. De klok laat de vertrektijd zien.',
        1, true, now() - interval '1 day');

\ir ../../migrations/20261213140000_faq_icoon_zandkleur.sql

do $$ declare a text; begin
  select answer into a from public.faq where id = '48414827-4ab3-44ea-8ef8-8b2d7df8886a';
  assert a = 'Een groen icoontje betekent dat de voorziening er is. Een icoontje in zandkleur betekent dat we het nog niet weten. De klok laat de vertrektijd zien.',
    format('onverwacht antwoord: %s', a);
end $$;

-- Nog een keer: verandert niets meer (ook updated_at niet)
update public.faq set updated_at = timestamptz '2026-01-01' where id = '48414827-4ab3-44ea-8ef8-8b2d7df8886a';
\ir ../../migrations/20261213140000_faq_icoon_zandkleur.sql
do $$ begin
  assert (select updated_at from public.faq where id = '48414827-4ab3-44ea-8ef8-8b2d7df8886a') = timestamptz '2026-01-01',
    'tweede keer draaien raakte de rij opnieuw';
end $$;

rollback;
select 'FAQ icoon zandkleur: alle tests geslaagd' as uitkomst;
