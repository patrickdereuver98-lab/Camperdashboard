-- B6, backlog taak 20 (9 december 2026): de 70 verdachte nachtprijzen nagelopen in de bron. Verslag:
-- docs/data/verdachte-prijzen-2026-12-09.md. Gemaakt met besluiten.py. Elk aangeraakt veld komt in sources.beheer, zodat
-- een nieuwe lezing een voorstel in de Triage Inbox wordt (R61). Back-up: private.b6_prijzen_20261209 (terugzetten:
-- zie hieronder). EENMALIG uitgevoerd op 9 december 2026; niet opnieuw draaien. Terugzetten:
--   update public.places p set price_eur = b.price_eur, price_note = b.price_note, price_extras = b.price_extras,
--   tourist_tax_included = b.tourist_tax_included,
--   sources = case when b.sources ? 'beheer' then jsonb_set(p.sources, '{beheer}', b.sources -> 'beheer') else p.sources - 'beheer' end
--   from private.b6_prijzen_20261209 b where p.id = b.id;
-- (alleen de prijsvelden en de sloten; de rest van sources kan intussen veranderd zijn; status rekent de trigger opnieuw)
begin;
create table if not exists private.b6_prijzen_20261209 as
  select id, slug, status, price_eur, price_note, price_extras, tourist_tax_included, sources, now() as bewaard_op
  from public.places where slug in ('op-gen-beukelskoel-ransdaal', 'camping-buitenwereld-witteveen', 'de-dassenplas-lepelstraat', 'de-ossendijk-venray', 'mens-en-natuur-klundert', 't-grasbroek-delden', 'veldhuis-blokzijl', 'camping-de-veldboom-oudega', 'bessenhof-reeuwijk', 'kleine-camping-de-duin-blokzijl', 'camping-annerveenschekanaal-annerveenschekanaal', 'scouting-kampeerterrein-eerde-ommen', 'campland-arcen-arcen', 'naturistenvereniging-heliantus-uden', 'landschapscamping-t-lentinck-brummen', 'de-duunnen-hierden', 'de-stjelp-oudega', 'zwanenburg-burdaard', 'molenhof-emmer-compascuum', 'camping-adrichem-beverwijk', 'minicamping-de-klompen-nijhuizum', 'de-buitenplaats-sint-maarten', 'camping-boerderij-de-schans-klundert', 'de-jonkerhoeve-nijverdal', 'oud-meijenhorst-maarsbergen', 'wagenvoort-leesten', 'de-tesseplekke-wijhe', 'de-nachtzwaluw-nieuwkoop', 'pietershoek-hilvarenbeek', 'dennedune-west-terschelling', 'boerderijcamping-gieben-wilbertoord', 'landgoed-de-barendonk-beers-nb', 't-amans-wilbertoord', 'boerderij-camping-kaag-kaag', 'camping-maereheerd-winsum', 'camping-alkmaar-alkmaar', 'recreatiepark-de-jerden-balk', 'tentindetuin-groningen', 'zonnelust-someren', 'stroaterhof-haler', 'camping-den-borg-eibergen', 'de-stropielekker-zaamslag', 'camping-jambor-oldenzaal', 'minicamping-t-sluisje-hoek', 'kerkemeijer-borculo', 'evensterk-leek', 'de-kloostermuur-noorbeek', 'de-esrand-sint-anthonis', 'minicamping-koenders-aalten', 'camping-de-eikelaar-overasselt', 'camping-erve-de-weijenberg-voorst', 'camping-de-hertenweide-zorgvlied', 'camping-de-wijde-blik-garderen', 'natuurkampeerterrein-twilhaar-haarle', 'camping-jelly-s-hoeve-havelte', 'natuurcamping-fazantenhof-nieuw-loosdrecht', 'fugelfrij-hichtum', 'synneveer-oppenhuizen', 'strosteeg-driebergen-rijsenburg', 'de-weidenbos-ruinen', 'de-verborgen-hoek-balk', 'minicamping-driehuis-reek', 'de-gouberville-assen', 'de-kempe-renesse', 'camping-de-groene-halte-nieuweroord', 'camping-landgoed-den-heuvel-groesbeek', 'de-vogelpoel-hooghalen', 'de-kleine-heerlijkheid-kropswolde', 'de-zilveren-maan-de-westereen', 'hessenoord-halle');

-- Op Gen Beukelskoel (B): Camper (tot 7 meter) € 7,00 p/n; Volwassene € 8,00 pp/n (laagseizoen)
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'op-gen-beukelskoel-ransdaal';

-- Camping Buitenwereld (B): tent / caravan / camper* €7,50; (extra) persoon €5,50
update public.places p set price_eur = 7.5, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.55}, {"label": "Stroom", "amount": 1.5}, {"label": "Bezoek", "amount": 2.5}, {"label": "Extra auto", "amount": 1}, {"label": "Per persoon", "amount": 5.5}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'camping-buitenwereld-witteveen';

-- De Dassenplas (B): Caravan, camper, vouwwagen of tent, per nacht € 5,00; Volwassenen, per persoon € 4,25
update public.places p set price_eur = 5.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-dassenplas-lepelstraat';

-- De Ossendijk (L): Kamperen, per nacht € 17,75 (niet gezegd of dat per persoon of per plaats is; € 6 staat nergens)
update public.places p set price_eur = null, price_extras = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'de-ossendijk-venray';

-- Mens en Natuur (L): De tarieven (per persoon per nacht): Kamperende gasten (NFN of IFN kaart verplicht) € 15,00
update public.places p set price_eur = null, price_extras = '[{"label": "Kind", "amount": 2}, {"label": "Per persoon", "amount": 15.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'mens-en-natuur-klundert';

-- 't Grasbroek (B): Tarieven voor leden van de SVR: per persoon per nacht € 5,70; Camper € 6,90
update public.places p set price_eur = 6.9, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 't-grasbroek-delden';

-- Veldhuis (B): Prijzen per nacht per persoon: Persoon € 5,00; Caravan, camper € 6,00 (de toeslag 'extra persoon € 24' was de prijs voor 2 personen)
update public.places p set price_eur = 6.0, price_extras = '[{"label": "Toeristenbelasting", "amount": 1.5}, {"label": "Stroom", "amount": 3}, {"label": "Hond", "amount": 1}, {"label": "Douche", "amount": 1}, {"label": "Per persoon", "amount": 5.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'veldhuis-blokzijl';

-- camping de Veldboom (B): per persoon inclusief douche € 8,50; camper € 6,50 ('extra persoon € 11' hoort bij het natuurhuis)
update public.places p set price_eur = 6.5, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.5}, {"label": "Stroom", "amount": 3}, {"label": "Kind", "amount": 4}, {"label": "Per persoon", "amount": 8.5}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'camping-de-veldboom-oudega';

-- Bessenhof (L): Kampeertarieven zijn inclusief kampeerplaats, kosten zijn per persoon, per nacht. Kampeerbijdrage volwassenen € 15,- (€ 7,50 was elektra)
update public.places p set price_eur = null, price_extras = '[{"label": "Per persoon", "amount": 15.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'bessenhof-reeuwijk';

-- Kleine Camping De Duin (B): Per persoon € 8,00; Camper € 7,00 (of: caravan/camper inclusief 2 personen en elektra € 25,00)
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'kleine-camping-de-duin-blokzijl';

-- Camping Annerveenschekanaal (B): Personen vanaf 13 jaar: € 7,00; Tent/caravan/camper: € 6,00
update public.places p set price_eur = 6.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-annerveenschekanaal-annerveenschekanaal';

-- Scouting kampeerterrein Eerde (L): Niet-scouts: € 6,70 /p.p. per nacht (excl. toeristenbelasting); € 6,25 is een deel daarvan
update public.places p set price_eur = null, price_extras = '[{"label": "Bezoek", "amount": 2.5}, {"label": "Per persoon", "amount": 6.7, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'scouting-kampeerterrein-eerde-ommen';

-- Campland Arcen (L): Alleen pods ('Natuurpod vanaf € 70 per nacht'); geen prijs voor een kampeerplek
update public.places p set price_eur = null, price_extras = null, price_note = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "price_note"]'::jsonb) x))
where p.slug = 'campland-arcen-arcen';

-- Naturistenvereniging Heliantus (C): Leden betalen € 6,- per nacht per kampeerplaats. NFN gasten betalen € 12,- per nacht per kampeerplaats, exclusief € 2,30 toeristenbelasting p.p.p.n.
update public.places p set price_eur = 12.0, price_extras = '[{"label": "Toeristenbelasting", "amount": 2.3, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'naturistenvereniging-heliantus-uden';

-- Landschapscamping 't Lentinck (B): Overnachtingstarieven 2026: persoon € 7,42; plaats € 7,00
update public.places p set price_eur = 7.0, price_extras = '[{"label": "Toeristenbelasting", "amount": 1.58}, {"label": "Stroom", "amount": 5}, {"label": "Bezoek", "amount": 2.5}, {"label": "Hond", "amount": 3}, {"label": "Per persoon", "amount": 7.42, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'landschapscamping-t-lentinck-brummen';

-- De Duunnen (B): overnachting €7,50 p.p.p.n.; camper € 5,00
update public.places p set price_eur = 5.0, price_extras = '[{"label": "Toeristenbelasting", "amount": 2.2}, {"label": "Bezoek", "amount": 2}, {"label": "Hond", "amount": 2}, {"label": "Extra auto", "amount": 2}, {"label": "Per persoon", "amount": 7.5, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'de-duunnen-hierden';

-- De Stjelp (L): Site niet bereikbaar op 9 december (https geen verbinding, http 503)
update public.places p set price_eur = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-stjelp-oudega';

-- Zwanenburg (B): Volwassene € 4,50; Camper/caravan/grote tent € 5,00
update public.places p set price_eur = 5.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'zwanenburg-burdaard';

-- Molenhof (B): Persoon € 6,00 per nacht; Camper, caravan of tent € 5,50 per nacht
update public.places p set price_eur = 5.5, price_extras = '[{"label": "Toeristenbelasting", "amount": 1.75}, {"label": "Bezoek", "amount": 1}, {"label": "Per persoon", "amount": 6.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'molenhof-emmer-compascuum';

-- Camping Adrichem (B): Prijzen per dag 2025: Volwassenen € 8; Camper/caravan € 5,50
update public.places p set price_eur = 5.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-adrichem-beverwijk';

-- Minicamping De Klompen (B): Onze prijzen in euro's per nacht: Persoon € 6,00; Camper € 6,00
update public.places p set price_eur = 6.0, price_extras = '[{"label": "Toeristenbelasting", "amount": 2}, {"label": "Stroom", "amount": 3}, {"label": "Hond", "amount": 1}, {"label": "Douche", "amount": 0.5}, {"label": "Extra auto", "amount": 1}, {"label": "Per persoon", "amount": 6.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'minicamping-de-klompen-nijhuizum';

-- De Buitenplaats (B): Camper € 7,- per nacht; Per Volwassene € 7,50 nacht
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-buitenplaats-sint-maarten';

-- Camping Boerderij de Schans (L): Alleen arrangementen ('met 2 personen 4 weken … 700 euro'); € 5 is de prijs per extra persoon per dag
update public.places p set price_eur = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-boerderij-de-schans-klundert';

-- De Jonkerhoeve (C): Kampeerplaats laagseizoen, niet-SVR-leden € 23,00 (SVR € 21,00); inbegrepen 2 personen, elektra; € 5 was het privé sanitair
update public.places p set price_eur = 23.0, price_extras = '[{"label": "Extra persoon", "amount": 5.0, "unit": "per persoon per nacht"}, {"label": "Toeristenbelasting", "amount": 0.89, "unit": "per persoon per nacht"}]'::jsonb, price_note = 'inclusief 2 personen en elektra; SVR-leden € 21,00', sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "price_note"]'::jsonb) x))
where p.slug = 'de-jonkerhoeve-nijverdal';

-- Oud Meijenhorst (B): € 6,25 per persoon, incl. douche; € 6,00 per camper, incl. stroom
update public.places p set price_eur = 6.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'oud-meijenhorst-maarsbergen';

-- Wagenvoort (B): SVR-camping: Caravan of tent € 5,50 per nacht; 12 jaar en ouder € 6,50 p.p. per nacht (camper niet apart genoemd)
update public.places p set price_eur = 5.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'wagenvoort-leesten';

-- De Tesseplekke (B): 1e 2 personen €8,00 p.p.* (*inclusief toeristenbelasting); Camper €5,00; € 1 p.p. is de toeslag voor niet-SVR-leden
update public.places p set price_eur = 5.0, price_extras = '[{"label": "Stroom", "amount": 3.5}, {"label": "Extra persoon", "amount": 5.5}, {"label": "Hond", "amount": 1.5}, {"label": "Extra auto", "amount": 1.5}, {"label": "Per persoon", "amount": 8.0, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'de-tesseplekke-wijhe';

-- De Nachtzwaluw (L): Alleen tarieven van de groepsaccommodatie (€ 15,00 p.p.p.n. voor basisscholen); geen camperprijs
update public.places p set price_eur = null, price_extras = null, price_note = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "price_note"]'::jsonb) x))
where p.slug = 'de-nachtzwaluw-nieuwkoop';

-- PietershoeK (B): Camper € 6,00 excl. elektriciteit; Overnachtingstarief Volwassenen € 7,25; gemeentelijke belastingen per persoon per nacht € 1,90
update public.places p set price_eur = 6.0, price_extras = '[{"label": "Bezoek", "amount": 0.5}, {"label": "Kind", "amount": 5.5}, {"label": "Hond", "amount": 1.5}, {"label": "Extra auto", "amount": 1.5}, {"label": "Per persoon", "amount": 7.25, "unit": "per persoon per nacht"}, {"label": "Toeristenbelasting", "amount": 1.9, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'pietershoek-hilvarenbeek';

-- Dennedune (C): Prijzen per nacht: Per persoon (13+): € 12,50; Caravan/camper: € 7,50
update public.places p set price_eur = 7.5, price_extras = '[{"label": "Toeristenbelasting", "amount": 1.5}, {"label": "Kind", "amount": 5}, {"label": "Hond", "amount": 2}, {"label": "Extra auto", "amount": 2}, {"label": "Per persoon", "amount": 12.5, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'dennedune-west-terschelling';

-- Boerderijcamping Gieben (B): Prijzen per nacht: Overnachting volwassene € 5,00; Grote camper € 4,50
update public.places p set price_eur = 4.5, price_extras = '[{"label": "Stroom", "amount": 4}, {"label": "Kind", "amount": 3}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1}, {"label": "Per persoon", "amount": 5.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'boerderijcamping-gieben-wilbertoord';

-- Landgoed De Barendonk (B): Per persoon, per nacht 8,- / 7,-; Tent, caravan, camper 8,- / 7,- (hoog/laag); toeristenbelasting 2,-
update public.places p set price_eur = 7.0, price_extras = '[{"label": "Per persoon", "amount": 7.0, "unit": "per persoon per nacht"}, {"label": "Toeristenbelasting", "amount": 2.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'landgoed-de-barendonk-beers-nb';

-- 't Amans (B): Camper p.n. € 4,50; Volwassenen vanaf 13 jaar p.n.p.p. € 7,00
update public.places p set price_eur = 4.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 't-amans-wilbertoord';

-- Boerderij camping Kaag (L): Alleen huur van een safaritent (weekend 315 euro); geen prijs voor een eigen camper
update public.places p set price_eur = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'boerderij-camping-kaag-kaag';

-- Camping Maereheerd (B): Per persoon € 5,00 (niet-SVR € 6,00); Camper groot € 4,50
update public.places p set price_eur = 4.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-maereheerd-winsum';

-- Camping Alkmaar (L): Camperplaatsen alleen via online boeken, zonder prijs op de site; € 5 niet terug te vinden
update public.places p set price_eur = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-alkmaar-alkmaar';

-- Recreatiepark de Jerden (B): Caravan / tent / camper basisplaats € 6,90 (hoogseizoen € 7,90); Volwassene € 6,75
update public.places p set price_eur = 6.9, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'recreatiepark-de-jerden-balk';

-- TentindeTuin (L): Alleen een huurtent ('65 per nacht & Volwassenen 10 euro p.p.p.n.'); geen prijs voor een eigen camper
update public.places p set price_eur = null, price_extras = null, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'tentindetuin-groningen';

-- Zonnelust (C): Plaats per nacht (incl. 1-2 personen): leden € 5,50, houders NFN-jaarkaart € 20,-; € 5,50 per persoon gold voor introducés van leden
update public.places p set price_eur = 20.0, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.55}, {"unit": "per nacht", "label": "Stroom", "amount": 3}, {"unit": "per nacht", "label": "Extra persoon", "amount": 3}]'::jsonb, price_note = 'inclusief 1 tot 2 personen, met NFN-jaarkaart; leden € 5,50', sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "price_note"]'::jsonb) x))
where p.slug = 'zonnelust-someren';

-- Stroaterhof (L): Alleen 'twee personen voor € 27,- per nacht met een auto en tent' en arrangementen; geen camperprijs
update public.places p set price_eur = null, price_extras = '[{"unit": "per nacht", "label": "Toeristenbelasting", "amount": 1.5}, {"label": "Stroom", "amount": 4}, {"label": "Extra persoon", "amount": 5.5}, {"label": "Kind", "amount": 5.5}, {"label": "Hond", "amount": 2}, {"label": "Extra auto", "amount": 2.5}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'stroaterhof-haler';

-- Camping Den Borg (C): Nachttarief (inclusief toeristenbelasting en electra 2kWh per dag): 1 persoon + tent / caravan €18,50; 2 personen + tent / caravan €28,00
update public.places p set price_eur = 28.0, price_note = '2 personen met tent of caravan, inclusief toeristenbelasting en elektra (2 kWh per dag); 1 persoon € 18,50', tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_note", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'camping-den-borg-eibergen';

-- De Stropielekker (C): 1 sep - 1 nov: personen (incl. toeristenbelasting / afvalheffing) € 6,00; camper € 7,00 (hoogseizoen € 6,50 en € 7,50); 'toeristenbelasting € 5,50' was de kinderprijs
update public.places p set price_eur = 7.0, price_extras = '[{"label": "Stroom", "amount": 2}, {"label": "Bezoek", "amount": 1}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1.5}, {"label": "Per persoon", "amount": 6.0, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'de-stropielekker-zaamslag';

-- Camping Jambor (L): Site weigert ons (403, beveiliging van de host); niet te controleren
update public.places p set price_eur = null, price_extras = '[{"label": "Stroom", "amount": 3}, {"label": "Hond", "amount": 3}, {"label": "Douche", "amount": 0.5}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'camping-jambor-oldenzaal';

-- Minicamping 't Sluisje (B): Camper per nacht € 5,00; Persoon vanaf 17 jaar € 5,00
update public.places p set price_eur = 5.0, price_extras = '[{"label": "Toeristenbelasting", "amount": 2}, {"label": "Hond", "amount": 2}, {"label": "Extra auto", "amount": 2}, {"label": "Per persoon", "amount": 5.0}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'minicamping-t-sluisje-hoek';

-- Kerkemeijer (B): Per persoon per nacht €5,50; Per caravan/camper/tent per nacht €7,50
update public.places p set price_eur = 7.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'kerkemeijer-borculo';

-- Evensterk (B): Tent of caravan of camper (per nacht) 6,-; Persoon inclusief milieubelasting, toeristenbelasting (per nacht) 7,50
update public.places p set price_eur = 6.0, price_extras = '[{"label": "Per persoon", "amount": 7.5, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'evensterk-leek';

-- De Kloostermuur (B): Hoogseizoen: Caravan, camper of tent € 7,50; Volwassene € 7,00 (laagseizoen € 6,50)
update public.places p set price_eur = 6.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-kloostermuur-noorbeek';

-- De Esrand (B): Per persoon (SVR-leden) € 5,00, niet-leden € 6,00; Camper € 6,00
update public.places p set price_eur = 6.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-esrand-sint-anthonis';

-- Minicamping Koenders (B): Tarieven per overnachting 2026: Per persoon inclusief douche en milieuheffing €6,50; Camper €5,75
update public.places p set price_eur = 5.75, price_extras = '[{"label": "Toeristenbelasting", "amount": 1.55}, {"label": "Stroom", "amount": 10}, {"unit": "per nacht", "label": "Bezoek", "amount": 2}, {"label": "Kind", "amount": 5}, {"label": "Hond", "amount": 1.5}, {"label": "Extra auto", "amount": 0.5}, {"label": "Per persoon", "amount": 6.5, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'minicamping-koenders-aalten';

-- Camping de Eikelaar (B): Per nacht voor 2 pers., verharde camperplaats: voorseizoen € 24,00, hoogseizoen € 25,00, naseizoen € 23,50
update public.places p set price_eur = 23.5, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 2.9}, {"unit": "per kWh", "label": "Stroom", "amount": 0.6}, {"label": "Extra persoon", "amount": 5.5}, {"unit": "per persoon", "label": "Bezoek", "amount": 3.5}, {"label": "Hond", "amount": 2.5}, {"label": "Extra auto", "amount": 1}]'::jsonb, price_note = 'voor 2 personen op een verharde camperplaats (naseizoen), exclusief toeristenbelasting', sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "price_note"]'::jsonb) x))
where p.slug = 'camping-de-eikelaar-overasselt';

-- Camping Erve de Weijenberg (B): Per persoon per dag €7,50; Per plaats per dag €7
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-erve-de-weijenberg-voorst';

-- Camping de Hertenweide (B): Volwassen € 3,00 p.p.p.n; Camper € 7,50 p.n.
update public.places p set price_eur = 7.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'camping-de-hertenweide-zorgvlied';

-- Camping de Wijde Blik (B): per persoon inclusief € 1,35 toeristenbelasting € 8,30; vouwwagens / campers € 7,80
update public.places p set price_eur = 7.8, price_extras = '[{"label": "Per persoon", "amount": 8.3, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'camping-de-wijde-blik-garderen';

-- Natuurkampeerterrein Twilhaar (B): tarieven per nacht: Persoon €7,50; Plek €7,-; 2 personen 1 nacht kost €22,-; Tarieven zijn inclusief toeristenbelasting
update public.places p set price_eur = 7.0, price_extras = '[{"label": "Kind", "amount": 4.5}, {"label": "Hond", "amount": 1}, {"label": "Per persoon", "amount": 7.5, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'natuurkampeerterrein-twilhaar-haarle';

-- Camping Jelly's Hoeve (C): Kampeerplaats (incl. 2 personen, auto, caravan, camper of tent …) € 25,50; Extra persoon/logé, p.p.p.n. €5,00
update public.places p set price_eur = 25.5, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1}, {"unit": "per kWh", "label": "Stroom", "amount": 0.6}, {"unit": "per persoon per nacht", "label": "Extra persoon", "amount": 5}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'camping-jelly-s-hoeve-havelte';

-- Natuurcamping Fazantenhof (C): Basis Kampeerplaats € 12,00 / € 15,00; Camper € 5,00; Volwassen persoon € 6,00 per nacht
update public.places p set price_eur = 17.0, price_extras = '[{"unit": "per persoon per nacht", "label": "Toeristenbelasting", "amount": 1.14}, {"label": "Stroom", "amount": 4.25}, {"label": "Kind", "amount": 3}, {"label": "Hond", "amount": 1}, {"label": "Water", "amount": 1.25}, {"label": "Extra auto", "amount": 3}, {"label": "Per persoon", "amount": 6.0, "unit": "per persoon per nacht"}]'::jsonb, price_note = 'basis kampeerplaats € 12,00 plus camper € 5,00 (laagseizoen)', sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "price_note"]'::jsonb) x))
where p.slug = 'natuurcamping-fazantenhof-nieuw-loosdrecht';

-- Fûgelfrij (B): Standplaats camper: €6,50 p.n.; Volwassen: €7,50 p.p.p.n.
update public.places p set price_eur = 6.5, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'fugelfrij-hichtum';

-- Synneveer (C): Tarieven per nacht: € 6,50 per persoon; € 8,75 per camper; € 5,75 per tent
update public.places p set price_eur = 8.75, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'synneveer-oppenhuizen';

-- Strosteeg (B): Personen € 5 per dag; Kampeerplek (klein/groot) € 6,- of 9,- per dag
update public.places p set price_eur = 6.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'strosteeg-driebergen-rijsenburg';

-- De Weidenbos (B): Tarieven kamperen 2021: 1 Persoon incl. warmwater € 5.50; Caravan / tent of camper €5.50
update public.places p set price_eur = 5.5, price_extras = '[{"label": "Toeristenbelasting", "amount": 2.5}, {"label": "Stroom", "amount": 3.5}, {"label": "Kind", "amount": 4}, {"label": "Hond", "amount": 1.5}, {"label": "Per persoon", "amount": 5.5}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'de-weidenbos-ruinen';

-- De verborgen hoek (B): Camper €7,50; persoonsgebonden met warmwater en milieuheffing en toeristenbelasting € 7,75/pp/nacht
update public.places p set price_eur = 7.5, price_extras = '[{"label": "Toeristenbelasting", "amount": 2.5}, {"label": "Hond", "amount": 2}, {"label": "Douche", "amount": 0.5}, {"label": "Extra auto", "amount": 3}, {"label": "Per persoon", "amount": 7.75, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'de-verborgen-hoek-balk';

-- Minicamping Driehuis (B): Prijzen per overnachting: Volwassenen excl toeristenbelasting € 2,50; Camper incl milieuheffing € 7,50; Toeristenbelasting p.p.p.n. € 0,95
update public.places p set price_eur = 7.5, price_extras = '[{"label": "Stroom", "amount": 4}, {"label": "Hond", "amount": 1.5}, {"label": "Extra auto", "amount": 1}, {"label": "Per persoon", "amount": 2.5, "unit": "per persoon per nacht"}, {"label": "Toeristenbelasting", "amount": 0.95, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'minicamping-driehuis-reek';

-- De Gouberville (B): Prijs per persoon €6,00; Camper €7,50 (of: caravan/camper inclusief 2 pers/stroom/TB €25,70)
update public.places p set price_eur = 7.5, price_extras = '[{"unit": "per nacht", "label": "Toeristenbelasting", "amount": 1.6}, {"label": "Stroom", "amount": 3}, {"label": "Bezoek", "amount": 1}, {"label": "Kind", "amount": 4}, {"label": "Hond", "amount": 1}, {"label": "Extra auto", "amount": 1}, {"label": "Per persoon", "amount": 6.0, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'de-gouberville-assen';

-- De Kempe (B): Prijslijst 2026: per persoon € 10,90; caravan of camper € 7,00
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-kempe-renesse';

-- Camping De Groene Halte (C): Voor campers: € 25,00 per overnachting (voor SVR leden € 24,50); 'Camper: € 6,50' staat onder eventuele extra kosten
update public.places p set price_eur = 25.0, price_note = 'voor campers per overnachting, SVR-leden € 24,50; exclusief toeristenbelasting en stroom', sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_note"]'::jsonb) x))
where p.slug = 'camping-de-groene-halte-nieuweroord';

-- Camping Landgoed Den Heuvel (B): 1 persoon € 9,- incl toeristen belasting; Campers € 6,-; 2 personen auto/caravan/camper € 28,- per nacht
update public.places p set price_eur = 6.0, price_extras = '[{"label": "Stroom", "amount": 4}, {"label": "Hond", "amount": 2}, {"label": "Extra auto", "amount": 3}, {"label": "Per persoon", "amount": 9.0, "unit": "per persoon per nacht"}]'::jsonb, tourist_tax_included = true, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras", "tourist_tax_included"]'::jsonb) x))
where p.slug = 'camping-landgoed-den-heuvel-groesbeek';

-- De Vogelpoel (B): Basisplaats 2 personen €12,50 + 1 grote tent, caravan of camper € 7,00; extra volwassene € 6,25
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'de-vogelpoel-hooghalen';

-- De Kleine Heerlijkheid (L): Geen prijzen op de site (één pagina, geen tarieven)
update public.places p set price_eur = null, price_extras = '[{"label": "Toeristenbelasting", "amount": 1.5}, {"label": "Kind", "amount": 2.5}, {"label": "Hond", "amount": 2}, {"label": "Douche", "amount": 2.5}, {"label": "Extra auto", "amount": 2}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'de-kleine-heerlijkheid-kropswolde';

-- De Zilveren Maan (B): Kosten per overnachting: per persoon € 6,50; camper € 5,50
update public.places p set price_eur = 5.5, price_extras = '[{"label": "Stroom", "amount": 4.5}, {"label": "Bezoek", "amount": 2.5}, {"label": "Hond", "amount": 0.5}, {"label": "Extra auto", "amount": 1.5}, {"label": "Per persoon", "amount": 6.5, "unit": "per persoon per nacht"}]'::jsonb, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur", "price_extras"]'::jsonb) x))
where p.slug = 'de-zilveren-maan-de-westereen';

-- Hessenoord (B): Volwassenen € 9,00; Camper € 7,00
update public.places p set price_eur = 7.0, sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || '["price_eur"]'::jsonb) x))
where p.slug = 'hessenoord-halle';
commit;
