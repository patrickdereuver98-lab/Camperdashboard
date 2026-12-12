-- Backlog 46 (12 december 2026): prijs gelijk aan een toeslag, per plek in de bron nagelopen. Gemaakt door
-- besluiten.py. Elk aangeraakt veld komt in sources.beheer (R61). Back-up: private.b46_prijs_toeslag_20261212.
-- EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set price_eur = b.price_eur, price_note = b.price_note, price_extras = b.price_extras,
--   tourist_tax_included = b.tourist_tax_included, sources = case when b.sources ? 'beheer'
--   then jsonb_set(p.sources, '{beheer}', b.sources -> 'beheer') else p.sources - 'beheer' end
--   from private.b46_prijs_toeslag_20261212 b where p.id = b.id;
begin;
create table if not exists private.b46_prijs_toeslag_20261212 as
  select id, slug, status, price_eur, price_note, price_extras, tourist_tax_included, sources, now() as bewaard_op
  from public.places where slug in ('camperpark-t-veerse-meer-goes', 'camperplaats-bloemenveld-leek', 'camping-de-boskamp-wapserveen', 'camping-en-b-b-in-het-fruit-halfweg', 'klein-haneveld-borculo', 'tellershoeve-scharendijke', 'bij-boer-jos-boxtel', 'camperplaats-twins-grathem', 'camping-de-krammer-bruinisse', 'camping-de-zandhorst-walterswald', 'kikkerbosch-weesp', 'minicamping-hoogelande-middelburg', 'minicamping-weideland-steggerda', 'a-hoeve-slochteren', 'camperplaats-kale-duinen-elsloo', 'camping-de-sprink-mierlo', 'camping-de-vierslag-hoogeveen', 'camping-elperhof-schoonloo', 'camping-oldershof-almkerk', 'de-groene-donk-den-dungen', 'de-huttert-luttenberg', 'de-molenhoek-haarle', 'de-nieuwe-brug-ommen', 'de-veense-bukker-oude-wetering', 'de-victorie-lopik', 'maashof-lottum', 'mattemburgh-kamperland', 'minicamping-de-huifkar-drachtstercompagnie', 't-lemsterhop-lemmer', 'wolfersweide-zelhem', 'landgoed-de-barendonk-beers-nb', 'minicamping-de-klompen-nijhuizum', 'minicamping-t-sluisje-hoek', 'de-weidenbos-ruinen', 't-amans-wilbertoord', 'mini-camping-de-witboom-sliedrecht', 'natuurkampeerterrein-de-knotwilg-sliedrecht', 'naturisten-vereniging-hertogstad-rosmalen', 'de-wynmole-makkum');
alter table private.b46_prijs_toeslag_20261212 enable row level security;
revoke all on private.b46_prijs_toeslag_20261212 from anon, authenticated;
create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$
  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))
$$;

-- camperpark-t-veerse-meer-goes (C): Winterseizoen Prijs per 2 personen € 20,- p.n.; Inbegrepen in al onze tarieven: Toeristenbelasting, Elektriciteit 6 Amp; Upgrade elektra naar 10 Amp (€ 2,00 p.n.); Extra persoon (€ 3,50 p.n.); Honden (€ 3,50 p.n.)
update public.places p set tourist_tax_included = true, price_extras = '[{"label": "Extra persoon", "amount": 3.5, "unit": "per persoon per nacht"}, {"label": "Hond", "amount": 3.5, "unit": "per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['tourist_tax_included', 'price_extras', 'price_eur'])
where p.slug = 'camperpark-t-veerse-meer-goes';

-- camperplaats-bloemenveld-leek (C): Camper met twee personen: € 16,50. Extra volwassene € 2,50. kind 5 t/m 17 jaar € 1
update public.places p set price_extras = '[{"label": "Extra persoon", "amount": 2.5, "unit": "per persoon per nacht"}, {"label": "Kind", "amount": 1}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'camperplaats-bloemenveld-leek';

-- camping-de-boskamp-wapserveen (C): 2 personen: € 24,00 per nacht; Extra persoon: € 6,- per nacht; Bezoek: € 2,00 p.p; Huisdier € 1,00 per nacht; Prijzen zijn inclusief: Caravan, auto, water, douche, stroom (6 ampere) ... Incl: Toeristenbelasting; Niet Svr leden betalen € 1,- Per persoon, Per nacht meer
update public.places p set price_eur = 26, price_note = '€ 24,00 per nacht voor 2 personen; niet-SVR-leden € 1,- per persoon per nacht meer; inclusief stroom, douche en toeristenbelasting', tourist_tax_included = true, price_extras = '[{"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 6}, {"label": "Bezoek", "amount": 2, "unit": "per persoon"}, {"unit": "per nacht", "label": "Kind", "amount": 4}, {"unit": "per nacht", "label": "Hond", "amount": 1}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'tourist_tax_included', 'price_extras'])
where p.slug = 'camping-de-boskamp-wapserveen';

-- camping-en-b-b-in-het-fruit-halfweg (C): personen vanaf 12 jaar € 8,- / € 7,- voor SVR donateurs; kinderen tot 12 jaar € 4,-; camper € 8,-; auto/motor € 1,50; huisdier € 1,-; elektragebruik per plek € 4,-; toeristenbelasting p.p.p.n. € 2,85; bezoek p.p. € 1,-
update public.places p set price_note = 'camper € 8,- plus € 8,- per persoon vanaf 12 jaar per dag (SVR-donateurs € 7,-)', price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2.85}, {"label": "Stroom", "amount": 4, "unit": "per nacht"}, {"label": "Per persoon", "amount": 8, "unit": "per persoon per nacht"}, {"label": "Bezoek", "amount": 1, "unit": "per persoon"}, {"label": "Kind", "amount": 4}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'price_extras', 'price_eur'])
where p.slug = 'camping-en-b-b-in-het-fruit-halfweg';

-- klein-haneveld-borculo (C): Voor 1 plek (twee personen) met eigen kampeermiddel, toeristenbelasting, stroom en wifi. Per nacht: €21,- voor SVR donateurs (€1,- extra voor niet-donateurs); Kampeertarief per nacht (2 personen) €19 €18 (voor SVR donateurs); Leegstand (incl. stroom) per nacht €7,50; Extra persoon (12 jaar en ouder) €5,-; Extra persoon (0-12 jaar) €3,50; Toeristenbelasting p.p.p.n. €1,50; Bovenstaande prijzen zijn excl. toeristenbelasting
update public.places p set price_note = 'Kampeertarief per nacht (2 personen) € 19 (SVR-donateurs € 18), exclusief toeristenbelasting; inclusief stroom en wifi', price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.5}, {"label": "Extra persoon", "amount": 5, "unit": "per persoon per nacht"}, {"unit": "per persoon per nacht", "label": "Bezoek", "amount": 6.25}, {"label": "Kind", "amount": 3.5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'price_extras', 'price_eur'])
where p.slug = 'klein-haneveld-borculo';

-- tellershoeve-scharendijke (C): Toerplaats per nacht: 2 pers. incl. Kampeermiddel, auto, electriciteit, toeristenbelasting € 30,50; Extra persoon inc. toeristenbelasting € 9.00; Extra auto € 3.00; Hond € 1,00; Toeristenbelasting per persoon per nacht € 2.00; Elektriciteit (6 amp) € 2.50; Douche € 0.50
update public.places p set price_eur = 30.5, price_note = 'Toerplaats per nacht: 2 personen incl. kampeermiddel, auto, elektriciteit en toeristenbelasting', tourist_tax_included = true, price_extras = '[{"label": "Toeristenbelasting", "amount": 2, "unit": "per persoon per nacht"}, {"label": "Hond", "amount": 1}, {"label": "Douche", "amount": 0.5}, {"label": "Extra auto", "amount": 3}, {"label": "Extra persoon", "amount": 9, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'tourist_tax_included', 'price_extras'])
where p.slug = 'tellershoeve-scharendijke';

-- bij-boer-jos-boxtel (C): SVR leden: € 18,-*; Niet SVR leden: € 20,-*; Late check-out € 10,-; *De tarieven gelden voor 2 personen per nacht, excl. Toeristenbelasting € 2,- p.p.p.n.; Indien u met meer personen bent, betaalt u p.p.p.n. € 5,- extra (incl. toeristenbelasting); Huisdieren en voorzieningen gratis. (De € 15 was een extra matras in het tiny house.)
update public.places p set price_eur = 20, price_note = '€ 20,- per nacht voor 2 personen (SVR-leden € 18,-), exclusief toeristenbelasting; huisdieren gratis', price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2}, {"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 5}, {"label": "Later vertrekken", "amount": 10, "unit": "eenmalig"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'price_extras'])
where p.slug = 'bij-boer-jos-boxtel';

-- camperplaats-twins-grathem (C): 2 personen € 20 /nacht; Extra persoon € 2.50 /nacht; Huisdieren € 0.00 /nacht
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 2.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'camperplaats-twins-grathem';

-- camping-de-krammer-bruinisse (C): Standplaats en personen € 8,00 per plaats | € 14,00 per plaats | + € 7,00 per persoon (vanaf 3 jaar); Extra auto op terrein € 1,00; Hond € 1,00; Standplaatstarieven zijn all-in ... inclusief gebruik van water en elektriciteit ... inclusief BTW (9%) en toeristenbelasting (€ 2,00 p.p.p.n.); 1 plaats € 14,00 + 2 personen € 7,00 = 28,00 all-in
update public.places p set price_note = 'vanaf € 8,00 per nacht; hoogste genoemde tarief € 14,00 (standplaats, voor- en naseizoen en hoogseizoen), + € 7,00 per persoon; all-in, inclusief stroom en toeristenbelasting', tourist_tax_included = true, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1}, {"label": "Per persoon", "amount": 7, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'tourist_tax_included', 'price_extras', 'price_eur'])
where p.slug = 'camping-de-krammer-bruinisse';

-- camping-de-zandhorst-walterswald (C): Ruime kampeerplaats caravan/vouwwagen/auto of verharde camperplaats obv 2 personen, kampeermiddel, electra en toeristenbelasting € 25,-; Bezoeker p.p.p.d. € 1,50; Hond € 1,00; Volwassene incl toeristenbelasting € 6,00; Extra auto/aanhanger € 4,00; Douchen per keer € 0,50. (De € 25 extra persoon is de meerprijs per boeking voor een chalet.)
update public.places p set price_note = 'Kampeerplaats of verharde camperplaats op basis van 2 personen, kampeermiddel, electra en toeristenbelasting: € 25,-', tourist_tax_included = true, price_extras = '[{"label": "Bezoek", "amount": 1.5}, {"label": "Hond", "amount": 1}, {"unit": "per keer", "label": "Douche", "amount": 0.5}, {"label": "Extra auto", "amount": 4}, {"label": "Extra persoon", "amount": 6, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'tourist_tax_included', 'price_extras', 'price_eur'])
where p.slug = 'camping-de-zandhorst-walterswald';

-- kikkerbosch-weesp (C): Tarief vanaf 1 januari 2024: € 25,00 per nacht per camper 2 pers.; € 2,50 per wasbeurt / droogbeurt
update public.places p set price_extras = '[]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'kikkerbosch-weesp';

-- minicamping-hoogelande-middelburg (C): Campingplaats per eenheid per nacht (incl. 2 personen) € 20 – € 30; Extra persoon per nacht € 3; Huisdier per nacht € 3; Prijzen zijn inclusief toeristenbelasting en het gebruik van stroom en douches. (Extra persoon € 5 en hond € 5 horen bij de vakantieverblijven.)
update public.places p set price_note = 'vanaf € 20,00 per nacht; hoogste genoemde tarief € 30,00 (per eenheid, inclusief 2 personen, toeristenbelasting, stroom en douches)', tourist_tax_included = true, price_extras = '[{"label": "Extra persoon", "amount": 3, "unit": "per persoon per nacht"}, {"label": "Hond", "amount": 3, "unit": "per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'tourist_tax_included', 'price_extras', 'price_eur'])
where p.slug = 'minicamping-hoogelande-middelburg';

-- minicamping-weideland-steggerda (C): Kampeerplaats op basis van 2 personen in het laagseizoen € 23,50 per overnachting; Prijs in het hoogseizoen € 24,50; De prijs is inclusief toeristenbelasting, water (douche), elektra en wifi; Kinderen t/m 12 jaar € 7,- per kind per nacht; Extra personen € 10,- per persoon per nacht; SVR leden betalen in het laagseizoen € 22; hoogseizoen SVR lid € 23,-; Honden ... € 0,50 p/d. (€ 46,50 was de huurcaravan.)
update public.places p set price_note = 'vanaf € 23,50 per nacht; hoogste genoemde tarief € 24,50 (2 personen, inclusief toeristenbelasting, douche, elektra en wifi); SVR-leden € 22 en € 23', tourist_tax_included = true, price_extras = '[{"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 10}, {"label": "Kind", "amount": 7, "unit": "per persoon per nacht"}, {"label": "Hond", "amount": 0.5, "unit": "per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'tourist_tax_included', 'price_extras', 'price_eur'])
where p.slug = 'minicamping-weideland-steggerda';

-- a-hoeve-slochteren (C): Inclusief douche, elektriciteit, milieutoeslag, toeristenbelasting bedraagt de overnachting: € 15,75; 2 personen € 11,40 | toeristenbelasting € 2,60 | € 1,75 | totaal € 15,75; 1 persoon € 6,95 | € 1,30
update public.places p set price_note = 'Inclusief douche, elektriciteit, milieutoeslag en toeristenbelasting € 15,75 per nacht voor 2 personen (het bedrag van € 1,75 in de tabel heeft geen naam, dus niet als toeslag)', price_extras = '[{"label": "Kind", "amount": 1.95}, {"label": "Hond", "amount": 0.5}, {"label": "Toeristenbelasting", "amount": 1.3, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'price_extras', 'price_eur'])
where p.slug = 'a-hoeve-slochteren';

-- camperplaats-kale-duinen-elsloo (C): Camperplaats: 1 persoon € 13,50; 2 personen € 15,00; Elke extra persoon € 2,00; Stroom per nacht € 2,00; Honden gratis
update public.places p set price_extras = '[{"unit": "per nacht", "label": "Stroom", "amount": 2}, {"label": "Extra persoon", "amount": 2}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'camperplaats-kale-duinen-elsloo';

-- camping-de-sprink-mierlo (C): In de maanden mei en augustus zijn de tarieven 0,50 eurocent hoger; In de maanden mei en juli/augustus: € 30,50; Totaal / 2 personen / per dag: € 23,00; Excl. toeristenbelasting: € 4,15; Energietoeslag: € 2,85; Totaal: € 30,00; Niet SVR leden betalen: € 31,50; Extra persoon: € 8,50 per dag; Per auto: € 0,50 per dag; Per huisdier: € 1,00 per dag; Bezoek(je): € 2,00 per persoon
update public.places p set price_eur = 31.5, price_note = 'Totaal 2 personen per dag € 31,50 voor niet-SVR-leden (SVR € 30,00: € 23,00 + toeristenbelasting € 4,15 + energietoeslag € 2,85); mei, juli en augustus € 0,50 hoger', tourist_tax_included = true, price_extras = '[{"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 8.5}, {"unit": "per persoon", "label": "Bezoek", "amount": 2}, {"unit": "per nacht", "label": "Hond", "amount": 1}, {"unit": "per nacht", "label": "Extra auto", "amount": 0.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'tourist_tax_included', 'price_extras'])
where p.slug = 'camping-de-sprink-mierlo';

-- camping-de-vierslag-hoogeveen (C): Prijs per nacht 2 personen met kampeermiddel € 22,00; Kind 5-16 jaar € 5,00; Toeristenbelasting € 1,50 per persoon; Elektriciteit € 3,00 (een prijs voor een extra persoon noemt de site niet)
update public.places p set price_extras = '[{"unit": "per persoon", "label": "Toeristenbelasting", "amount": 1.5}, {"label": "Stroom", "amount": 3}, {"label": "Kind", "amount": 5}, {"label": "Hond", "amount": 1.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'camping-de-vierslag-hoogeveen';

-- camping-elperhof-schoonloo (C): Kampeertarief comfortplaats € 23.00 laag seizoen per nacht, € 27.00 hoogseizoentarief per nacht; Toeristen belasting € 1,55 p.p.p.n.; Kinderen tot en met 11 jaar € 6,50 p.p.p.n.; Extra persoon vanaf 12 jaar € 7,50 p.p.p.n.; Huisdier per nacht € 2,50; Toeslag stroom € 2.00 per dag. (€ 17,50 is de trekkersplaats zonder stroom voor fietsers en wandelaars.)
update public.places p set price_eur = 23, price_note = 'vanaf € 23,00 per nacht; hoogste genoemde tarief € 27,00 (kampeertarief comfortplaats)', price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.55}, {"unit": "per nacht", "label": "Stroom", "amount": 2}, {"unit": "per persoon per nacht", "label": "Kind", "amount": 6.5}, {"unit": "per nacht", "label": "Hond", "amount": 2.5}, {"label": "Extra persoon", "amount": 7.5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'price_extras'])
where p.slug = 'camping-elperhof-schoonloo';

-- camping-oldershof-almkerk (C): caravan / tent / camper / vouwwagen t/m 2 personen per nacht € 22,50; stroom (10 AMP) per nacht € 2,00; toeslag extra persoon per nacht € 3,50; toeslag elk huisdier per nacht € 1,50
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.75}, {"unit": "per nacht", "label": "Stroom", "amount": 2}, {"unit": "per nacht", "label": "Hond", "amount": 1.5}, {"label": "Extra persoon", "amount": 3.5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'camping-oldershof-almkerk';

-- de-groene-donk-den-dungen (C): Prijs per persoon € 9,00 excl toeristenbelasting; Caravan, camper, tent € 9,00; Kind van 0 tot 12 jaar € 5,00; Bezoek overdag € 5,00 (de prijs per persoon telt mee, het was 'Extra persoon')
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.55}, {"label": "Per persoon", "amount": 9}, {"label": "Bezoek", "amount": 5}, {"label": "Kind", "amount": 5}, {"label": "Hond", "amount": 2.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'de-groene-donk-den-dungen';

-- de-huttert-luttenberg (C): Basistarief per nacht (2 personen) € 25,00; Elektriciteit (verbruik per kWh) € 0,50; Extra persoon 0–12 jaar € 5,00 p/n; Extra persoon vanaf 13 jaar € 8,55 p/n; Huisdier (aangelijnd) € 2,00 p/n
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.55}, {"unit": "per kWh", "label": "Stroom", "amount": 0.5}, {"label": "Hond", "amount": 2, "unit": "per nacht"}, {"label": "Extra persoon", "amount": 8.55, "unit": "per persoon per nacht"}, {"label": "Kind", "amount": 5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'de-huttert-luttenberg';

-- de-molenhoek-haarle (C): Het tarief voor 2 personen per nacht is €23,- (€25,- hoogseizoen*) inclusief toeristenbelasting, milieuheffing, wifi, warm water, electra
update public.places p set price_note = 'vanaf € 23,00 per nacht; hoogste genoemde tarief € 25,00 (2 personen, hoogseizoen), inclusief toeristenbelasting en electra', price_extras = '[]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'price_extras', 'price_eur'])
where p.slug = 'de-molenhoek-haarle';

-- de-nieuwe-brug-ommen (C): Campingplaats max. 2 personen € 22,50; Toeristenbelasting p.p.p.n. € 1,30 (de € 22,50 is de plaats voor 2 personen, geen bedrag per persoon)
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.3}, {"unit": "per kWh", "label": "Stroom", "amount": 0.5}, {"label": "Extra persoon", "amount": 5}, {"label": "Kind", "amount": 3}, {"unit": "per nacht", "label": "Hond", "amount": 1}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'de-nieuwe-brug-ommen';

-- de-veense-bukker-oude-wetering (C): Basisprijs per nacht (incl. 2 personen, water) € 20,50; Stroom 8 Amp. € 3,00; Extra persoon 3 jaar of ouder € 3,00; Extra auto of aanhanger € 5,00
update public.places p set price_extras = '[{"label": "Toeristenbelasting", "amount": 0.75}, {"label": "Stroom", "amount": 3, "unit": "per nacht"}, {"label": "Extra persoon", "amount": 3, "unit": "per persoon per nacht"}, {"label": "Douche", "amount": 1}, {"label": "Extra auto", "amount": 5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'de-veense-bukker-oude-wetering';

-- de-victorie-lopik (C): Basistarief voor 2 personen: €25,00 per nacht. Inbegrepen: caravan, tent of vouwwagen met auto of een camper, stroom, toeristenbelasting ...; Niet inbegrepen: Elke persoon meer of minder €5,- per nacht; Hond per nacht: €0,50; stroom €0,60 per kWh (afrekenen naar verbruik)
update public.places p set price_extras = '[{"unit": "per kWh", "label": "Stroom", "amount": 0.6}, {"unit": "per nacht", "label": "Hond", "amount": 0.5}, {"label": "Douche", "amount": 0.5}, {"label": "Water", "amount": 0.2}, {"label": "Extra persoon", "amount": 5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'de-victorie-lopik';

-- maashof-lottum (C): 2 Personen € 15,00 | € 23,00 | € 27,00; Boot, Auto of motor € 1,50; Huisdieren € 1,50; Bezoekers p.p. € 2,00; Toeristenbelasting p.p. € 1,70
update public.places p set price_note = 'vanaf € 15,00 per nacht; hoogste genoemde tarief € 27,00 (2 personen)', price_extras = '[{"label": "Toeristenbelasting", "amount": 1.7}, {"label": "Hond", "amount": 1.5}, {"label": "Douche", "amount": 1}, {"label": "Extra auto", "amount": 1.5}, {"unit": "eenmalig", "label": "Later vertrekken tot 18:00", "amount": 8}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'price_extras', 'price_eur'])
where p.slug = 'maashof-lottum';

-- mattemburgh-kamperland (C): Kampeerplaats, kampeermiddel, voor 2 personen € 19 tot € 34; Kinderen vanaf 3 jaar € 3,00; Extra persoon vanaf 12 jaar € 5,00; Huisdieren € 4,00; Exclusief toeristenbelasting 2024 € 1,60 per persoon
update public.places p set price_note = 'vanaf € 19,00 per nacht; hoogste genoemde tarief € 34,00 (kampeerplaats en kampeermiddel voor 2 personen), exclusief toeristenbelasting', price_extras = '[{"unit": "per persoon", "label": "Toeristenbelasting", "amount": 1.6}, {"label": "Kind", "amount": 3}, {"label": "Hond", "amount": 4}, {"label": "Extra persoon", "amount": 5, "unit": "per persoon"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_note', 'price_extras', 'price_eur'])
where p.slug = 'mattemburgh-kamperland';

-- minicamping-de-huifkar-drachtstercompagnie (C): De tarieven zijn exclusief toeristenbelasting € 1,00 per persoon per nacht; Per plaats voor 2 personen per nacht all in: Voorseizoen € 21,00 – Hoogseizoen € 22,00; Extra persoon per nacht € 5,00; Deze tarieven gelden voor SVR-leden. Niet SVR-leden betalen per nacht, per persoon, een toeslag van € 1,00; Honden in overleg en aangelijnd: € 2,00
update public.places p set price_eur = 23, price_note = 'vanaf € 23,00 per nacht; hoogste genoemde tarief € 24,00 (per plaats voor 2 personen, all in, niet-SVR-leden), exclusief toeristenbelasting; SVR-leden € 21,00 en € 22,00', price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1}, {"label": "Hond", "amount": 2}, {"label": "Extra persoon", "amount": 5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_eur', 'price_note', 'price_extras'])
where p.slug = 'minicamping-de-huifkar-drachtstercompagnie';

-- t-lemsterhop-lemmer (C): Het kampeertarief begint met een basistarief van 2 personen en bedraagt €25,- per nacht ... inclusief elektra en wifi ... exclusief toeristenbelasting; Per persoon, per nacht: Volwassene € 7,50; Kind tot 12 jaar € 3,00; Campingplaats € 10,00; Toeristenbelasting 13+ jaar € 2,00; Auto / motor € 2,00
update public.places p set price_extras = '[{"label": "Toeristenbelasting", "amount": 2, "unit": "per persoon per nacht"}, {"label": "Kind", "amount": 3, "unit": "per persoon per nacht"}, {"label": "Hond", "amount": 3}, {"label": "Extra auto", "amount": 2}, {"unit": "eenmalig", "label": "Later vertrekken", "amount": 10}, {"label": "Extra persoon", "amount": 7.5, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 't-lemsterhop-lemmer';

-- wolfersweide-zelhem (C): Prijs 2 personen per nacht* € 23,00; Extra persoon overnachten € 8,50; Kinderen t/m 12 jaar € 5,00; Bezoekers (hele dag) € 2,50; Hond (mits aangelijnd) € 1,00
update public.places p set price_extras = '[{"label": "Extra persoon", "amount": 8.5, "unit": "per persoon per nacht"}, {"label": "Bezoek", "amount": 2.5}, {"label": "Kind", "amount": 5}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'wolfersweide-zelhem';

-- landgoed-de-barendonk-beers-nb (B): Per persoon, per nacht 8,- / 7,-; Tent, caravan, camper 8,- / 7,- (hoog/laag); toeristenbelasting 2,- (B6, 9 december)
update public.places p set sources = pg_temp.slot(p.sources, array['price_eur'])
where p.slug = 'landgoed-de-barendonk-beers-nb';

-- minicamping-de-klompen-nijhuizum (B): Onze prijzen in euro's per nacht: Persoon € 6,00; Camper € 6,00 (B6, 9 december)
update public.places p set sources = pg_temp.slot(p.sources, array['price_eur'])
where p.slug = 'minicamping-de-klompen-nijhuizum';

-- minicamping-t-sluisje-hoek (B): Camper per nacht € 5,00; Persoon vanaf 17 jaar € 5,00 (B6, 9 december)
update public.places p set sources = pg_temp.slot(p.sources, array['price_eur'])
where p.slug = 'minicamping-t-sluisje-hoek';

-- de-weidenbos-ruinen (B): Tarieven kamperen 2021: 1 Persoon incl. warmwater € 5.50; Caravan / tent of camper € 5.50 (B6, 9 december; bron van 2021)
update public.places p set sources = pg_temp.slot(p.sources, array['price_eur'])
where p.slug = 'de-weidenbos-ruinen';

-- t-amans-wilbertoord (B): Camper p.n. € 4,50; Volwassenen vanaf 13 jaar p.n.p.p. € 7,00; Elektriciteit p.n. € 4,50; Toeristenbelasting p.n.p.p. € 0,50 (stroom en camper kosten hetzelfde)
update public.places p set price_extras = '[{"label": "Toeristenbelasting", "amount": 0.5, "unit": "per persoon per nacht"}, {"label": "Stroom", "amount": 4.5, "unit": "per nacht"}, {"label": "Bezoek", "amount": 1}, {"label": "Kind", "amount": 2.5}, {"label": "Per persoon", "amount": 7, "unit": "per persoon per nacht"}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 't-amans-wilbertoord';

-- mini-camping-de-witboom-sliedrecht (B): Caravan, camper, vouwwagen en daktent € 8.50; Volwassenen p.p.p.n. € 8.50; Kinderen tot 12 jaar p.k.p.n. € 4.50; Elektriciteit (340/4A) p.d. € 4.00
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.65}, {"label": "Stroom", "amount": 4, "unit": "per nacht"}, {"label": "Kind", "amount": 4.5, "unit": "per persoon per nacht"}, {"unit": "per persoon per nacht", "label": "Per persoon", "amount": 8.5}, {"label": "Hond", "amount": 2}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'mini-camping-de-witboom-sliedrecht';

-- natuurkampeerterrein-de-knotwilg-sliedrecht (B): Caravan, camper, vouwwagen en daktent € 8.50; Volwassenen p.p.p.n. € 8.50; Kinderen tot 12 jaar p.k.p.n. € 4.50; Elektriciteit (340/4A) p.d. € 4.00
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.65}, {"label": "Stroom", "amount": 4, "unit": "per nacht"}, {"label": "Kind", "amount": 4.5, "unit": "per persoon per nacht"}, {"unit": "per persoon per nacht", "label": "Per persoon", "amount": 8.5}, {"label": "Hond", "amount": 2}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'natuurkampeerterrein-de-knotwilg-sliedrecht';

-- naturisten-vereniging-hertogstad-rosmalen (B): Reken je verblijf uit door het tarief per persoon en het tarief voor de kampeerplaats bij elkaar op te tellen. Kamperen, per nacht: Volwassene, vanaf 18 jaar € 9,35; Kind van 4 tot 18 jaar € 3,65; Kampeerplaats € 9,35; Elektra, 6 ampère € 5,70; Toeristenbelasting € 0,90
update public.places p set price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 0.9}, {"label": "Stroom", "amount": 5.7, "unit": "per nacht"}, {"label": "Kind", "amount": 3.65, "unit": "per persoon per nacht"}, {"label": "Per persoon", "amount": 9.35, "unit": "per persoon per nacht"}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'naturisten-vereniging-hertogstad-rosmalen';

-- de-wynmole-makkum (B): Tarieven 2027: € 10,00 Staanplaats, auto + één kampeermiddel; € 10,00 Persoon; € 3,50 Elektra 6 Ampère; € 2,00 Toeristen belasting per persoon / per nacht; € 3,00 Huisdier; € 6,50 Extra voertuig (het bedrag staat vóór de regel)
update public.places p set price_extras = '[{"unit": "per persoon", "label": "Per persoon", "amount": 10}, {"label": "Toeristenbelasting", "amount": 2, "unit": "per persoon per nacht"}, {"label": "Stroom", "amount": 3.5}, {"label": "Hond", "amount": 3}, {"label": "Extra auto", "amount": 6.5}]'::jsonb, sources = pg_temp.slot(p.sources, array['price_extras', 'price_eur'])
where p.slug = 'de-wynmole-makkum';

commit;
