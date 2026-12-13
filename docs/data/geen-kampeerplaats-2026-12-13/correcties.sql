-- Backlog 67e (13 december 2026, verslag docs/data/geen-kampeerplaats-2026-12-13.md): vier plekken die gepubliceerd
-- stonden terwijl een camper er geen nacht kan staan. Websites opnieuw gelezen op 13 december 2026 (±04:10 UTC):
--   de-akker-ommeren (bbdeakker.nl): "unieke overnachting in pipowagens", "Tarieven per nacht per pipowagen"; geen
--     kampeer- of camperplaats.
--   de-roerdomp-oost-west-en-middelbeers (deroerdomp.nl): "De leukste groepsaccommodatie van Brabant!"; kamperen kan
--     alleen als groep (menu "Kamperen": Groepskampeerveld, Tipi-dorp, Scoutingveld).
--   vakantiepark-mooi-oavelt-havelte (mooioavelt.nl): "Bij ons kunt u het hele jaar vakantie vieren in uw eigen
--     stacaravan of chalet"; menu "Jaarplaats". Geen plaats voor een nacht.
--   landgoed-wilgenheerd-ulrum (wilgenheerd.nl en /logeren-op-de-camping/): "In 2027 is Wilgenheerd gesloten voor
--     gasten. We nemen een sabbatical". De site gaat op 1 januari 2027 live; het hele jaar dicht.
-- Besluit (productkeuze, veilig en omkeerbaar): status 'draft' met status_locked = true, zodat places_before_write ze
-- niet terug op gepubliceerd zet. Geen ander veld gewijzigd; geen vertrekregel of vertrekcontrole geraakt.
-- Back-up: private.b67e_geen_kampeerplaats_20261213 (mag weg na 13 maart 2027).
-- EENMALIG uitgevoerd op 13 december 2026; niet opnieuw draaien. Terugzetten (alle vier, of met een extra slug-filter):
--   begin; set local vrijstaan.bron = 'beheer';
--   update public.places p set status_locked = b.status_locked, status = b.status
--   from private.b67e_geen_kampeerplaats_20261213 b where p.id = b.id;
--   commit;
--   (met status_locked = false rekent places_before_write de status bij die update zelf opnieuw uit)
-- Wilgenheerd: in januari 2028 de website opnieuw lezen; is de camping weer open, dan zo terugzetten.
begin;
create table private.b67e_geen_kampeerplaats_20261213 as
  select id, slug, status, status_locked, now() as bewaard_op
  from public.places
  where slug in ('de-akker-ommeren', 'de-roerdomp-oost-west-en-middelbeers', 'vakantiepark-mooi-oavelt-havelte',
    'landgoed-wilgenheerd-ulrum');
alter table private.b67e_geen_kampeerplaats_20261213 enable row level security;
revoke all on private.b67e_geen_kampeerplaats_20261213 from anon, authenticated;

-- In de plekgeschiedenis als besluit van beheer, niet als "systeem".
set local vrijstaan.bron = 'beheer';

do $$ declare n int; begin
  update public.places p set status = 'draft', status_locked = true
  where p.slug in ('de-akker-ommeren', 'de-roerdomp-oost-west-en-middelbeers', 'vakantiepark-mooi-oavelt-havelte',
      'landgoed-wilgenheerd-ulrum')
    and p.status = 'published' and not p.status_locked and p.merged_into is null;
  get diagnostics n = row_count; if n <> 4 then raise exception 'naar concept: % rijen (verwacht 4)', n; end if;
end $$;

select slug, status, status_locked from public.places
where slug in (select slug from private.b67e_geen_kampeerplaats_20261213) order by slug;
commit;
