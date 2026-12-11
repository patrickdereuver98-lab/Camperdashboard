# Droge proef parser 51: twee tijden op één pagina, seizoen en vertrek (11 december 2026)

> Bouwer 20:00 Amsterdam, backlog 63. Doel: de leesfouten uit [herlees-portie 3](herlees-portie-3-2026-12-11.md) uit de
> lezer halen vóór een volgende portie. Live is niets gewijzigd; `pipeline` uitrollen doet de orchestrator na de merge
> (`web/scripts/deploy-pipeline.sh`).

## Wat parser 51 anders doet

**Vertrek (groep 1 en 3 van het verslag, en punt e):**

1. **"13.oo uur" met letters o** wordt gelezen als 13.00. De punt in "13.oo" knipte de zin "Kampeerplaatsen: vanaf
   13.oo uur kun je inchecken, voor 11.00 graag uitchecken" door, waardoor de 11:00 het woord "Kampeerplaatsen" kwijt was
   (De Blauwe Lantaarn).
2. **Huren in de zin zelf:** "Bij huur van een caravan gelden andere tijden: … vertrek voor 10.00 uur" telt als
   verhuurtijd ("bij huur", "huur van een", "gehuurd", "huurt"), zolang de zin geen camper of kampeerplaats noemt
   (Rollecate).
3. **Blokhut en blokhuizen** tellen als verhuur; "minicamping" telt als kampeerstuk (De Hulsdonken: "Vertrek: Voor
   10:30u" bij de blokhuizen). Eén tijd voor allebei blijft gelden: "Aankomst voor kampeerplek of houten blokhut vanaf
   13.30 uur". Een uitzondering "(muv blokhut -> zie pagina blokhut)" maakt de tijd ervoor niet tot verhuur.
4. **De schaapskudde vertrekt ook:** "Vertrek vanaf de kooi vindt rond 9.30 uur plaats" is geen vertrektijd (kudde,
   kooi, schapen). Daarmee blijft bij Oldendiever "graag tussen 11.00 en 12.00 uur" over: 12:00.
5. **Een afgeronde zin over de receptie is geen kopje:** "Op zondag is de receptie gesloten. · Vertrek na 08.00 uur en
   voor 12:00 uur." Een kort blok kijkt nog steeds terug naar het kopje erboven ("Houseboats · Check-out tot 10:30"),
   maar niet als dat blok een hele zin is die alleen een voorziening noemt (Heide-Hof). Een accommodatie in die zin telt
   wel: "Aankomst gasten appartementen vanaf 16.00 uur. · Vertrek 10.00 uur 's ochtends" blijft verhuur.
6. **"ipv" zonder punten** is een betaalde optie, net als "i.p.v.": "Je kunt dan uitchecken om 14u ipv 11u" (Bij Ons).
7. **Een voorwaarde na een kort kopje:** "Geen vaste uitchecktijd. Bij drukte om 12.00 uur uitchecken" is geen vaste
   tijd (de proef vond dit bij een concept-camperplaats in Beesel nadat punt 5 erin zat).
8. **Aankomst "vanaf 13.00 uur kun je inchecken"**: hoogstens "kun je", "kunt u" of "mag je" tussen tijd en werkwoord.

**Seizoen (punt c en d):**

9. **Een deel van het jaar is niet de openingsperiode:** hoogseizoen, hoofdseizoen, laagseizoen, voorseizoen,
   naseizoen, tussenseizoen, midden(-)seizoen, midseizoen, winterseizoen, piekseizoen, topseizoen en zwemseizoen tellen
   niet. "Zomerseizoen" en "seizoenplaats" wel (bij havens en campings is dat meestal het hele seizoen), en "voor
   seizoen 2026" ook.
10. **"01 - April t/m 02 Oktober"** geeft "1 april – 2 oktober" (De Maiskolf), en "geopend van15 maart" of "van 3april"
    houden de dag.
11. **Het hele jaar of een periode van een gebouw:** sanitairgebouwen, toiletgebouw, douchegebouw, wasruimte,
    groepsaccommodaties, (buiten)zwembad en spartelbad zeggen niets over de camping (Midicamping van der Burgh).

`PARSER` in `pipeline/index.ts` is opgehoogd naar 51.

## Werkwijze

- Bron: alle **3.401** websiteteksten in `private.page_texts` (stand 11 december 2026, 19:04 UTC), per pagina een
  kopregel `### <adres>`, terug naar eenvoudige HTML (één alinea per regel), gelezen met `extract()` van parser 50
  (`origin/acceptatie`) en parser 51 (deze branch). Vergeleken: `departure`, `checkout_until`, `checkin_from`, `season`,
  `open_all_year`. Voor elk verschil de zin waar de waarde vandaan kwam.
- Zelfde beperking als op 10 december: de echte herlezing gebruikt de volledige HTML; dit is een indicatie per plek. De
  teksten en het proefscript staan niet in de repository (websitetekst, deels met contactgegevens).

## Cijfers

| | Parser 50 | Parser 51 |
|---|---|---|
| Teksten met een vertrekregel | 1.448 | 1.455 |
| "Twee vertrektijden: niet ingevuld" | 67 | 60 |
| Teksten met een aankomsttijd | 1.208 | 1.214 |
| Teksten met een seizoen | 973 | 861 |
| Teksten met "open hele jaar" | 312 | 313 |

## Vertrek en aankomst: 20 plekken anders

Vertrektijd (10 plekken). "Live" is `places` op 11 december. Geen vertrekregel verdwijnt behalve één foute bij een
concept.

| Plek | 50 | 51 | Live | Oordeel |
|---|---|---|---|---|
| camping-de-blauwe-lantaarn-wateren | leeg | 11:00 | 11:00 | beter (groep 1) |
| minicamping-rollecate-staphorst | leeg | 11:00 | 11:00 | beter (groep 1) |
| camping-oldendiever-diever | leeg | 12:00 | 12:00 | beter (groep 1) |
| minicamping-heide-hof-wellerlooi | leeg | 12:00 | 12:00 | beter (groep 3) |
| camping-bij-ons-groesbeek | 14:00 | 11:00 | 11:00 | beter (punt e) |
| de-grasplas-vorden | leeg | 11:00 | 11:00 | beter |
| de-veldzijde-losser | leeg | 11:00 | 11:00 | beter |
| kampeerboerderij-de-boskeelen-ossendrecht | leeg | 12:00 | 12:00 | beter |
| minicamping-archeryfarm-diessen | leeg | 12:00 | 12:00 | beter (11:00 hoort bij de blokhut) |
| naturistenvereniging-lichtbond-gelre-eerbeek (concept) | 10:00 | leeg | 12:00 | beter (10:00 was "De blokhut is beschikbaar … tot 10:00u") |

Aankomst (12 plekken, 2 overlappen met hierboven): 9 nieuwe of andere tijden die letterlijk in de zin staan (onder
andere Klaproosje "Vanaf 13.00 uur kunt u aankomen op camping", De Paal "Kampeerplaats en trekkershut: je mag inchecken
na 14.00 uur", De Holterberg 15:00 → 13:00 uit "Kampeerplaatsen en trekkershutten: aankomst vanaf 13.00 uur"), 2
tijden weg (De Liede: 14:00 was de blokhut, de kampeertijd 12:00 is gelijk aan de vertrektijd en valt daarom weg;
Archery Farm: 12:00 gelijk aan de vertrektijd) en De Blauwe Lantaarn 15:00 (huur) → 13:00.

## Seizoen: 155 plekken anders

| Uitkomst | Gepubliceerd | Concept of verborgen | Waarom |
|---|---|---|---|
| Seizoen leeg (was gevuld) | 105 | 6 | De oude waarde kwam uit hoogseizoen (49), laagseizoen (29), voorseizoen (18), naseizoen (5), winterseizoen (4), midden- of hoofdseizoen (2) of een gebouw (4) |
| Ander seizoen | 39 | 2 | Meestal het hele seizoen in plaats van een voor- of hoogseizoen: Pomona "geopend van 20 maart t/m 31 oktober" (was hoogseizoen 13 juni – 29 augustus), Colmont, De Peelweide, Wildenborcherhof, De Maiskolf "1 april" |
| Open hele jaar (was een seizoen) | 3 | | Brugginck "Onze camping is het hele jaar door geopend", De Hane "Camperplaatsen zijn het gehele jaar geopend", Roerdinkhof |

Nagekeken: alle 111 lege uitkomsten (de bronzin van parser 50 per plek) en alle 44 andere. Twee nieuwe waarden zijn niet
zeker: Camping Twente "juni – 1 september" (uit "open van begin juni tot 1 september" in een lijst met openingstijden) en
Campeerd "april – oktober" (uit "seizoensplek € 1300,- (april t/m oktober)").

## Gevolgen voor de live data

- **Geen plek kan van gepubliceerd naar concept vallen** (trigger `places_before_write`): parser 51 wist in de proef
  geen vertrekregel bij een gepubliceerde plek, en een seizoen of "open hele jaar" wist `apply_scrape` nooit stil (de
  herlees-rem van 3 december, `keep_core`): dat wordt een voorstel. De vertrekregel telt dubbel in de publicatieregel,
  dus een plek met vertrekregel blijft boven de drempel.
- **Voorstellen in de Triage Inbox:** bij 101 gepubliceerde plekken staat live een seizoen dat parser 51 niet meer leest.
  Als die plekken opnieuw gelezen worden, komt er per plek een voorstel "seizoen wissen". Die voorstellen zijn
  terecht (een laagseizoen als openingsperiode is fout op de site), maar het zijn er veel; ze komen pas bij de volgende
  lezing van die plek, niet bij het uitrollen.
- **Direct live bij de volgende lezing:** 39 gepubliceerde plekken krijgen een ander seizoen (wijzigen gaat zonder
  voorstel, behalve bij een slot in `sources.beheer`), 3 krijgen "open hele jaar", 9 een vertrektijd die live al zo
  staat.

## Nog open (tweede punt van taak 63)

- **De lezer mist de pagina met de zin** (Heumens Bos, De Vuurtoren, Betuwestrand): dat raakt de paginakeuze, niet
  `extract.ts`.
- **Landal** (Wolfsven, Kustpark Egmond, Rabbit Hill): de bewaarde teksten geven al 12:00 uit de algemene
  Landal-pagina; of elk park een camping heeft, moet iemand nakijken.
- **Lan-Mar:** de enige kampeertijd is "Aankomst en vertrek hoogseizoen: … vertrek voor 12:00 uur". Een tijd met
  "hoogseizoen" telt bewust niet als vaste tijd (buiten het hoogseizoen kan het anders zijn); het veld blijft leeg, met
  het voorstel "wissen" open.
- **Bij de 3 Linden:** in de bewaarde tekst staat "Uitchecken kan tot uiterlijk 11:00 uur" in de voorwaarden van de B&B
  (de kamer), niet bij de kampeerplaats. Niet als kampeertijd gelezen.
- Rousant en De Hulsdonken: de bewaarde teksten gaven met parser 50 al de juiste tijd.

## Tests

- `web/tests/extract.test.ts`: vijf nieuwe tests met de zinnen uit het verslag en uit de proef; alle vijf falen op
  parser 50 en slagen op 51.
- Gouden set: `blauwe-lantaarn-faq` en `rollecate-huisregels` (uitsneden uit `private.page_texts`, zonder
  contactgegevens). Gouden set 33/33, `npm test` 949/949.
