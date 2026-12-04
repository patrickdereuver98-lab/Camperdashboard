# Plan: meer echte camperplaatsen (3 december 2026)

> Opdracht Patrick (3 december 2026): "te weinig camperplekken: rescrapen, kijken of het uit de data kan komen die we
> hebben, of een replan maken om ze toe te voegen". Dit plan valt onder het [Dataplan](dataplan-2026-11.md) (Fase 1 en 2:
> ontdekken) en het [bronnenbeleid](bronnenbeleid.md). Status in het [implementatieplan](specs/06-implementatieplan.md).

## Nulmeting (live, 3 december 2026)

| Soort | Online | Concept | Verborgen |
|---|---|---|---|
| Camperplaats | 340 | 134 | 4 |
| Camping | 1.777 | 931 | 23 |
| Boerderij | 233 | 69 | 2 |
| Jachthaven | 36 | 8 | 1 |

Driekwart van de gids is camping. Wie "camperplaats" zoekt, verwacht ook de gemeentelijke plekken, plekken bij de boer, bij
jachthavens en bij restaurants. Dat is het grootste gat met Campercontact en park4night.

## Wat we al hebben (geen nieuwe bron nodig)

1. **Verkeerd label (±13 plekken).** `kind()` in `supabase/functions/pipeline/osm.ts` maakt van elke `tourism=camp_site`
   een camping, ook als de naam "Camperplaats Erfdijk" of "Camperpark Amsterdam" is (5 online, 8 concept). **Gedaan in
   deze PR:** een camp_site met camperplaats, camperpark, camperstop, stellplatz of wohnmobil in de naam wordt camperplaats
   (boerderij en jachthaven gaan voor). De OSM-run zet de soort bij de volgende run goed, behalve waar beheer hem heeft
   vastgezet. Bewust niet: elke camping met `motorhome=designated` (±320) omzetten; dat zijn meestal echte campings met
   camperplekken.
2. **134 concept-camperplaatsen.** 117 hebben contact (website 116, e-mail 75, telefoon 54), maar missen beslisfeiten:
   vertrekregel bij 7, prijs bij 68, stroom bij 89. Eén gerichte ronde van scraper en stealth-lezer op deze 117 websites,
   met voorrang in de wachtrij, en de rest als opdracht in Doe mee. De publicatieregel blijft gelijk (contact plus 2 van 4
   kernfeiten). Schatting: 20 tot 50 erbij online (aanname, na de ronde meten).
3. **OSM buiten de query.** In `private.osm_tags` staan 472 objecten die niet in `places` staan, waaronder 68
   `caravan_site` zonder motorhome-tag en 11 parkeerplaatsen met `motorhome=yes`. Eerst per groep uitzoeken waarom ze er
   niet in staan (verwijderd met dode site, privé, buiten de query), dan de query of de regel aanpassen. Schatting: 10 tot
   70 erbij.
4. **72 verwijderde camperplaatsen** (`private.verwijderde_plekken`, website dood). Niet blind terugzetten; alleen terug
   als een tweede bron (gemeente, OSM met recente wijziging, eigenaar) laat zien dat de plek bestaat.

## Nieuwe bronnen (ontdekken)

5. **Gemeenten (tier 1, grootste winst).** Elke gemeente met een camperplaats noemt die op haar eigen site of in de APV.
   Zoekagent per gemeente (342) met een vaste vraag ("camperplaats" op het domein van de gemeente en de VVV), resultaat
   als kandidaat in `bron.work_items`, met de letterlijke zin en het adres. Daarnaast open datasets via
   `tools/data-collectors/zoek_ckan.py` (data.overheid.nl, PDOK); nu draait alleen Zuid-Holland (74 punten).
6. **Google `rv_park` (98 kandidaten 'nieuw' in `discovery_candidates`).** Alleen als hint gebruiken: de voorwaarden van
   Google Maps Platform staan opslaan van hun inhoud niet toe. Een kandidaat wordt pas een plek als de eigen website, de
   gemeente of OSM hem bevestigt.
7. **Jachthavens en boerderijen.** Zoekagent op "camperplaats jachthaven" en "camperplaats boerderij" per provincie, met
   dezelfde regels.
8. **Archie's, SVR en partnerexports blijven dicht** zolang er geen schriftelijke toestemming is (README 74,
   bronnenbeleid §3a).

## Stap 4b: bekendmakingen afwerken (proef 4 december 2026)

Live stand 4 december: camperplaats 389 online (was 340), 85 concept. In `discovery_candidates` staan 498 open
bekendmakingen. Grove indeling op de titel: ±130 besluiten (verleend, toestemming, verkeersbesluit), ±330 aanvragen of
procedurestappen (verlenging, ontwerp), ±36 negatief (opheffen, verbod, geweigerd).

Proef op 9 recente besluiten (zoekopdracht op adres):

| Uitkomst | Aantal | Voorbeelden |
|---|---|---|
| Hebben we al, maar de kandidaat ligt 0,7 tot 1,2 km verderop (locatie is de plaats, niet het adres) | 2 | Het Lindepad (Lunteren/Kootwijkerbroek), Molenheide (Wanroij/Wilbertoord) |
| Bestaat, nieuw voor ons, alleen in gidsen te vinden (geen eigen website gevonden) | 1 | Smit's Boer & Goed, Noordervaart 188, Stompetoren |
| Niets gevonden (nog niet gebouwd, of anders genoemd) | 6 | Bakel, Vorden, Meppel, Breda |

Lessen: (1) eerst elk adres via PDOK op huisnummer plaatsen en opnieuw vergelijken met `places` (binnen 150 m), anders
tellen we bestaande plekken dubbel; (2) daarna pas zoeken, en alleen besluiten, geen aanvragen; (3) verwachte opbrengst
±1 op 6 à 9 besluiten, dus 15 tot 25 nieuwe plekken uit ±130 besluiten (aanname); (4) veel nieuwe boerderijplekken hebben
geen eigen site, dus zonder besluit over gidsvermeldingen (README 160) komen ze niet verder dan kandidaat.

### Uitvoering 4 december 2026 (akkoord Patrick)

1. **Adressen via PDOK** (`web/scripts/bekendmakingen-adres.ts`, regels in `src/lib/bekendmaking-adres.ts`): adres uit de
   titel, PDOK op huisnummer, alleen als straat, nummer, postcode en gemeente kloppen. Van de 498 open kandidaten: 86
   bleken een plek die we al hebben (de oude locatie lag 0,5 tot 5 km ernaast), 36 negatief (opheffen, verbod, ingetrokken)
   naar `geen_plek`. Ontdubbeld per adres bleven 105 besluiten en 151 aanvragen over.
2. **Zoekronde op de 105 besluiten** (twee zoekagenten, hoogstens 2 zoekopdrachten per besluit): 50 "bestaat", 44
   onzeker (alleen de vergunning, geen vermelding elders), 9 nee (ingetrokken, gesloten, niet gebouwd), 4 al bekend.
3. **Naar conceptplekken** (`web/scripts/bekendmakingen-plekken.ts`): **27 nieuwe conceptplekken** (19 camperplaats, 6
   boerderij, 2 jachthaven), allemaal `draft` met `status_locked`, met `sources.bekendmaking` (kandidaten, links naar de
   bekendmakingen, bewijs-URL's). 11 bleken bij nadere controle al bekend (binnen 150 m, zelfde website, of dezelfde naam
   binnen 3 km), 12 overgeslagen zonder precieze locatie (alleen de plaats bekend). Kandidaten staan op `toegevoegd`.
4. **Nog te doen:** alleen 2 van de 27 hebben een eigen website, dus de scraper vult weinig. Vrijgeven in Beheer kan pas
   met contact en twee kernfeiten; voor de rest is Doe mee of een mail aan de gemeente nodig. De 44 onzekere besluiten en
   151 aanvragen blijven kandidaat; over een halfjaar opnieuw zoeken (een aanvraag van nu is dan misschien gebouwd).

### Ronde 2: alle onzekere besluiten en aanvragen beoordeeld (4 december 2026)

Opdracht Patrick: "check alle onzeker en aanvragen, keur ze goed of af". 195 items (42 onzekere besluiten, 2 zonder
locatie, 151 aanvragen), vier zoekagenten met een vaste goed/af-regel; volledige lijst met reden per item in
[beoordeling bekendmakingen](bekendmakingen-beoordeling-2026-12.md).

| Uitkomst | Aantal |
|---|---|
| Afgekeurd: nog niet gerealiseerd | 103 |
| Afgekeurd: locatie onvindbaar (beleidsstuk zonder plek) | 17 |
| Afgekeurd: ingetrokken of geweigerd | 9 |
| Afgekeurd: geen overnachtingsplek (stalling, alleen overdag, alleen met saunapakket) | 9 |
| Afgekeurd: gesloten | 4 |
| Goedgekeurd, al bekend (zelfde plek onder een andere naam of locatie) | 25, plus 12 kandidaten bij de handcontrole |
| Goedgekeurd, nieuwe conceptplek | 18 |

Daarnaast de 9 "nee"-uitkomsten uit ronde 1 afgekeurd, de dubbele Parking Varkensweide samengevoegd (`merged_into`) en
Familie Abma (Nijhuzumerdyk 3, Workum) alsnog geplaatst. **Stand bekendmakingen:** 402 bekend, 274 geen plek, 81
toegevoegd, 1 open (Parking Oude Bibliotheek, Wijchen: goedgekeurd, maar parkeerterrein zonder adres; pin in Beheer
zetten). **47 nieuwe conceptplekken uit bekendmakingen in totaal** (32 camperplaats, 9 boerderij, 5 jachthaven, 1
camping), allemaal vastgezet tot Beheer ze vrijgeeft.

Kanttekeningen voor Beheer: Parking Bemmel (status twijfelachtig volgens een reviewer), Stellplatz De Ritte (één gids,
negatieve reviews), Camperplaats Heijen (tijdelijk of definitief onbekend), Jachthaven De Bijland (naast onze Camping De
Bijland). Afgekeurd als "nog niet gerealiseerd" over een halfjaar opnieuw bekijken.

### Websites en contact voor de conceptplekken (4 december 2026)

Opdracht Patrick: eigen websites en contactgegevens zoeken. Twee zoekagenten over de 47 conceptplekken, daarna
`web/scripts/conceptplekken-contact.ts` (alleen lege velden, nooit een gids of sociaal netwerk als website, een website
die al bij een andere plek hoort wordt niet ingevuld; herkomst in `sources.contact_zoek`; plek met nieuwe website in de
scrape-wachtrij). Resultaat: 17 plekken aangevuld (2 nieuwe websites, 7 telefoonnummers, 2 e-mailadressen, 9
beheerders). Camperplaats bij Camping De Plagge bleek onze Camping De Plagge en is samengevoegd (46 actieve
conceptplekken). Daarnaast de woonplaats van 30 plekken via PDOK goedgezet (de buurplaats stond erin, bv. Yerseke in plaats
van Kruiningen); de slug houdt de oude plaatsnaam.

Stand: 8 met website, 10 met telefoon, 4 met e-mail; **32 zonder enig contact**. Bij die 32 gaven de zoekresultaten
alleen gidsen: het zijn vooral gemeentelijke parkeerplaatsen en kleine boerderijplekken zonder eigen site. Telefoonnummers
komen deels alleen uit gidsen (Campercontact, Campertunity, havengidsen). Volgende stap: per gemeente de pagina over
camperplaatsen zoeken (VVV of gemeente), of de plekken als opdracht in Doe mee zetten.

Gemeentepagina's (opdracht Patrick, zelfde dag): voor de 11 gemeentelijke plekken alleen bij 't Groentje Kolhorn een
passende pagina (visitkopvanholland.nl, met telefoon en e-mail van het havenbeheer). Voor de andere tien vonden we alleen
besluiten in het Gemeenteblad, geen gemeente- of VVV-pagina over de plek; daaruit wel de beheerder (6 gemeenten).
Stellplatz De Ritte staat niet in het aanwijzingsbesluit van Nissewaard (alleen Hongerlandsedijk en Stompaardsedijk):
eigendom en status onzeker, Beheer kijkt vóór vrijgeven. Stand: 9 met website, 11 met telefoon, 5 met e-mail, 31 zonder
contact.

### Aanvullen en online (4 december 2026, opdracht Patrick: "doe 1 en 2, daarna alle 46 live")

Twee agenten lazen per plek de bekendmaking en één gidspagina (Campercontact, soms promobil of Campertunity; geen
blokkades). Verwerkt met `web/scripts/conceptplekken-feiten.ts` en de controles in `src/lib/feit-schoon.ts` (getal in het
citaat, ook voluit of in uren; formaat per kolom):

- **Direct (bekendmaking, tier 1):** aantal plekken bij 7, maximale verblijfsduur bij 2. De meeste bekendmakingen zijn
  vergunningsmeldingen zonder aantallen of regels.
- **Direct (contact):** 4 eigen websites (De Dwaze Herder, De Kleine Heibloem, Camperplaats Leudal, Ooldershoeve), 7
  telefoonnummers, 7 e-mailadressen. Plekken met een nieuwe website staan in de scrape-wachtrij.
- **Voorstel in de Triage Inbox (gids, tier 3): 235**, waarvan stroom 33, honden 35, water 34, loospunt 30, aantal plekken
  37, prijs 26 (Campercontact-schatting voor 2 personen), maximale verblijfsduur 16, seizoen 7. Vertrektijd: nergens.
- Stellplatz De Ritte: website en e-mail van de gemeente Nissewaard (homepage) niet overgenomen.

Stand van de 46: 29 met contact, 10 met aantal plekken, 9 halen de publicatieregel. **45 online** (besluit Patrick,
README 161, `status_locked`); **Jachthaven bij Van Assema blijft concept** (Campercontact: permanent gesloten).
Slugs van 30 plekken gelijkgetrokken met de juiste woonplaats (oude slug in `sources.oude_slug`; ze stonden pas minuten
online). Camperplaatsen online: 389 → 421.

## Losse serviceplekken

9. In `service_points` staan 276 loospunten en waterpunten uit OSM. Ze worden nu alleen aan een plek binnen 150 m
   gekoppeld. Een eigen kaartlaag "Lozen en water" is een veelgevraagde functie (zie de marktanalyse van 3 december
   2026), maar het zijn geen overnachtingsplekken. **Besluit nodig van Patrick** (README 157).

## Volgorde en meten

| Stap | Wat | Moeite | Verwachte opbrengst |
|---|---|---|---|
| 1 | Label-regel (deze PR) | Klein | +5 online, +8 concept |
| 2 | Ronde op 117 concept-camperplaatsen | Klein | +20 tot 50 (aanname) |
| 3 | OSM-groepen uitzoeken en query aanpassen | Klein tot middel | +10 tot 70 (aanname) |
| 4 | Zoekagent per gemeente | Groot | Onbekend; grootste bron buiten OSM |
| 5 | Google-hints laten bevestigen | Middel | +20 tot 40 (aanname) |
| 6 | Jachthavens en boerderijen | Middel | Onbekend |

Na elke stap tellen we opnieuw met dezelfde query als in de nulmeting en zetten we het getal in het implementatieplan.
Verzinnen blijft verboden: een kandidaat zonder bron met adres en letterlijke zin komt niet online.
