-- Backlog 79 (12 december 2026): verouderde tijdnotities, gemaakt door besluiten.py. Elke update controleert dat
-- het citaat letterlijk in de bewaarde tekst staat en dat de oude tijd er nog staat. Elk aangeraakt veld krijgt een
-- slot in sources.beheer (R61). De vertrekcontrole wordt na de update teruggezet zoals hij was (de trigger
-- places_before_write leegt hem als de notitie verandert; beheer keek alleen naar de notitie, backlog 75).
-- Back-up: private.b79_tijdnotitie_20261212. EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien.
-- Terugzetten:
--   update public.places p set checkout_until = b.checkout_until, times_note = b.times_note, sources = b.sources
--     from private.b79_tijdnotitie_20261212 b where p.id = b.id;
--   daarna apart (de trigger leegt de controle in dezelfde update): update public.places p set
--     departure_check = b.departure_check, departure_checked_at = b.departure_checked_at,
--     departure_checked_by = b.departure_checked_by from private.b79_tijdnotitie_20261212 b where p.id = b.id;
begin;
create table private.b79_tijdnotitie_20261212 as
  select id, slug, status, departure, checkout_until, times_note, departure_check, departure_checked_at,
    departure_checked_by, sources, now() as bewaard_op from public.places where slug in ('alberthoeve-wateren', 'hoeve-de-ploeg-maastricht', 'heetveld-sint-jansklooster', 'camping-de-hoogenkamp-dalfsen', 'de-noetselerberg-nijverdal', 'de-visser-middelburg', 'camping-alkenhaer-appelscha', 'camping-de-watertoren-landgraaf', 'minicamping-de-houtwal-oldemarkt', 'minicamping-de-hane-wilp', 'landschapscamping-kruytenburg-tholen', 'landal-esonstad-anjum', 'camping-glamping-morskershoeve-winterswijk', 'verblijf-bij-hygge-bergeyk', 'vakantiepark-koningshof-rijnsburg', 'urbancamperspot-amsterdam-haarlem-haarlem', 'molecaten-park-de-agnietenberg-zwolle', 'camping-duin-en-strand-scharendijke', 'camping-batenstein-woerden', 'tussen-wad-en-strand-ballum', 'de-veldzijde-losser', 'weilust-den-burg', 'camperpark-hof-van-grolloo-grolloo', 'camping-dishoek-vlissingen', 'camping-waddenzee-den-oever', 'de-holterberg-holten', 'het-waterhoentje-sint-jansklooster', 'mini-camping-de-bark-brielle', 'camping-t-hoge-zand-sirjansland', 'waleuk-waalwijk', 'de-kleine-wereld-haren', 'de-portlander-nieuw-heeten', 'minicamping-de-kuunderthoeve-bakel', 'de-kuunderthoeve-helmond', 'aan-de-groene-papegaai-hoogerheide', 'de-graspol-sint-oedenrode', 'camperplaats-midwolda-midwolda', 'camperplaats-blauwestad-winschoten', 'de-botkoel-puth', 'minicamping-de-kei-lichtenvoorde', 'de-grensheuvel-noorbeek', 'de-rijnstrangen-aerdt', 'domein-groot-besselink-almen', 'landgoedcamping-nienoord-leek', 'de-boschtuin-cranendonck', 'brockhausen-stokkum', 'camping-colmont-voerendaal', 'camping-de-wapenberg-ugchelen', 'munnickenheide-hoge-vucht', 'molecaten-park-kuierpad-wezuperbrug', 'mooidal-boutique-park-meerssen', 'nij-wybranda-makkum', 'camping-landgoed-molecaten-hattem', 'camping-dwingelderhof-dwingeloo', 'lan-mar-heeg');
alter table private.b79_tijdnotitie_20261212 enable row level security;
revoke all on private.b79_tijdnotitie_20261212 from anon, authenticated;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;
do $$ declare n int; voor int; na int; begin
  select count(*) into voor from public.places where status = 'published';
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'alberthoeve-wateren' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Op de dag van vertrek vragen wij u om uiterlijk 11:00 uur de plaats verlaten te hebben' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: alberthoeve-wateren'; end if;
  update public.places p set times_note = 'Op de dag van vertrek vragen wij u om uiterlijk 11:00 uur de plaats verlaten te hebben', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'alberthoeve-wateren' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'alberthoeve-wateren'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'hoeve-de-ploeg-maastricht' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Vertrek tijd is om 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: hoeve-de-ploeg-maastricht'; end if;
  update public.places p set times_note = 'Vertrek tijd is om 11:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'hoeve-de-ploeg-maastricht' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'hoeve-de-ploeg-maastricht'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'heetveld-sint-jansklooster' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Hoe laat moet ik uitchecken? Voor kampeerplekken is dat 11:00 uur, voor de glampingtent 10:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: heetveld-sint-jansklooster'; end if;
  update public.places p set times_note = 'Hoe laat moet ik uitchecken? Voor kampeerplekken is dat 11:00 uur, voor de glampingtent 10:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'heetveld-sint-jansklooster' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'heetveld-sint-jansklooster'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-de-hoogenkamp-dalfsen' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Op de dag van vertrek vragen wij u om voor 12:00 te vertrekken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-de-hoogenkamp-dalfsen'; end if;
  update public.places p set times_note = 'Op de dag van vertrek vragen wij u om voor 12:00 te vertrekken', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-de-hoogenkamp-dalfsen' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-de-hoogenkamp-dalfsen'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-noetselerberg-nijverdal' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Wat zijn de aankomst- en vertrektijden als ik kom kamperen? Aankomst is vanaf 13.00 uur en vertrek voor 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-noetselerberg-nijverdal'; end if;
  update public.places p set times_note = 'Wat zijn de aankomst- en vertrektijden als ik kom kamperen? Aankomst is vanaf 13.00 uur en vertrek voor 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-noetselerberg-nijverdal' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-noetselerberg-nijverdal'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-visser-middelburg' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('aankomst tussen 14.00 – 15.30 uur en vertrek voor 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-visser-middelburg'; end if;
  update public.places p set times_note = 'aankomst tussen 14.00 – 15.30 uur en vertrek voor 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-visser-middelburg' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-visser-middelburg'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-alkenhaer-appelscha' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Check in vanaf 14:00 uur Check out tot 12:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-alkenhaer-appelscha'; end if;
  update public.places p set times_note = 'Check in vanaf 14:00 uur Check out tot 12:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-alkenhaer-appelscha' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-alkenhaer-appelscha'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-de-watertoren-landgraaf' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Inchecken : vanaf 13:00 uur Uitchecken : vóór 11:00 uur op de dag van vertrek' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-de-watertoren-landgraaf'; end if;
  update public.places p set times_note = 'Inchecken : vanaf 13:00 uur Uitchecken : vóór 11:00 uur op de dag van vertrek', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-de-watertoren-landgraaf' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-de-watertoren-landgraaf'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'minicamping-de-houtwal-oldemarkt' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Bij de kampeerplaatsen mag er tot 11.00 uur uitgecheckt worden' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: minicamping-de-houtwal-oldemarkt'; end if;
  update public.places p set times_note = 'Bij de kampeerplaatsen mag er tot 11.00 uur uitgecheckt worden', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'minicamping-de-houtwal-oldemarkt' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'minicamping-de-houtwal-oldemarkt'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'minicamping-de-hane-wilp' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Vertrek a.u.b. voor 12.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: minicamping-de-hane-wilp'; end if;
  update public.places p set times_note = 'Vertrek a.u.b. voor 12.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'minicamping-de-hane-wilp' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'minicamping-de-hane-wilp'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'landschapscamping-kruytenburg-tholen' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Aankomstdag vanaf 13.30 uur inchecken Vertrekdag tot 12.00 uur dag uitchecken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: landschapscamping-kruytenburg-tholen'; end if;
  update public.places p set times_note = 'Aankomstdag vanaf 13.30 uur inchecken Vertrekdag tot 12.00 uur dag uitchecken', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'landschapscamping-kruytenburg-tholen' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'landschapscamping-kruytenburg-tholen'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'landal-esonstad-anjum' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: landal-esonstad-anjum'; end if;
  update public.places p set times_note = 'Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'landal-esonstad-anjum' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'landal-esonstad-anjum'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-glamping-morskershoeve-winterswijk' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Inchecken vanaf 14.00 uur en uitchecken voor 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-glamping-morskershoeve-winterswijk'; end if;
  update public.places p set times_note = 'Inchecken vanaf 14.00 uur en uitchecken voor 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-glamping-morskershoeve-winterswijk' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-glamping-morskershoeve-winterswijk'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'verblijf-bij-hygge-bergeyk' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Op de laatste dag zwaaien we je om uiterlijk 11.00 uur weer uit' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: verblijf-bij-hygge-bergeyk'; end if;
  update public.places p set times_note = 'Op de laatste dag zwaaien we je om uiterlijk 11.00 uur weer uit', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'verblijf-bij-hygge-bergeyk' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'verblijf-bij-hygge-bergeyk'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'vakantiepark-koningshof-rijnsburg' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Tot 11.00 uur kunt u uitchecken van de kampeerplaats' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: vakantiepark-koningshof-rijnsburg'; end if;
  update public.places p set times_note = 'Tot 11.00 uur kunt u uitchecken van de kampeerplaats', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'vakantiepark-koningshof-rijnsburg' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'vakantiepark-koningshof-rijnsburg'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'urbancamperspot-amsterdam-haarlem-haarlem' and p.departure = 'vast' and p.checkout_until = '10:00'
      and position('Check-in vanaf 11.00 uur Check-out tot 10.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: urbancamperspot-amsterdam-haarlem-haarlem'; end if;
  update public.places p set times_note = 'Check-in vanaf 11.00 uur Check-out tot 10.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'urbancamperspot-amsterdam-haarlem-haarlem' and p.checkout_until = '10:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'urbancamperspot-amsterdam-haarlem-haarlem'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'molecaten-park-de-agnietenberg-zwolle' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: molecaten-park-de-agnietenberg-zwolle'; end if;
  update public.places p set times_note = 'Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'molecaten-park-de-agnietenberg-zwolle' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'molecaten-park-de-agnietenberg-zwolle'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-duin-en-strand-scharendijke' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Ik heb een kampeerplaats geboekt, vanaf hoe laat kan ik in- en uitchecken? Inchecken is mogelijk vanaf 14:00u Uitchecken is voor 12:00u' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-duin-en-strand-scharendijke'; end if;
  update public.places p set times_note = 'Ik heb een kampeerplaats geboekt, vanaf hoe laat kan ik in- en uitchecken? Inchecken is mogelijk vanaf 14:00u Uitchecken is voor 12:00u', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-duin-en-strand-scharendijke' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-duin-en-strand-scharendijke'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-batenstein-woerden' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Check-in van 14.00 uur tot 18.00 uur Check-out van 9.00 uur tot 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-batenstein-woerden'; end if;
  update public.places p set times_note = 'Check-in van 14.00 uur tot 18.00 uur Check-out van 9.00 uur tot 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-batenstein-woerden' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-batenstein-woerden'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'tussen-wad-en-strand-ballum' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('De incheck voor de camping is vanaf 14:00 uur tot 22:00. De uitcheck is om 11:00' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: tussen-wad-en-strand-ballum'; end if;
  update public.places p set times_note = 'De incheck voor de camping is vanaf 14:00 uur tot 22:00. De uitcheck is om 11:00', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'tussen-wad-en-strand-ballum' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'tussen-wad-en-strand-ballum'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-veldzijde-losser' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Camping aankomst- en vertrektijd? Vanaf 13:30 uur en vertrektijd voor 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-veldzijde-losser'; end if;
  update public.places p set times_note = 'Camping aankomst- en vertrektijd? Vanaf 13:30 uur en vertrektijd voor 11:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-veldzijde-losser' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-veldzijde-losser'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'weilust-den-burg' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Uitchecken voor 12.00 uur (safaritenten 11.00 uur)' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: weilust-den-burg'; end if;
  update public.places p set times_note = 'Uitchecken voor 12.00 uur (safaritenten 11.00 uur)', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'weilust-den-burg' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'weilust-den-burg'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camperpark-hof-van-grolloo-grolloo' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Uitchecken dient vóór 12:00 uur te gebeuren' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camperpark-hof-van-grolloo-grolloo'; end if;
  update public.places p set times_note = 'Uitchecken dient vóór 12:00 uur te gebeuren', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camperpark-hof-van-grolloo-grolloo' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camperpark-hof-van-grolloo-grolloo'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-dishoek-vlissingen' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Inchecken vanaf 13:00 uur Uitchecken tot 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-dishoek-vlissingen'; end if;
  update public.places p set times_note = 'Inchecken vanaf 13:00 uur Uitchecken tot 11:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-dishoek-vlissingen' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-dishoek-vlissingen'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-waddenzee-den-oever' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Zou je voor 11.00 uur de kampeerplaats willen verlaten?' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-waddenzee-den-oever'; end if;
  update public.places p set times_note = 'Zou je voor 11.00 uur de kampeerplaats willen verlaten?', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-waddenzee-den-oever' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-waddenzee-den-oever'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-holterberg-holten' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Kampeerplaatsen en trekkershutten: aankomst vanaf 13.00 uur, vertrek voor 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-holterberg-holten'; end if;
  update public.places p set times_note = 'Kampeerplaatsen en trekkershutten: aankomst vanaf 13.00 uur, vertrek voor 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-holterberg-holten' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-holterberg-holten'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'het-waterhoentje-sint-jansklooster' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Aankomst na 12.00 – vertrek voor 11.00 (daarna gaat het tarief voor een nieuwe dag in)' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: het-waterhoentje-sint-jansklooster'; end if;
  update public.places p set times_note = 'Aankomst na 12.00 – vertrek voor 11.00 (daarna gaat het tarief voor een nieuwe dag in)', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'het-waterhoentje-sint-jansklooster' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'het-waterhoentje-sint-jansklooster'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'mini-camping-de-bark-brielle' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Vertrek voor 12.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: mini-camping-de-bark-brielle'; end if;
  update public.places p set times_note = 'Vertrek voor 12.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'mini-camping-de-bark-brielle' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'mini-camping-de-bark-brielle'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-t-hoge-zand-sirjansland' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Op uw vertrekdatum moet de kampeerplaats voor 12.00 uur leeg en schoon zijn' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-t-hoge-zand-sirjansland'; end if;
  update public.places p set times_note = 'Op uw vertrekdatum moet de kampeerplaats voor 12.00 uur leeg en schoon zijn', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-t-hoge-zand-sirjansland' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-t-hoge-zand-sirjansland'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'waleuk-waalwijk' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Kampeerplaats SVR mini-camping Aankomst vanaf 13.00 uur - vertrek tot 12.00 uur de volgende dag!' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: waleuk-waalwijk'; end if;
  update public.places p set times_note = 'Kampeerplaats SVR mini-camping Aankomst vanaf 13.00 uur - vertrek tot 12.00 uur de volgende dag!', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'waleuk-waalwijk' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'waleuk-waalwijk'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-kleine-wereld-haren' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Je kan tot 12:00 uur op je kampeerplek blijven. De uitcheck tijd voor de huisjes is maximaal 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-kleine-wereld-haren'; end if;
  update public.places p set times_note = 'Je kan tot 12:00 uur op je kampeerplek blijven. De uitcheck tijd voor de huisjes is maximaal 11:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-kleine-wereld-haren' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-kleine-wereld-haren'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-portlander-nieuw-heeten' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Op de dag van vertrek vragen we je om uiterlijk 11:00 uur uit te checken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-portlander-nieuw-heeten'; end if;
  update public.places p set times_note = 'Op de dag van vertrek vragen we je om uiterlijk 11:00 uur uit te checken', checkout_until = '11:00', sources = pg_temp.slot(p.sources, array['times_note', 'checkout_until'])
  where p.slug = 'de-portlander-nieuw-heeten' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-portlander-nieuw-heeten'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'minicamping-de-kuunderthoeve-bakel' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Vertrek voor 11.00 uur. Indien u na 11.00 uur vertrekt' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: minicamping-de-kuunderthoeve-bakel'; end if;
  update public.places p set times_note = 'Vertrek voor 11.00 uur. Indien u na 11.00 uur vertrekt', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'minicamping-de-kuunderthoeve-bakel' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'minicamping-de-kuunderthoeve-bakel'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-kuunderthoeve-helmond' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Vertrek voor 11.00 uur. Indien u na 11.00 uur vertrekt' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-kuunderthoeve-helmond'; end if;
  update public.places p set times_note = 'Vertrek voor 11.00 uur. Indien u na 11.00 uur vertrekt', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-kuunderthoeve-helmond' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-kuunderthoeve-helmond'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'aan-de-groene-papegaai-hoogerheide' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Vertrek is voor 12.00 uur, eventueel later vertrek (uiterlijk 18.00 uur) is op aanvraag mogelijk tegen een meerprijs' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: aan-de-groene-papegaai-hoogerheide'; end if;
  update public.places p set times_note = 'Vertrek is voor 12.00 uur, eventueel later vertrek (uiterlijk 18.00 uur) is op aanvraag mogelijk tegen een meerprijs', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'aan-de-groene-papegaai-hoogerheide' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'aan-de-groene-papegaai-hoogerheide'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-graspol-sint-oedenrode' and p.departure = 'vast' and p.checkout_until = '11:30'
      and position('Inchecken is mogelijk vanaf 13.00 uur en uitchecken dient voor 11.30 uur plaats te vinden' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-graspol-sint-oedenrode'; end if;
  update public.places p set times_note = 'Inchecken is mogelijk vanaf 13.00 uur en uitchecken dient voor 11.30 uur plaats te vinden', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-graspol-sint-oedenrode' and p.checkout_until = '11:30';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-graspol-sint-oedenrode'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camperplaats-midwolda-midwolda' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Uitrijden kan tot 12 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camperplaats-midwolda-midwolda'; end if;
  update public.places p set times_note = 'Uitrijden kan tot 12 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camperplaats-midwolda-midwolda' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camperplaats-midwolda-midwolda'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camperplaats-blauwestad-winschoten' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Uitrijden kan tot 12 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camperplaats-blauwestad-winschoten'; end if;
  update public.places p set times_note = 'Uitrijden kan tot 12 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camperplaats-blauwestad-winschoten' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camperplaats-blauwestad-winschoten'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-botkoel-puth' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Bij vertrek na 12.00 uur wordt er een halve dag extra in rekening gebracht' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-botkoel-puth'; end if;
  update public.places p set times_note = 'Bij vertrek na 12.00 uur wordt er een halve dag extra in rekening gebracht', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-botkoel-puth' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-botkoel-puth'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'minicamping-de-kei-lichtenvoorde' and p.departure = 'vast' and p.checkout_until = '11:30'
      and position('Vertrek: het is handig als je rond 11.30 uur het terrein verlaat' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: minicamping-de-kei-lichtenvoorde'; end if;
  update public.places p set times_note = 'Vertrek: het is handig als je rond 11.30 uur het terrein verlaat', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'minicamping-de-kei-lichtenvoorde' and p.checkout_until = '11:30';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'minicamping-de-kei-lichtenvoorde'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-grensheuvel-noorbeek' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Aankomsttijd op de camping is vanaf 14.00 uur en vertrektijd voor 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-grensheuvel-noorbeek'; end if;
  update public.places p set times_note = 'Aankomsttijd op de camping is vanaf 14.00 uur en vertrektijd voor 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-grensheuvel-noorbeek' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-grensheuvel-noorbeek'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-rijnstrangen-aerdt' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Inchecken kan vanaf 14:00 & uitchecken tot 11:00' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-rijnstrangen-aerdt'; end if;
  update public.places p set times_note = 'Inchecken kan vanaf 14:00 & uitchecken tot 11:00', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-rijnstrangen-aerdt' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-rijnstrangen-aerdt'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'domein-groot-besselink-almen' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Campingplaatsen: uiterlijk 11:00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: domein-groot-besselink-almen'; end if;
  update public.places p set times_note = 'Campingplaatsen: uiterlijk 11:00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'domein-groot-besselink-almen' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'domein-groot-besselink-almen'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'landgoedcamping-nienoord-leek' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('U kunt tot 11.00 uur gebruik maken van uw kampeerplaats of accommodatie' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: landgoedcamping-nienoord-leek'; end if;
  update public.places p set times_note = 'U kunt tot 11.00 uur gebruik maken van uw kampeerplaats of accommodatie', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'landgoedcamping-nienoord-leek' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'landgoedcamping-nienoord-leek'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'de-boschtuin-cranendonck' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Check in vanaf 12.00uur, Check out tot 11.00uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: de-boschtuin-cranendonck'; end if;
  update public.places p set times_note = 'Check in vanaf 12.00uur, Check out tot 11.00uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'de-boschtuin-cranendonck' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'de-boschtuin-cranendonck'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'brockhausen-stokkum' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('U wordt verzocht om voor 12:00 uur af te rekenen en uw plaats te verlaten' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: brockhausen-stokkum'; end if;
  update public.places p set times_note = 'U wordt verzocht om voor 12:00 uur af te rekenen en uw plaats te verlaten', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'brockhausen-stokkum' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'brockhausen-stokkum'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-colmont-voerendaal' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Om 11.00 uur dient u de kampeerplaats schoon achter te laten' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-colmont-voerendaal'; end if;
  update public.places p set times_note = 'Om 11.00 uur dient u de kampeerplaats schoon achter te laten', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-colmont-voerendaal' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-colmont-voerendaal'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-de-wapenberg-ugchelen' and p.departure = 'vast' and p.checkout_until = '11:30'
      and position('Vertrek: U dient om 11:30 uur van de plek af te zijn' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-de-wapenberg-ugchelen'; end if;
  update public.places p set times_note = 'Vertrek: U dient om 11:30 uur van de plek af te zijn', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-de-wapenberg-ugchelen' and p.checkout_until = '11:30';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-de-wapenberg-ugchelen'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'munnickenheide-hoge-vucht' and p.departure = 'vast' and p.checkout_until = '10:30'
      and position('Uitchecken voor kamperen is tot maximaal 10:30' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: munnickenheide-hoge-vucht'; end if;
  update public.places p set times_note = 'Uitchecken voor kamperen is tot maximaal 10:30', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'munnickenheide-hoge-vucht' and p.checkout_until = '10:30';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'munnickenheide-hoge-vucht'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'molecaten-park-kuierpad-wezuperbrug' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: molecaten-park-kuierpad-wezuperbrug'; end if;
  update public.places p set times_note = 'Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'molecaten-park-kuierpad-wezuperbrug' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'molecaten-park-kuierpad-wezuperbrug'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'mooidal-boutique-park-meerssen' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Hoe laat is de check out? De uitcheck-tijd is om uiterlijk 11.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: mooidal-boutique-park-meerssen'; end if;
  update public.places p set times_note = 'Hoe laat is de check out? De uitcheck-tijd is om uiterlijk 11.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'mooidal-boutique-park-meerssen' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'mooidal-boutique-park-meerssen'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'nij-wybranda-makkum' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Aankomst gasten camping: na 13.00 uur. Vertrek: voor 12.00 uur' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: nij-wybranda-makkum'; end if;
  update public.places p set times_note = 'Aankomst gasten camping: na 13.00 uur. Vertrek: voor 12.00 uur', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'nij-wybranda-makkum' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'nij-wybranda-makkum'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-landgoed-molecaten-hattem' and p.departure = 'vast' and p.checkout_until = '11:00'
      and position('Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-landgoed-molecaten-hattem'; end if;
  update public.places p set times_note = 'Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-landgoed-molecaten-hattem' and p.checkout_until = '11:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-landgoed-molecaten-hattem'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'camping-dwingelderhof-dwingeloo' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('U bent vanaf 12 uur welkom en dient op de laatste dag vóór 12 uur vertrokken te zijn' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: camping-dwingelderhof-dwingeloo'; end if;
  update public.places p set times_note = 'U bent vanaf 12 uur welkom en dient op de laatste dag vóór 12 uur vertrokken te zijn', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'camping-dwingelderhof-dwingeloo' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'camping-dwingelderhof-dwingeloo'; end if;
  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id
    where p.slug = 'lan-mar-heeg' and p.departure = 'vast' and p.checkout_until = '12:00'
      and position('Aankomst na 13:30 uur, vertrek voor 12:00 uur, ook als u een boot bij ons heeft gehuurd' in regexp_replace(t.text, '\s+', ' ', 'g')) > 0)
  then raise exception 'citaat of oude waarde ontbreekt: lan-mar-heeg'; end if;
  update public.places p set times_note = 'Aankomst na 13:30 uur, vertrek voor 12:00 uur, ook als u een boot bij ons heeft gehuurd', sources = pg_temp.slot(p.sources, array['times_note'])
  where p.slug = 'lan-mar-heeg' and p.checkout_until = '12:00';
  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', 'lan-mar-heeg'; end if;
  update public.places p set departure_check = b.departure_check, departure_checked_at = b.departure_checked_at,
    departure_checked_by = b.departure_checked_by from private.b79_tijdnotitie_20261212 b
  where p.id = b.id and b.departure_checked_at is not null and p.departure_checked_at is null;
  select count(*) into na from public.places where status = 'published';
  raise notice 'gepubliceerd voor % na %', voor, na;
end $$;
select slug, status, checkout_until, times_note, departure_check from public.places where slug in ('alberthoeve-wateren', 'hoeve-de-ploeg-maastricht', 'heetveld-sint-jansklooster', 'camping-de-hoogenkamp-dalfsen', 'de-noetselerberg-nijverdal', 'de-visser-middelburg', 'camping-alkenhaer-appelscha', 'camping-de-watertoren-landgraaf', 'minicamping-de-houtwal-oldemarkt', 'minicamping-de-hane-wilp', 'landschapscamping-kruytenburg-tholen', 'landal-esonstad-anjum', 'camping-glamping-morskershoeve-winterswijk', 'verblijf-bij-hygge-bergeyk', 'vakantiepark-koningshof-rijnsburg', 'urbancamperspot-amsterdam-haarlem-haarlem', 'molecaten-park-de-agnietenberg-zwolle', 'camping-duin-en-strand-scharendijke', 'camping-batenstein-woerden', 'tussen-wad-en-strand-ballum', 'de-veldzijde-losser', 'weilust-den-burg', 'camperpark-hof-van-grolloo-grolloo', 'camping-dishoek-vlissingen', 'camping-waddenzee-den-oever', 'de-holterberg-holten', 'het-waterhoentje-sint-jansklooster', 'mini-camping-de-bark-brielle', 'camping-t-hoge-zand-sirjansland', 'waleuk-waalwijk', 'de-kleine-wereld-haren', 'de-portlander-nieuw-heeten', 'minicamping-de-kuunderthoeve-bakel', 'de-kuunderthoeve-helmond', 'aan-de-groene-papegaai-hoogerheide', 'de-graspol-sint-oedenrode', 'camperplaats-midwolda-midwolda', 'camperplaats-blauwestad-winschoten', 'de-botkoel-puth', 'minicamping-de-kei-lichtenvoorde', 'de-grensheuvel-noorbeek', 'de-rijnstrangen-aerdt', 'domein-groot-besselink-almen', 'landgoedcamping-nienoord-leek', 'de-boschtuin-cranendonck', 'brockhausen-stokkum', 'camping-colmont-voerendaal', 'camping-de-wapenberg-ugchelen', 'munnickenheide-hoge-vucht', 'molecaten-park-kuierpad-wezuperbrug', 'mooidal-boutique-park-meerssen', 'nij-wybranda-makkum', 'camping-landgoed-molecaten-hattem', 'camping-dwingelderhof-dwingeloo', 'lan-mar-heeg') order by slug;
commit;
