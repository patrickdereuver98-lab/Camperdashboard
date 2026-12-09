# Verdachte nachtprijzen nagelopen (B6, 9 december 2026)

Backlog taak 20, sprintplan B6, LANCERING 1.2. Bouwer, 9 december 2026 07:00 tot 08:30 UTC.

## Uitkomst

| | Aantal |
|---|---|
| Plekken met een verdachte prijs (regel van `price-check.ts`, niet verborgen) | 70 (65 campings onder € 8, 5 met een vanaf-prijs ver onder het hoogste tarief) |
| Bevestigd: de prijs staat zo in de bron | 46, waarvan 23 met een toeslag per persoon aangevuld of rechtgezet |
| Gecorrigeerd met citaat | 10 |
| Leeggemaakt (bron noemt geen camperprijs, of de site was niet leesbaar) | 14 |
| Van gepubliceerd naar concept door de publicatieregel | 1: **Boerderij camping Kaag** (de site verhuurt alleen een safaritent; zonder prijs haalt de plek de regels niet) |
| Open in de weergave Verdachte prijzen na afloop (live gemeten) | **0** (47 plekken voldoen nog aan de signaalregel, alle 47 nagekeken door beheer) |

Back-up van alle 70 rijen vóór de wijziging: `private.b6_prijzen_20261209` (status, prijs, prijsnotitie, toeslagen,
toeristenbelasting inbegrepen, sources). Terugzetten: zie de kop van `correcties.sql` (alleen de prijsvelden en de
sloten in `sources.beheer`, niet de hele `sources`). De back-up mag weg na 9 maart 2027. De SQL staat in
[`correcties.sql`](verdachte-prijzen-2026-12-09/correcties.sql), gemaakt met
[`besluiten.py`](verdachte-prijzen-2026-12-09/besluiten.py) (per plek het besluit, de bron en het citaat).

## Wat er meestal aan de hand was

Bij bijna alle minicampings en SVR-campings klopt de lage prijs wél: ze rekenen een lage prijs voor de plaats ("Camper
€ 6,00") plus een prijs per volwassene per nacht. Zo is het datamodel ook bedoeld (PRD: "Kampeerplaats € 24,50" als
nachtprijs, "Per persoon € 5,00" bij de extra kosten; `trip-extras.ts` telt de toeslag per persoon mee in het totaal
voor twee personen). Het echte probleem zat vaak in de toeslagen:

- **De toeslag per persoon ontbrak of had het verkeerde etiket** (23 bevestigde plekken, plus enkele correcties). "Extra persoon" telt niet mee in het
  totaal, "Per persoon" wel. Voorbeeld: De Duunnen, "overnachting €7,50 p.p.p.n." stond als "Extra persoon"; het totaal
  voor twee personen was daardoor € 15 te laag.
- **Een prijs van iets anders**: elektra (Bessenhof € 7,50), privé sanitair (De Jonkerhoeve € 5), de prijs voor
  introducés van leden (Zonnelust € 5,50), een groepsaccommodatie (De Nachtzwaluw € 15), een kinderprijs als
  toeristenbelasting (De Stropielekker).
- **Een tarief voor iets anders dan een camper**: alleen huurtenten of pods (Campland Arcen, TentindeTuin, Boerderij
  camping Kaag).

Bij een correctie gebruiken we de prijs voor een camper; staat er een ledenprijs naast een gastenprijs, dan de prijs
die iedereen betaalt (de ledenprijs in de prijsnotitie). Elk aangeraakt veld (`price_eur`, en waar nodig
`price_extras`, `price_note`, `tourist_tax_included`) staat nu in `sources.beheer`: een volgende lezing van de
scraper zet niets stil terug, maar maakt een voorstel in de Triage Inbox (R61).

## Code

- `web/src/app/admin/plekken/price-review.ts`: `priceChecked()` en een vlag `checked` per rij. Een prijs die beheer
  heeft vastgezet staat in de weergave Verdachte prijzen apart onder "Nagekeken door beheer"; de teller telt alleen
  wat nog open is.
- Migratie `20261209080000_verdachte_prijs_nagekeken`: `private.plekken_tellen()` telt dezelfde open lijst, zodat de
  dagstand en de Plekken-zone (A3) hetzelfde getal geven als het beheerscherm. Herbouwtest
  `13_verdachte_prijs_nagekeken`. Gaat live na het samenvoegen.

## Wat nog open is

- **45 gepubliceerde plekken hebben een nachtprijs gelijk aan een toeslag** (32 daarvan al vastgezet door beheer),
  gemeten op 9 december. Vaak toeval (plaats en persoon kosten allebei € 6), soms een fout. Hoort bij de rest van B6.
- **Vier sites niet te lezen** (De Stjelp, Camping Jambor, Camping Alkmaar, De Kleine Heerlijkheid): prijs leeg. Komt de
  site terug, dan maakt de lezer een voorstel.
- **Bronnen van 2021 of 2025** (De Weidenbos, Camping Adrichem): bevestigd zoals ze er staan; een eigenaar die reageert
  of een nieuwe lezing kan ze bijwerken.
- **Minicamping Driehuis**: "Volwassenen € 2,50" uit de tabelvolgorde van de site gelezen; bij twijfel in beheer nakijken.

## Per plek

Actie: B = bevestigd, C = gecorrigeerd, L = leeggemaakt. Status vóór de wijziging; bron gelezen op 9 december 2026.

| Plek | Status | Was | Actie | Nu | Citaat uit de bron | Bron |
|---|---|---|---|---|---|---|
| Op Gen Beukelskoel | published | € 7,00 | B | € 7,00 | Camper (tot 7 meter) € 7,00 p/n; Volwassene € 8,00 pp/n (laagseizoen) | camping-opgenbeukelskoel.com/tarieven |
| Camping Buitenwereld | published | € 7,50 | B | € 7,50 | tent / caravan / camper* €7,50; (extra) persoon €5,50 | campingbuitenwereld.nl/tarieven-camping.html |
| De Dassenplas | published | € 5,00 | B | € 5,00 | Caravan, camper, vouwwagen of tent, per nacht € 5,00; Volwassenen, per persoon € 4,25 | dassenplas.nl/tarieven |
| De Ossendijk | draft | € 6,00 | L | leeg | Kamperen, per nacht € 17,75 (niet gezegd of dat per persoon of per plaats is; € 6 staat nergens) | naturistenverenigingvrijuit.nl/tarieven |
| Mens en Natuur | draft | € 5,50 | L | leeg | De tarieven (per persoon per nacht): Kamperende gasten (NFN of IFN kaart verplicht) € 15,00 | mensennatuur.nl/kamperen/kampeertarieven |
| 't Grasbroek | published | € 6,90 | B | € 6,90 | Tarieven voor leden van de SVR: per persoon per nacht € 5,70; Camper € 6,90 | grasbroek.nl/tarieven |
| Veldhuis | published | € 6,00 | B | € 6,00 | Prijzen per nacht per persoon: Persoon € 5,00; Caravan, camper € 6,00 (de toeslag 'extra persoon € 24' was de prijs voor 2 personen) | rabbinge.nl/onze-tarieven |
| camping de Veldboom | draft | € 6,50 | B | € 6,50 | per persoon inclusief douche € 8,50; camper € 6,50 ('extra persoon € 11' hoort bij het natuurhuis) | ageveldboom.nl/prijslijst-mini-camping |
| Bessenhof | draft | € 7,50 | L | leeg | Kampeertarieven zijn inclusief kampeerplaats, kosten zijn per persoon, per nacht. Kampeerbijdrage volwassenen € 15,- (€ 7,50 was elektra) | zhlb.nl/zhlbj4/tarieven |
| Kleine Camping De Duin | published | € 7,00 | B | € 7,00 | Per persoon € 8,00; Camper € 7,00 (of: caravan/camper inclusief 2 personen en elektra € 25,00) | kleinecampingdeduin.nl/prijzen |
| Camping Annerveenschekanaal | published | € 6,00 | B | € 6,00 | Personen vanaf 13 jaar: € 7,00; Tent/caravan/camper: € 6,00 | campingannerveenschekanaal.nl/tarieven |
| Scouting kampeerterrein Eerde | published | € 6,25 | L | leeg | Niet-scouts: € 6,70 /p.p. per nacht (excl. toeristenbelasting); € 6,25 is een deel daarvan | eerde.scouting.nl/praktisch/tarieven |
| Campland Arcen | published | € 12,50 | L | leeg | Alleen pods ('Natuurpod vanaf € 70 per nacht'); geen prijs voor een kampeerplek | campland.nl |
| Naturistenvereniging Heliantus | published | € 6,00 | C | € 12,00 | Leden betalen € 6,- per nacht per kampeerplaats. NFN gasten betalen € 12,- per nacht per kampeerplaats, exclusief € 2,30 toeristenbelasting p.p.p.n. | heliantus.nl/tarieven-en-lidmaatschap |
| Landschapscamping 't Lentinck | published | € 7,00 | B | € 7,00 | Overnachtingstarieven 2026: persoon € 7,42; plaats € 7,00 | lentinck.nl/?page_id=12 |
| De Duunnen | published | € 5,00 | B | € 5,00 | overnachting €7,50 p.p.p.n.; camper € 5,00 | minicampingdeduunnen.nl/tarieven |
| De Stjelp | published | € 7,30 | L | leeg | Site niet bereikbaar op 9 december (https geen verbinding, http 503) | camping-de-stjelp.nl |
| Zwanenburg | published | € 5,00 | B | € 5,00 | Volwassene € 4,50; Camper/caravan/grote tent € 5,00 | campingzwanenburg.nl/tarieven |
| Molenhof | published | € 5,50 | B | € 5,50 | Persoon € 6,00 per nacht; Camper, caravan of tent € 5,50 per nacht | minicampingmolenhof.nl/tarieven |
| Camping Adrichem | published | € 5,50 | B | € 5,50 | Prijzen per dag 2025: Volwassenen € 8; Camper/caravan € 5,50 | camping-adrichem.nl/prijzen |
| Minicamping De Klompen | published | € 6,00 | B | € 6,00 | Onze prijzen in euro's per nacht: Persoon € 6,00; Camper € 6,00 | minicampingdeklompen.nl/minicamping |
| De Buitenplaats | published | € 7,00 | B | € 7,00 | Camper € 7,- per nacht; Per Volwassene € 7,50 nacht | loeigoeiezuivel.nl (prijslijst camping) |
| Camping Boerderij de Schans | published | € 5,00 | L | leeg | Alleen arrangementen ('met 2 personen 4 weken … 700 euro'); € 5 is de prijs per extra persoon per dag | camping.boerderijdeschans.nl/tarieven |
| De Jonkerhoeve | published | € 5,00 | C | € 23,00 | Kampeerplaats laagseizoen, niet-SVR-leden € 23,00 (SVR € 21,00); inbegrepen 2 personen, elektra; € 5 was het privé sanitair | camping-dejonkerhoeve.nl (kampeertarieven 2027, pdf) |
| Oud Meijenhorst | published | € 6,00 | B | € 6,00 | € 6,25 per persoon, incl. douche; € 6,00 per camper, incl. stroom | campingom.nl |
| Wagenvoort | published | € 5,50 | B | € 5,50 | SVR-camping: Caravan of tent € 5,50 per nacht; 12 jaar en ouder € 6,50 p.p. per nacht (camper niet apart genoemd) | kampeerboerderijwagenvoort.nl/prijzen-2021 |
| De Tesseplekke | published | € 5,00 | B | € 5,00 | 1e 2 personen €8,00 p.p.* (*inclusief toeristenbelasting); Camper €5,00; € 1 p.p. is de toeslag voor niet-SVR-leden | tesseplekke.nl/tarieven |
| De Nachtzwaluw | published | € 15,00 | L | leeg | Alleen tarieven van de groepsaccommodatie (€ 15,00 p.p.p.n. voor basisscholen); geen camperprijs | hetzwaluwnest.nl/tarieven |
| PietershoeK | published | € 6,00 | B | € 6,00 | Camper € 6,00 excl. elektriciteit; Overnachtingstarief Volwassenen € 7,25; gemeentelijke belastingen per persoon per nacht € 1,90 | pietershoek.nl/tarieven-en-kortingen |
| Dennedune | published | € 6,75 | C | € 7,50 | Prijzen per nacht: Per persoon (13+): € 12,50; Caravan/camper: € 7,50 | dennedune.nl/prijzen-en-info |
| Boerderijcamping Gieben | draft | € 4,50 | B | € 4,50 | Prijzen per nacht: Overnachting volwassene € 5,00; Grote camper € 4,50 | boerderijcampinggieben.nl/prijzen.html |
| Landgoed De Barendonk | published | € 7,00 | B | € 7,00 | Per persoon, per nacht 8,- / 7,-; Tent, caravan, camper 8,- / 7,- (hoog/laag); toeristenbelasting 2,- | barendonk.nl (tarieven 2026, pdf) |
| 't Amans | published | € 4,50 | B | € 4,50 | Camper p.n. € 4,50; Volwassenen vanaf 13 jaar p.n.p.p. € 7,00 | amans.nl/tarieven |
| Boerderij camping Kaag | published | € 7,00 | L | leeg | Alleen huur van een safaritent (weekend 315 euro); geen prijs voor een eigen camper | boerderijcamping-kaag-eiland.nl/mijn-werk |
| Camping Maereheerd | published | € 4,50 | B | € 4,50 | Per persoon € 5,00 (niet-SVR € 6,00); Camper groot € 4,50 | campingmaereheerd.nl/?page_id=11 |
| Camping Alkmaar | published | € 5,00 | L | leeg | Camperplaatsen alleen via online boeken, zonder prijs op de site; € 5 niet terug te vinden | campingalkmaar.nl/accommodaties/kamperen |
| Recreatiepark de Jerden | draft | € 6,90 | B | € 6,90 | Caravan / tent / camper basisplaats € 6,90 (hoogseizoen € 7,90); Volwassene € 6,75 | recreatieparkdejerden.nl (prijslijst 2026, pdf) |
| TentindeTuin | published | € 5,00 | L | leeg | Alleen een huurtent ('65 per nacht & Volwassenen 10 euro p.p.p.n.'); geen prijs voor een eigen camper | detuinindestad.nl/de-camping |
| Zonnelust | published | € 5,50 | C | € 20,00 | Plaats per nacht (incl. 1-2 personen): leden € 5,50, houders NFN-jaarkaart € 20,-; € 5,50 per persoon gold voor introducés van leden | zonnelust.nl/tarieven-zonnelust |
| Stroaterhof | published | € 5,00 | L | leeg | Alleen 'twee personen voor € 27,- per nacht met een auto en tent' en arrangementen; geen camperprijs | straoterhof.nl/prijzen |
| Camping Den Borg | published | € 17,00 | C | € 28,00 | Nachttarief (inclusief toeristenbelasting en electra 2kWh per dag): 1 persoon + tent / caravan €18,50; 2 personen + tent / caravan €28,00 | denborg.nl/tarieven |
| De Stropielekker | published | € 7,50 | C | € 7,00 | 1 sep - 1 nov: personen (incl. toeristenbelasting / afvalheffing) € 6,00; camper € 7,00 (hoogseizoen € 6,50 en € 7,50); 'toeristenbelasting € 5,50' was de kinderprijs | destropielekker.nl/tarieven |
| Camping Jambor | draft | € 7,00 | L | leeg | Site weigert ons (403, beveiliging van de host); niet te controleren | camping-jambor.nl |
| Minicamping 't Sluisje | published | € 5,00 | B | € 5,00 | Camper per nacht € 5,00; Persoon vanaf 17 jaar € 5,00 | campinghetsluisje.nl/tabel-met-prijzen |
| Kerkemeijer | draft | € 7,50 | B | € 7,50 | Per persoon per nacht €5,50; Per caravan/camper/tent per nacht €7,50 | kerkemeijer.nl/camping |
| Evensterk | published | € 6,00 | B | € 6,00 | Tent of caravan of camper (per nacht) 6,-; Persoon inclusief milieubelasting, toeristenbelasting (per nacht) 7,50 | evensterk.nl/prijslijst |
| De Kloostermuur | published | € 6,50 | B | € 6,50 | Hoogseizoen: Caravan, camper of tent € 7,50; Volwassene € 7,00 (laagseizoen € 6,50) | kloostermuur.nl |
| De Esrand | published | € 6,00 | B | € 6,00 | Per persoon (SVR-leden) € 5,00, niet-leden € 6,00; Camper € 6,00 | deesrand.nl/tarieven |
| Minicamping Koenders | published | € 5,75 | B | € 5,75 | Tarieven per overnachting 2026: Per persoon inclusief douche en milieuheffing €6,50; Camper €5,75 | minicamping-koenders.nl |
| Camping de Eikelaar | published | € 23,50 | B | € 23,50 | Per nacht voor 2 pers., verharde camperplaats: voorseizoen € 24,00, hoogseizoen € 25,00, naseizoen € 23,50 | campingdeeikelaar.nl/tarieven |
| Camping Erve de Weijenberg | published | € 7,00 | B | € 7,00 | Per persoon per dag €7,50; Per plaats per dag €7 | ervedeweijenberg.nl/tarieven |
| Camping de Hertenweide | draft | € 7,50 | B | € 7,50 | Volwassen € 3,00 p.p.p.n; Camper € 7,50 p.n. | campingdehertenweide.nl/decamping/prijslijst |
| Camping de Wijde Blik | published | € 7,80 | B | € 7,80 | per persoon inclusief € 1,35 toeristenbelasting € 8,30; vouwwagens / campers € 7,80 | campingdewijdeblik.nl/tarieven-toeristisch-kamperen |
| Natuurkampeerterrein Twilhaar | published | € 7,00 | B | € 7,00 | tarieven per nacht: Persoon €7,50; Plek €7,-; 2 personen 1 nacht kost €22,-; Tarieven zijn inclusief toeristenbelasting | campingtwilhaar.nl/tarieven.html |
| Camping Jelly's Hoeve | published | € 6,00 | C | € 25,50 | Kampeerplaats (incl. 2 personen, auto, caravan, camper of tent …) € 25,50; Extra persoon/logé, p.p.p.n. €5,00 | jellyshoeve.nl/kampeertarieven |
| Natuurcamping Fazantenhof | published | € 5,00 | C | € 17,00 | Basis Kampeerplaats € 12,00 / € 15,00; Camper € 5,00; Volwassen persoon € 6,00 per nacht | campingfazantenhof.nl/nl/tarieven |
| Fûgelfrij | published | € 6,50 | B | € 6,50 | Standplaats camper: €6,50 p.n.; Volwassen: €7,50 p.p.p.n. | fugelfrij.com/nieuws |
| Synneveer | published | € 5,75 | C | € 8,75 | Tarieven per nacht: € 6,50 per persoon; € 8,75 per camper; € 5,75 per tent | campingsynneveer.nl/prijslijst |
| Strosteeg | published | € 6,00 | B | € 6,00 | Personen € 5 per dag; Kampeerplek (klein/groot) € 6,- of 9,- per dag | strosteeg.nl |
| De Weidenbos | published | € 5,50 | B | € 5,50 | Tarieven kamperen 2021: 1 Persoon incl. warmwater € 5.50; Caravan / tent of camper €5.50 | deweidenbos.nl/tarieven-camping |
| De verborgen hoek | published | € 7,50 | B | € 7,50 | Camper €7,50; persoonsgebonden met warmwater en milieuheffing en toeristenbelasting € 7,75/pp/nacht | deverborgenhoek.nl/kamperen/tarieven |
| Minicamping Driehuis | published | € 7,50 | B | € 7,50 | Prijzen per overnachting: Volwassenen excl toeristenbelasting € 2,50; Camper incl milieuheffing € 7,50; Toeristenbelasting p.p.p.n. € 0,95 | minicampingdriehuis.com/site4/tarieven-en-openingstijden |
| De Gouberville | published | € 7,50 | B | € 7,50 | Prijs per persoon €6,00; Camper €7,50 (of: caravan/camper inclusief 2 pers/stroom/TB €25,70) | minicampingdegouberville.nl/tarieven |
| De Kempe | published | € 7,00 | B | € 7,00 | Prijslijst 2026: per persoon € 10,90; caravan of camper € 7,00 | dekempe.nl/tarieven.html |
| Camping De Groene Halte | published | € 6,50 | C | € 25,00 | Voor campers: € 25,00 per overnachting (voor SVR leden € 24,50); 'Camper: € 6,50' staat onder eventuele extra kosten | campingdegroenehalte.nl/tarieven |
| Camping Landgoed Den Heuvel | published | € 6,00 | B | € 6,00 | 1 persoon € 9,- incl toeristen belasting; Campers € 6,-; 2 personen auto/caravan/camper € 28,- per nacht | camping-landgoeddenheuvel.nl/kamperen |
| De Vogelpoel | published | € 7,00 | B | € 7,00 | Basisplaats 2 personen €12,50 + 1 grote tent, caravan of camper € 7,00; extra volwassene € 6,25 | devogelpoel.nl/Tarieven |
| De Kleine Heerlijkheid | published | € 7,50 | L | leeg | Geen prijzen op de site (één pagina, geen tarieven) | minicampingdekleineheerlijkheid.nl |
| De Zilveren Maan | published | € 5,50 | B | € 5,50 | Kosten per overnachting: per persoon € 6,50; camper € 5,50 | zilverenmaan.nl/tarieven |
| Hessenoord | published | € 7,00 | B | € 7,00 | Volwassenen € 9,00; Camper € 7,00 | campinghessenoord.nl/tarieven |
