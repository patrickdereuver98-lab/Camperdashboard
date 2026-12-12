"""Backlog 46 (12 december 2026): gepubliceerde plekken met een nachtprijs gelijk aan een toeslag, per plek in de bron
nagelopen. Maakt correcties.sql uit de stand van 12 december (JSON van `select slug, price_eur, price_note,
tourist_tax_included tti, price_extras ...` op de 39 plekken). Verslag: ../prijs-gelijk-aan-toeslag-2026-12-12.md.

Gebruik: python3 besluiten.py <stand.json> > correcties.sql

Per plek: actie B (bevestigd, toeval of juist), C (gecorrigeerd), het citaat uit de eigen site (gelezen op 12 december,
live of uit private.page_texts) en de wijziging. Toeslag-bewerkingen werken op de huidige lijst:
  weg:   [(label, bedrag)]  haalt die toeslag weg
  unit:  {label: eenheid}   zet de eenheid (alleen als de site die noemt)
  label: {(oud, bedrag): nieuw}
  erbij: [(label, bedrag, eenheid of None)]
"""
import json
import sys

PPPN = "per persoon per nacht"
PN = "per nacht"

B = [
    # --- Zonder slot (13) ---
    dict(slug="camperpark-t-veerse-meer-goes", actie="C", tti=True,
         citaat="Winterseizoen Prijs per 2 personen € 20,- p.n.; Inbegrepen in al onze tarieven: Toeristenbelasting, Elektriciteit 6 Amp; Upgrade elektra naar 10 Amp (€ 2,00 p.n.); Extra persoon (€ 3,50 p.n.); Honden (€ 3,50 p.n.)",
         weg=[("Per persoon", 20), ("Stroom", 2)], unit={"Extra persoon": PPPN, "Hond": PN}),
    dict(slug="camperplaats-bloemenveld-leek", actie="C",
         citaat="Camper met twee personen: € 16,50. Extra volwassene € 2,50. kind 5 t/m 17 jaar € 1",
         weg=[("Per persoon", 16.5)], unit={"Extra persoon": PPPN}),
    dict(slug="camping-de-boskamp-wapserveen", actie="C", prijs=26, tti=True,
         notitie="€ 24,00 per nacht voor 2 personen; niet-SVR-leden € 1,- per persoon per nacht meer; inclusief stroom, douche en toeristenbelasting",
         citaat="2 personen: € 24,00 per nacht; Extra persoon: € 6,- per nacht; Bezoek: € 2,00 p.p; Huisdier € 1,00 per nacht; Prijzen zijn inclusief: Caravan, auto, water, douche, stroom (6 ampere) ... Incl: Toeristenbelasting; Niet Svr leden betalen € 1,- Per persoon, Per nacht meer",
         weg=[("Per persoon", 24)], unit={"Extra persoon": PPPN, "Bezoek": "per persoon"}),
    dict(slug="camping-en-b-b-in-het-fruit-halfweg", actie="C",
         notitie="camper € 8,- plus € 8,- per persoon vanaf 12 jaar per dag (SVR-donateurs € 7,-)",
         citaat="personen vanaf 12 jaar € 8,- / € 7,- voor SVR donateurs; kinderen tot 12 jaar € 4,-; camper € 8,-; auto/motor € 1,50; huisdier € 1,-; elektragebruik per plek € 4,-; toeristenbelasting p.p.p.n. € 2,85; bezoek p.p. € 1,-",
         label={("Extra persoon", 8): "Per persoon"}, unit={"Per persoon": PPPN, "Stroom": PN, "Bezoek": "per persoon"}),
    dict(slug="klein-haneveld-borculo", actie="C",
         notitie="Kampeertarief per nacht (2 personen) € 19 (SVR-donateurs € 18), exclusief toeristenbelasting; inclusief stroom en wifi",
         citaat="Voor 1 plek (twee personen) met eigen kampeermiddel, toeristenbelasting, stroom en wifi. Per nacht: €21,- voor SVR donateurs (€1,- extra voor niet-donateurs); Kampeertarief per nacht (2 personen) €19 €18 (voor SVR donateurs); Leegstand (incl. stroom) per nacht €7,50; Extra persoon (12 jaar en ouder) €5,-; Extra persoon (0-12 jaar) €3,50; Toeristenbelasting p.p.p.n. €1,50; Bovenstaande prijzen zijn excl. toeristenbelasting",
         weg=[("Per persoon", 19), ("Stroom", 7.5)], unit={"Extra persoon": PPPN}, erbij=[("Kind", 3.5, PPPN)]),
    dict(slug="tellershoeve-scharendijke", actie="C", prijs=30.5, tti=True,
         notitie="Toerplaats per nacht: 2 personen incl. kampeermiddel, auto, elektriciteit en toeristenbelasting",
         citaat="Toerplaats per nacht: 2 pers. incl. Kampeermiddel, auto, electriciteit, toeristenbelasting € 30,50; Extra persoon inc. toeristenbelasting € 9.00; Extra auto € 3.00; Hond € 1,00; Toeristenbelasting per persoon per nacht € 2.00; Elektriciteit (6 amp) € 2.50; Douche € 0.50",
         weg=[("Per persoon", 10), ("Stroom", 2.5)], erbij=[("Extra persoon", 9, PPPN)], unit={"Toeristenbelasting": PPPN}),
    dict(slug="bij-boer-jos-boxtel", actie="C", prijs=20,
         notitie="€ 20,- per nacht voor 2 personen (SVR-leden € 18,-), exclusief toeristenbelasting; huisdieren gratis",
         citaat="SVR leden: € 18,-*; Niet SVR leden: € 20,-*; Late check-out € 10,-; *De tarieven gelden voor 2 personen per nacht, excl. Toeristenbelasting € 2,- p.p.p.n.; Indien u met meer personen bent, betaalt u p.p.p.n. € 5,- extra (incl. toeristenbelasting); Huisdieren en voorzieningen gratis. (De € 15 was een extra matras in het tiny house.)",
         weg=[("Per persoon", 15)], erbij=[("Later vertrekken", 10, "eenmalig")]),
    dict(slug="camperplaats-twins-grathem", actie="C",
         citaat="2 personen € 20 /nacht; Extra persoon € 2.50 /nacht; Huisdieren € 0.00 /nacht",
         weg=[("Per persoon", 20)], unit={"Extra persoon": PPPN}),
    dict(slug="camping-de-krammer-bruinisse", actie="C", tti=True,
         notitie="vanaf € 8,00 per nacht; hoogste genoemde tarief € 14,00 (standplaats, voor- en naseizoen en hoogseizoen), + € 7,00 per persoon; all-in, inclusief stroom en toeristenbelasting",
         citaat="Standplaats en personen € 8,00 per plaats | € 14,00 per plaats | + € 7,00 per persoon (vanaf 3 jaar); Extra auto op terrein € 1,00; Hond € 1,00; Standplaatstarieven zijn all-in ... inclusief gebruik van water en elektriciteit ... inclusief BTW (9%) en toeristenbelasting (€ 2,00 p.p.p.n.); 1 plaats € 14,00 + 2 personen € 7,00 = 28,00 all-in",
         weg=[("Extra persoon", 8)], erbij=[("Per persoon", 7, PPPN)]),
    dict(slug="camping-de-zandhorst-walterswald", actie="C", tti=True,
         notitie="Kampeerplaats of verharde camperplaats op basis van 2 personen, kampeermiddel, electra en toeristenbelasting: € 25,-",
         citaat="Ruime kampeerplaats caravan/vouwwagen/auto of verharde camperplaats obv 2 personen, kampeermiddel, electra en toeristenbelasting € 25,-; Bezoeker p.p.p.d. € 1,50; Hond € 1,00; Volwassene incl toeristenbelasting € 6,00; Extra auto/aanhanger € 4,00; Douchen per keer € 0,50. (De € 25 extra persoon is de meerprijs per boeking voor een chalet.)",
         weg=[("Extra persoon", 25), ("Per persoon", 1), ("Toeristenbelasting", 1.5)], erbij=[("Extra persoon", 6, PPPN)]),
    dict(slug="kikkerbosch-weesp", actie="C",
         citaat="Tarief vanaf 1 januari 2024: € 25,00 per nacht per camper 2 pers.; € 2,50 per wasbeurt / droogbeurt",
         weg=[("Extra persoon", 25)]),
    dict(slug="minicamping-hoogelande-middelburg", actie="C", tti=True,
         notitie="vanaf € 20,00 per nacht; hoogste genoemde tarief € 30,00 (per eenheid, inclusief 2 personen, toeristenbelasting, stroom en douches)",
         citaat="Campingplaats per eenheid per nacht (incl. 2 personen) € 20 – € 30; Extra persoon per nacht € 3; Huisdier per nacht € 3; Prijzen zijn inclusief toeristenbelasting en het gebruik van stroom en douches. (Extra persoon € 5 en hond € 5 horen bij de vakantieverblijven.)",
         weg=[("Per persoon", 20), ("Extra persoon", 5), ("Hond", 5)], erbij=[("Extra persoon", 3, PPPN), ("Hond", 3, PN)]),
    dict(slug="minicamping-weideland-steggerda", actie="C", tti=True,
         notitie="vanaf € 23,50 per nacht; hoogste genoemde tarief € 24,50 (2 personen, inclusief toeristenbelasting, douche, elektra en wifi); SVR-leden € 22 en € 23",
         citaat="Kampeerplaats op basis van 2 personen in het laagseizoen € 23,50 per overnachting; Prijs in het hoogseizoen € 24,50; De prijs is inclusief toeristenbelasting, water (douche), elektra en wifi; Kinderen t/m 12 jaar € 7,- per kind per nacht; Extra personen € 10,- per persoon per nacht; SVR leden betalen in het laagseizoen € 22; hoogseizoen SVR lid € 23,-; Honden ... € 0,50 p/d. (€ 46,50 was de huurcaravan.)",
         weg=[("Per persoon", 23.5)], unit={"Kind": PPPN, "Hond": PN}),
    # --- Met slot op de prijs (26) ---
    dict(slug="a-hoeve-slochteren", actie="C",
         citaat="Inclusief douche, elektriciteit, milieutoeslag, toeristenbelasting bedraagt de overnachting: € 15,75; 2 personen € 11,40 | toeristenbelasting € 2,60 | € 1,75 | totaal € 15,75; 1 persoon € 6,95 | € 1,30",
         notitie="Inclusief douche, elektriciteit, milieutoeslag en toeristenbelasting € 15,75 per nacht voor 2 personen (het bedrag van € 1,75 in de tabel heeft geen naam, dus niet als toeslag)",
         weg=[("Per persoon", 11.4)], erbij=[("Toeristenbelasting", 1.3, PPPN)]),
    dict(slug="camperplaats-kale-duinen-elsloo", actie="C",
         citaat="Camperplaats: 1 persoon € 13,50; 2 personen € 15,00; Elke extra persoon € 2,00; Stroom per nacht € 2,00; Honden gratis",
         weg=[("Per persoon", 15)], erbij=[("Extra persoon", 2, None)]),
    dict(slug="camping-de-sprink-mierlo", actie="C", prijs=31.5, tti=True,
         notitie="Totaal 2 personen per dag € 31,50 voor niet-SVR-leden (SVR € 30,00: € 23,00 + toeristenbelasting € 4,15 + energietoeslag € 2,85); mei, juli en augustus € 0,50 hoger",
         citaat="In de maanden mei en augustus zijn de tarieven 0,50 eurocent hoger; In de maanden mei en juli/augustus: € 30,50; Totaal / 2 personen / per dag: € 23,00; Excl. toeristenbelasting: € 4,15; Energietoeslag: € 2,85; Totaal: € 30,00; Niet SVR leden betalen: € 31,50; Extra persoon: € 8,50 per dag; Per auto: € 0,50 per dag; Per huisdier: € 1,00 per dag; Bezoek(je): € 2,00 per persoon",
         weg=[("Per persoon", 23), ("Toeristenbelasting", 4.15)], unit={"Extra persoon": PPPN}),
    dict(slug="camping-de-vierslag-hoogeveen", actie="C",
         citaat="Prijs per nacht 2 personen met kampeermiddel € 22,00; Kind 5-16 jaar € 5,00; Toeristenbelasting € 1,50 per persoon; Elektriciteit € 3,00 (een prijs voor een extra persoon noemt de site niet)",
         weg=[("Extra persoon", 22)]),
    dict(slug="camping-elperhof-schoonloo", actie="C", prijs=23,
         notitie="vanaf € 23,00 per nacht; hoogste genoemde tarief € 27,00 (kampeertarief comfortplaats)",
         citaat="Kampeertarief comfortplaats € 23.00 laag seizoen per nacht, € 27.00 hoogseizoentarief per nacht; Toeristen belasting € 1,55 p.p.p.n.; Kinderen tot en met 11 jaar € 6,50 p.p.p.n.; Extra persoon vanaf 12 jaar € 7,50 p.p.p.n.; Huisdier per nacht € 2,50; Toeslag stroom € 2.00 per dag. (€ 17,50 is de trekkersplaats zonder stroom voor fietsers en wandelaars.)",
         weg=[("Per persoon", 17.5)], erbij=[("Extra persoon", 7.5, PPPN)]),
    dict(slug="camping-oldershof-almkerk", actie="C",
         citaat="caravan / tent / camper / vouwwagen t/m 2 personen per nacht € 22,50; stroom (10 AMP) per nacht € 2,00; toeslag extra persoon per nacht € 3,50; toeslag elk huisdier per nacht € 1,50",
         weg=[("Per persoon", 22.5)], erbij=[("Extra persoon", 3.5, PPPN)]),
    dict(slug="de-groene-donk-den-dungen", actie="C",
         citaat="Prijs per persoon € 9,00 excl toeristenbelasting; Caravan, camper, tent € 9,00; Kind van 0 tot 12 jaar € 5,00; Bezoek overdag € 5,00 (de prijs per persoon telt mee, het was 'Extra persoon')",
         label={("Extra persoon", 9): "Per persoon"}),
    dict(slug="de-huttert-luttenberg", actie="C",
         citaat="Basistarief per nacht (2 personen) € 25,00; Elektriciteit (verbruik per kWh) € 0,50; Extra persoon 0–12 jaar € 5,00 p/n; Extra persoon vanaf 13 jaar € 8,55 p/n; Huisdier (aangelijnd) € 2,00 p/n",
         weg=[("Per persoon", 25)], erbij=[("Extra persoon", 8.55, PPPN), ("Kind", 5, PPPN)], unit={"Hond": PN}),
    dict(slug="de-molenhoek-haarle", actie="C",
         notitie="vanaf € 23,00 per nacht; hoogste genoemde tarief € 25,00 (2 personen, hoogseizoen), inclusief toeristenbelasting en electra",
         citaat="Het tarief voor 2 personen per nacht is €23,- (€25,- hoogseizoen*) inclusief toeristenbelasting, milieuheffing, wifi, warm water, electra",
         weg=[("Extra persoon", 23)]),
    dict(slug="de-nieuwe-brug-ommen", actie="C",
         citaat="Campingplaats max. 2 personen € 22,50; Toeristenbelasting p.p.p.n. € 1,30 (de € 22,50 is de plaats voor 2 personen, geen bedrag per persoon)",
         weg=[("Per persoon", 22.5)]),
    dict(slug="de-veense-bukker-oude-wetering", actie="C",
         citaat="Basisprijs per nacht (incl. 2 personen, water) € 20,50; Stroom 8 Amp. € 3,00; Extra persoon 3 jaar of ouder € 3,00; Extra auto of aanhanger € 5,00",
         weg=[("Per persoon", 20.5)], unit={"Extra persoon": PPPN, "Stroom": PN}),
    dict(slug="de-victorie-lopik", actie="C",
         citaat="Basistarief voor 2 personen: €25,00 per nacht. Inbegrepen: caravan, tent of vouwwagen met auto of een camper, stroom, toeristenbelasting ...; Niet inbegrepen: Elke persoon meer of minder €5,- per nacht; Hond per nacht: €0,50; stroom €0,60 per kWh (afrekenen naar verbruik)",
         weg=[("Per persoon", 25)], erbij=[("Extra persoon", 5, PPPN)]),
    dict(slug="maashof-lottum", actie="C",
         notitie="vanaf € 15,00 per nacht; hoogste genoemde tarief € 27,00 (2 personen)",
         citaat="2 Personen € 15,00 | € 23,00 | € 27,00; Boot, Auto of motor € 1,50; Huisdieren € 1,50; Bezoekers p.p. € 2,00; Toeristenbelasting p.p. € 1,70",
         weg=[("Per persoon", 15)]),
    dict(slug="mattemburgh-kamperland", actie="C",
         notitie="vanaf € 19,00 per nacht; hoogste genoemde tarief € 34,00 (kampeerplaats en kampeermiddel voor 2 personen), exclusief toeristenbelasting",
         citaat="Kampeerplaats, kampeermiddel, voor 2 personen € 19 tot € 34; Kinderen vanaf 3 jaar € 3,00; Extra persoon vanaf 12 jaar € 5,00; Huisdieren € 4,00; Exclusief toeristenbelasting 2024 € 1,60 per persoon",
         weg=[("Per persoon", 19)], erbij=[("Extra persoon", 5, "per persoon")]),
    dict(slug="minicamping-de-huifkar-drachtstercompagnie", actie="C", prijs=23,
         notitie="vanaf € 23,00 per nacht; hoogste genoemde tarief € 24,00 (per plaats voor 2 personen, all in, niet-SVR-leden), exclusief toeristenbelasting; SVR-leden € 21,00 en € 22,00",
         citaat="De tarieven zijn exclusief toeristenbelasting € 1,00 per persoon per nacht; Per plaats voor 2 personen per nacht all in: Voorseizoen € 21,00 – Hoogseizoen € 22,00; Extra persoon per nacht € 5,00; Deze tarieven gelden voor SVR-leden. Niet SVR-leden betalen per nacht, per persoon, een toeslag van € 1,00; Honden in overleg en aangelijnd: € 2,00",
         weg=[("Per persoon", 21)], erbij=[("Extra persoon", 5, PPPN)]),
    dict(slug="t-lemsterhop-lemmer", actie="C",
         citaat="Het kampeertarief begint met een basistarief van 2 personen en bedraagt €25,- per nacht ... inclusief elektra en wifi ... exclusief toeristenbelasting; Per persoon, per nacht: Volwassene € 7,50; Kind tot 12 jaar € 3,00; Campingplaats € 10,00; Toeristenbelasting 13+ jaar € 2,00; Auto / motor € 2,00",
         weg=[("Per persoon", 25)], erbij=[("Extra persoon", 7.5, PPPN)], unit={"Toeristenbelasting": PPPN, "Kind": PPPN}),
    dict(slug="wolfersweide-zelhem", actie="C",
         citaat="Prijs 2 personen per nacht* € 23,00; Extra persoon overnachten € 8,50; Kinderen t/m 12 jaar € 5,00; Bezoekers (hele dag) € 2,50; Hond (mits aangelijnd) € 1,00",
         weg=[("Per persoon", 23)], unit={"Extra persoon": PPPN}),
    # Bevestigd: de plaats en de persoon kosten toevallig hetzelfde (B6-regel: "Per persoon" telt mee in het totaal)
    dict(slug="landgoed-de-barendonk-beers-nb", actie="B", citaat="Per persoon, per nacht 8,- / 7,-; Tent, caravan, camper 8,- / 7,- (hoog/laag); toeristenbelasting 2,- (B6, 9 december)"),
    dict(slug="minicamping-de-klompen-nijhuizum", actie="B", citaat="Onze prijzen in euro's per nacht: Persoon € 6,00; Camper € 6,00 (B6, 9 december)"),
    dict(slug="minicamping-t-sluisje-hoek", actie="B", citaat="Camper per nacht € 5,00; Persoon vanaf 17 jaar € 5,00 (B6, 9 december)"),
    dict(slug="de-weidenbos-ruinen", actie="B", citaat="Tarieven kamperen 2021: 1 Persoon incl. warmwater € 5.50; Caravan / tent of camper € 5.50 (B6, 9 december; bron van 2021)"),
    dict(slug="t-amans-wilbertoord", actie="B", citaat="Camper p.n. € 4,50; Volwassenen vanaf 13 jaar p.n.p.p. € 7,00; Elektriciteit p.n. € 4,50; Toeristenbelasting p.n.p.p. € 0,50 (stroom en camper kosten hetzelfde)",
         unit={"Stroom": PN, "Per persoon": PPPN, "Toeristenbelasting": PPPN}),
    dict(slug="mini-camping-de-witboom-sliedrecht", actie="B", citaat="Caravan, camper, vouwwagen en daktent € 8.50; Volwassenen p.p.p.n. € 8.50; Kinderen tot 12 jaar p.k.p.n. € 4.50; Elektriciteit (340/4A) p.d. € 4.00",
         unit={"Stroom": PN, "Kind": PPPN}),
    dict(slug="natuurkampeerterrein-de-knotwilg-sliedrecht", actie="B", citaat="Caravan, camper, vouwwagen en daktent € 8.50; Volwassenen p.p.p.n. € 8.50; Kinderen tot 12 jaar p.k.p.n. € 4.50; Elektriciteit (340/4A) p.d. € 4.00",
         unit={"Stroom": PN, "Kind": PPPN}),
    dict(slug="naturisten-vereniging-hertogstad-rosmalen", actie="B", citaat="Reken je verblijf uit door het tarief per persoon en het tarief voor de kampeerplaats bij elkaar op te tellen. Kamperen, per nacht: Volwassene, vanaf 18 jaar € 9,35; Kind van 4 tot 18 jaar € 3,65; Kampeerplaats € 9,35; Elektra, 6 ampère € 5,70; Toeristenbelasting € 0,90",
         unit={"Per persoon": PPPN, "Stroom": PN, "Kind": PPPN}),
    dict(slug="de-wynmole-makkum", actie="B", citaat="Tarieven 2027: € 10,00 Staanplaats, auto + één kampeermiddel; € 10,00 Persoon; € 3,50 Elektra 6 Ampère; € 2,00 Toeristen belasting per persoon / per nacht; € 3,00 Huisdier; € 6,50 Extra voertuig (het bedrag staat vóór de regel)",
         erbij=[("Toeristenbelasting", 2, PPPN), ("Stroom", 3.5, None), ("Hond", 3, None), ("Extra auto", 6.5, None)]),
]


def num(x):
    return float(x) if x is not None else None


def bewerk(extras, b):
    out = [dict(x) for x in (extras or [])]
    for lab, amt in b.get("weg", []):
        voor = len(out)
        out = [x for x in out if not (x["label"] == lab and num(x["amount"]) == amt)]
        assert len(out) == voor - 1, f"{b['slug']}: {lab} {amt} niet precies één keer gevonden"
    for (lab, amt), nieuw in b.get("label", {}).items():
        hit = [x for x in out if x["label"] == lab and num(x["amount"]) == amt]
        assert len(hit) == 1, f"{b['slug']}: label {lab} {amt}"
        hit[0]["label"] = nieuw
    for lab, unit in b.get("unit", {}).items():
        hit = [x for x in out if x["label"] == lab]
        assert len(hit) == 1, f"{b['slug']}: eenheid {lab}"
        hit[0]["unit"] = unit
    for lab, amt, unit in b.get("erbij", []):
        assert not any(x["label"] == lab for x in out), f"{b['slug']}: {lab} staat er al"
        out.append({"label": lab, "amount": amt, **({"unit": unit} if unit else {})})
    return out


def lit(s):
    return "'" + s.replace("'", "''") + "'"


def main():
    stand = {r["slug"]: r for r in json.load(open(sys.argv[1]))}
    assert set(stand) == {b["slug"] for b in B}, "lijst wijkt af van de stand"
    print("-- Backlog 46 (12 december 2026): prijs gelijk aan een toeslag, per plek in de bron nagelopen. Gemaakt door")
    print("-- besluiten.py. Elk aangeraakt veld komt in sources.beheer (R61). Back-up: private.b46_prijs_toeslag_20261212.")
    print("-- EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien. Terugzetten:")
    print("--   update public.places p set price_eur = b.price_eur, price_note = b.price_note, price_extras = b.price_extras,")
    print("--   tourist_tax_included = b.tourist_tax_included, sources = case when b.sources ? 'beheer'")
    print("--   then jsonb_set(p.sources, '{beheer}', b.sources -> 'beheer') else p.sources - 'beheer' end")
    print("--   from private.b46_prijs_toeslag_20261212 b where p.id = b.id;")
    print("begin;")
    slugs = ", ".join(lit(b["slug"]) for b in B)
    print("create table if not exists private.b46_prijs_toeslag_20261212 as")
    print("  select id, slug, status, price_eur, price_note, price_extras, tourist_tax_included, sources, now() as bewaard_op")
    print(f"  from public.places where slug in ({slugs});")
    print("alter table private.b46_prijs_toeslag_20261212 enable row level security;")
    print("revoke all on private.b46_prijs_toeslag_20261212 from anon, authenticated;")
    print("create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$")
    print("  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (")
    print("    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))")
    print("$$;")
    for b in B:
        r = stand[b["slug"]]
        sets, velden = [], []
        if "prijs" in b:
            sets.append(f"price_eur = {b['prijs']}"); velden.append("price_eur")
        if "notitie" in b:
            sets.append(f"price_note = {lit(b['notitie'])}"); velden.append("price_note")
        if "tti" in b:
            sets.append(f"tourist_tax_included = {str(b['tti']).lower()}"); velden.append("tourist_tax_included")
        nieuw = bewerk(r["price_extras"], b)
        if nieuw != (r["price_extras"] or []):
            sets.append(f"price_extras = {lit(json.dumps(nieuw, ensure_ascii=False))}::jsonb"); velden.append("price_extras")
        velden.append("price_eur")  # de prijs is bij alle 39 in de bron nagelopen: op slot
        print(f"\n-- {b['slug']} ({b['actie']}): {b['citaat']}")
        arr = ", ".join(lit(v) for v in dict.fromkeys(velden))
        sets.append(f"sources = pg_temp.slot(p.sources, array[{arr}])")
        print(f"update public.places p set {', '.join(sets)}\nwhere p.slug = {lit(b['slug'])};")
    print("\ncommit;")


if __name__ == "__main__":
    main()
