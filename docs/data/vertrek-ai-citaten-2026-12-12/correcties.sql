-- Backlog 46b (12 december 2026): vertrektijden uit een aankomst-, huur-, tarief- of stiltezin. Gemaakt door
-- besluiten.py. Back-up: private.b46b_vertrek_20261212. EENMALIG uitgevoerd op 12 december 2026. Terugzetten:
--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, times_note = b.times_note,
--   sources = b.sources from private.b46b_vertrek_20261212 b where p.id = b.id;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;
begin;
create table if not exists private.b46b_vertrek_20261212 as
  select id, slug, status, departure, checkout_until, checkin_from, times_note, departure_check, sources, now() as bewaard_op
  from public.places where slug in ('strandcamping-groede-groede', 'landgoedcamping-westerwolde-hoog-soeren', 'minicamping-het-vogelbos-erica', 'biesboschhoeve-drimmelen', 'bosveen-klazienaveen', 'camping-vakantiepark-t-akkertien-vollenhove', 'de-nachtzwaluw-nieuwkoop', 'camperplaats-loosterstee-vriescheloo', 'camping-de-pallegarste-marienberg', 'de-strohalm-scharendijke', 'camping-de-wilhelminahoeve-elsloo', 'camping-stadspark-groningen', 'kleine-camping-de-duin-blokzijl', 'entourage-vlagtwedde');
alter table private.b46b_vertrek_20261212 enable row level security;
revoke all on private.b46b_vertrek_20261212 from anon, authenticated;

-- strandcamping-groede-groede (was vast 10:00): 10:00 kwam uit het kort verblijf 'beschikbaar van 19:00 tot 10:00 uur, voor maximaal 16 uur tegen een voordelig tarief'
update public.places p set checkout_until = '12:00', times_note = 'Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'strandcamping-groede-groede';

-- landgoedcamping-westerwolde-hoog-soeren (was vast 08:00): 08:00 kwam uit de nachtrust 'Tussen 22.00 uur en 08.00 uur dient men op de camping stilte in acht te nemen'; de eerdere 11:00 ('Uitchecktijd 11:00 uur') staat op de pagina van de Woodlodge; voor de kampeerplaatsen noemt de site geen tijd
update public.places p set departure = null, checkout_until = null, times_note = null, sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'landgoedcamping-westerwolde-hoog-soeren';

-- minicamping-het-vogelbos-erica (was vast 08:00): 08:00 is het begin van het tijdvak waarin je uitcheckt
update public.places p set checkout_until = '11:00', times_note = 'Check-out : | 08:00 - 11:00', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'minicamping-het-vogelbos-erica';

-- biesboschhoeve-drimmelen (was vast 12:00): 12:00 geldt alleen op zondag; 'Vertrek voor 11.00 uur' hoort bij de Bever- en Zeearendkeet; voor de andere dagen noemt de site geen tijd
update public.places p set checkout_until = null, times_note = 'Vertrektijd op zondag voor 12.00 uur', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'biesboschhoeve-drimmelen';

-- bosveen-klazienaveen (was vast 11:00): 11:00 kwam uit de tarieftabel 'Aankomst vanaf 13.00 Vertrek voor 11.00 weekend vrij t/m ma | € 275,-'
update public.places p set checkout_until = '12:00', times_note = 'Aankomst na 13.00 uur, vertrek vóór 12.00 uur', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'bosveen-klazienaveen';

-- camping-vakantiepark-t-akkertien-vollenhove (was vast 13:15): de site geeft bij de vraag over vertrekken de aankomsttijden (vanaf 13.15, accommodaties vanaf 15.00, groepen vanaf 17.00)
update public.places p set checkout_until = null, times_note = 'Hoe laat moeten we op de dag van vertrek weer weg? Bij een kampeerplaats is dit vanaf 13.15 uur', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'camping-vakantiepark-t-akkertien-vollenhove';

-- de-nachtzwaluw-nieuwkoop (was vast 10:00): 10:00 kwam uit het blok van de huuraccommodatie 'Vertrektijd: 10.00 uur (op zondag 17.00 uur) € 125,00 per dag'
update public.places p set checkout_until = '12:00', times_note = 'Op de dag van vertrek dient u voor 12:00 de plaats te hebben verlaten', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'de-nachtzwaluw-nieuwkoop';

-- camperplaats-loosterstee-vriescheloo (was vast 11:00): 11:00 geldt voor de camperplek met hottub ('Mocht u graag langer willen blijven, u mag altijd gebruik maken van een camperplek zonder hottub')
update public.places p set checkout_until = '17:00', times_note = 'Op de dag van vertrek dient u uiterlijk om 17.00 uur de staanplaats te hebben verlaten. Na 17.00 uur rekent het systeem een nieuwe overnachting', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'camperplaats-loosterstee-vriescheloo';

-- camping-de-pallegarste-marienberg (was vast 10:00): 10:00 geldt voor de luxe plaats met privé sanitair en de accommodaties; voor een gewone kampeerplaats noemt de site (ook live) geen tijd
update public.places p set checkout_until = null, times_note = 'Wij verzoeken u om op de vertrekdag de camping voor onderstaande tijden te verlaten. Kampeerplaats met Privé sanitair (Luxe): voor 10:00 uur', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'camping-de-pallegarste-marienberg';

-- de-strohalm-scharendijke (was vast 10:00): 10:00 kwam uit de tariefregel van het korte verblijf '18:00-10:00 uur ... | € 16,50'; voor een gewone nacht noemt de site geen tijd (vóór 21 november ook leeg)
update public.places p set departure = null, checkout_until = null, times_note = null, sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'de-strohalm-scharendijke';

-- camping-de-wilhelminahoeve-elsloo (was vast 13:00): 13:00 kwam uit 'een kampeerplek vaak maar tot een uur of 13.00 is gereserveerd', een zin over aankomen (vóór 21 november leeg)
update public.places p set departure = null, checkout_until = null, times_note = null, sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'camping-de-wilhelminahoeve-elsloo';

-- camping-stadspark-groningen (was vast 12:00): 12:00 kwam uit 'Vrijdag om 12 uur gaat onze poort open, deze sluit om zondag 12 uur' (weekendcamping); geen vertrektijd per nacht (vóór 21 november leeg)
update public.places p set departure = null, checkout_until = null, times_note = null, sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'camping-stadspark-groningen';

-- kleine-camping-de-duin-blokzijl (was vast 11:00): 11:00 kwam uit de algemene voorwaarden; de eigen vragenpagina zegt letterlijk dat er geen vaste tijden zijn (vóór 21 november: vrij)
update public.places p set departure = 'vrij', checkout_until = null, times_note = 'U mag vrij aankomen en vertrekken tussen 8:00 en 22:00. Wij werken niet met vaste aankomst- vertrektijden', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'kleine-camping-de-duin-blokzijl';

-- entourage-vlagtwedde (was vast 10:00): 10:00 is het begin van het tijdvak; uiterlijk is 12:00
update public.places p set checkout_until = '12:00', times_note = 'Vertrek tussen 10.00 - 12.00 uur', sources = pg_temp.slot(p.sources, array['departure', 'checkout_until', 'times_note'])
where p.slug = 'entourage-vlagtwedde';

commit;
