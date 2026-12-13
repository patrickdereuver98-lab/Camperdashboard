# Zesde steekproef van 30 plekken (D.1), 12 december 2026

Doel uit [`LANCERING.md`](../LANCERING.md) D.1: klopt de vertrekregel die we tonen met de eigen website van de plek?
Lat: **vaste vertrekregel ≥ 90% juist**. Na vijf rondes stond vast op 72 van 75 = 96%, met een ondergrens van 89%
([verslag ronde 5](steekproef-2026-12-12.md)). Deze ronde trekt alleen uit "vast": de laag Zonder vertrektijd is in
ronde 5 helemaal gelezen. Backlog-taak 67b.

## Opzet

- **Populatie** (12 december, ±20:10 UTC): gepubliceerde plekken met een vaste vertrekregel en een website, zonder de
  180 plekken uit de eerste steekproef (16 november) en rondes 2 tot en met 5.
- **Trekking**: zaad `steekproef-2026-12-12-ronde6`, 30 uit "vast", 0 uit Zonder vertrektijd. Herhaalbaar met
  `node web/scripts/steekproef.mjs trek --zaad steekproef-2026-12-12-ronde6 --vast 30 --vrij 0 --sluit-uit docs/data/review-2026-11-16/steekproef-vast.json,docs/data/review-2026-11-16/steekproef-vrij.json,docs/data/review-2026-11-16/steekproef-leeg.json,docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json,docs/data/steekproef-2026-12-11/steekproef.json,docs/data/steekproef-2026-12-12/steekproef.json`.
- **Lezen**: zoals in ronde 5. Alleen de eigen site, `robots.txt` gevolgd, minstens 5 seconden per host, met dezelfde
  botnaam als de pipeline; geen blokkade omzeild. Een script haalde per plek tot 8 pagina's op en zette de zinnen met
  een tijd naast een woord als vertrek of inchecken eruit. Bij 9 plekken vond het script niets; die heeft de bouwer
  met de hand gelezen, ook de pdf's met huisregels (De Achtertuin, De Hazelaarshof, De Stelle).
- **Oordeel**: *juist* = de kampeer- of camperpagina noemt dezelfde tijd; *fout* = een andere tijd voor de kampeer- of
  camperplaats; *twijfel* telt niet mee in de noemer en staat hieronder bij naam.
- **Bestanden**: [`steekproef.json`](steekproef-2026-12-12-ronde6/steekproef.json) (trekking met onze waarden),
  [`uitkomst.json`](steekproef-2026-12-12-ronde6/uitkomst.json) (per plek oordeel, citaat en URL, één regel per plek),
  [`correcties-steekproef6.sql`](steekproef-2026-12-12-ronde6/correcties-steekproef6.sql) (wat live is rechtgezet). De
  test `web/tests/steekproef.test.ts` controleert dat trekking en uitkomst bij elkaar passen, dat elk gelezen oordeel
  een citaat met URL heeft, dat er geen plek uit een eerdere ronde in zit en dat de tellingen hieronder kloppen.

**Wat deze ronde meet:** de live data. Van de 30 plekken zijn er 7 het laatst gelezen met parser 51, 4 met parser 50,
1 met parser 49, 17 met parser 47 en 1 met parser 45; bij 21 heeft beheer eerder een veld bewerkt.

## Uitkomst

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-12-ronde6/steekproef.json docs/data/steekproef-2026-12-12-ronde6/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 27 | 0 | 2 | 0 | 1 | 100% | 88% tot 100% |

**Rondes 2 tot en met 6 samen** (150 plekken, elke plek één keer):

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json,docs/data/steekproef-2026-12-11/steekproef.json,docs/data/steekproef-2026-12-12/steekproef.json,docs/data/steekproef-2026-12-12-ronde6/steekproef.json docs/data/steekproef-2026-12-08/uitkomst.json docs/data/steekproef-2026-12-09/uitkomst.json docs/data/steekproef-2026-12-11/uitkomst.json docs/data/steekproef-2026-12-12/uitkomst.json docs/data/steekproef-2026-12-12-ronde6/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 99 | 3 | 8 | 1 | 5 | 97% | 92% tot 99% |
| Zonder vertrektijd | 27 | 1 | 5 | 0 | 1 | 96% | 82% tot 99% |
| **Totaal** | 126 | 4 | 13 | 1 | 6 | 97% | 92% tot 99% |

**Vaste vertrektijd: 97% over vijf rondes (99 van 102), de ondergrens is nu 92%.** De lat van 90% is gehaald en de
ondergrens van het interval ligt er voor het eerst boven. Eerlijk gezegd: telt elke twijfel als fout, dan is het 99 van
110 = 90% (interval 83 tot 94%). De twijfels zijn bijna allemaal plekken waar de vraag niet "welke tijd" is maar "hoort
deze plek erin" (alleen huurverblijven) of "welke van twee tijden"; ze staan per ronde bij naam in de verslagen.

### Twijfel

| Plek | Wij toonden | Wat de site zegt | Wat er gebeurd is |
|---|---|---|---|
| Residence de Eese, De Bult | vertrek vóór 10:00 | Vakantiepark met woningen, cottages, hotelkamers en groepsaccommodaties. Ons websiteveld (`/camping`) geeft een 404; op zeven gelezen pagina's (start, praktische informatie, FAQ, accommodaties, ontdek het park, plattegrond, algemene voorwaarden) geen kampeer- of camperplaats. De [praktische informatie](https://www.residencedeeese.nl/praktische-informatie): "Uitchecken kan tussen 09:00 en 10:00 uur"; de FAQ zegt dat de late check-out geldt "indien u een huisje heeft gehuurd" | Live leeggemaakt; de plek valt daardoor naar concept. Of hij in de gids hoort, is een vraag voor beheer |
| Scoutingkampeerterrein St. Walrick, Overasselt | vertrek vóór 12:00, aankomst 13:00 | De [kampregels](https://www.stwalrick.nl/nl/reserveren-new/kampregels) noemen twee tijden: "Op zondag heb je het terrein tot 15.00 uur tot je beschikking" (weekend in voor- en naseizoen) en in de zomervakantie "op de dag van vertrek heb je het terrein tot 12.00 uur tot je beschikking" | Vertrekregel ongewijzigd (12:00 is de vroegste); de notitie had alleen de zomerzin en heeft nu beide |

### Niet leesbaar

- **De Kienehoef, Sint-Oedenrode**: de site geeft onze bot op elke pagina een 403 (niet omzeild). Onze bewaarde tekst
  van 3 december noemt "Aankomst na 13.00 uur, vertrek voor 11.00 uur"; niet gewijzigd.

### Aankomst (bijvangst)

21 juist, 1 fout, 3 ontbreken bij ons, 4 keer noemt geen van beide een tijd (of hoort de tijd bij een huurverblijf), 1 site niet leesbaar.

- **Het Groene Hart, Oude Wetering** (fout): bij ons stond "aankomst vanaf 21:00", zodat de plekpagina "21:00 tot
  21:00" toonde. De [tarievenpagina](https://camperplaatshetgroenehart.nl/tarieven-informatie/) zegt "Inchecken dag van
  aankomst tot 21:00": een eindtijd, die al goed in `checkin_until` stond (slot van beheer). Begintijd live
  leeggemaakt; de site noemt er geen.
- **Ontbrak bij ons, live ingevuld**: De Stelle 14:00 (huisregels: "Aankomst vanaf 14.00, maar voor 17.00."), Camping
  Welkom 13:00 ([spelregels](https://www.campingwelkom.nl/?page_id=125): "U bent vanaf 13:00 uur van harte welkom, om in
  te checken.") en Camperplaats Wemeldinge 12:00 ([startpagina](https://camperplaatswemeldinge.nl/): "U bent welkom
  vanaf 12.00 uur").
- **Mini Camping Terhorst**: de prijzenpagina zegt aankomst "tussen 14.00 uur en 17.30 uur" (onze waarde), de algemene
  voorwaarden "Na 13.00 uur". Telt als juist, met die kanttekening.

### Overig gezien

- **Twee tijden op één site, de camperplaats gaat voor.** Minicamping De Hane noemt op de tarievenpagina van de camping
  11.30 en op de [camperplaatspagina](https://www.minicampingdehane.nl/camperplaatsen/) en in de voorwaarden 12.00; wij
  tonen 12:00. Juist.
- **Tijden alleen in een pdf.** Bij De Achtertuin (Wix), De Hazelaarshof en De Stelle staan de tijden alleen in de
  huisregels of het campingreglement als pdf. Onze lezer had ze wel (de bewaarde tekst bevat de pdf's); een losse
  `curl` van de pagina's ziet ze niet.
- **Achter een toeslag.** Kleinbaest noemt de vertrektijd alleen in de prijslijst: "vertrek na 12.00 uur (indien
  mogelijk) tot max 17.00 uur € 10,00". Juist, zoals De Groene Waard in ronde 5.
- **Notitie paste niet.** Bij Bek'n Schop noemde de notitie "Aankomst na 15:00 uur"; de campingpagina zegt "Van 13:00
  uur (dag van aankomst) tot de volgende dag 12:00" (onze tijden). Notitie vervangen door die zin.
- **Websiteveld met www.** Minicamping De Kwekerij geeft met `www.` geen antwoord binnen 25 seconden en zonder `www.`
  wel (ook `http://www.` verwijst door naar de https-versie met `www.`). Niet gewijzigd: het kan aan de verbinding van
  deze sessie liggen; nagaan in een volgende ronde of bij de herlezing.

## Wat we leren

1. **Geen fout in een vertrektijd voor een kampeer- of camperplaats, de tweede ronde op rij** (49 vaste plekken met een
   oordeel in rondes 5 en 6). Wat overblijft is dezelfde soort twijfel als in ronde 4 en 5: een plek zonder kampeer- of
   camperplaats (nu Residence de Eese; eerder De Tovertuin, Schuttenbelt en De Ruif). De controle bij publiceren op
   "alleen huurverblijven" uit backlog 67c zou ze vangen.
2. **De aankomsttijd is zwakker dan de vertrektijd.** In deze ronde 1 fout en 3 ontbrekend op 30 (in ronde 5 1
   ontbrekend). De fout is een eindtijd die als begintijd is gelezen ("inchecken tot 21:00").
3. **D.1 voor vast is gehaald met een ondergrens boven 90%** (92%). Een volgende ronde is geen lanceervoorwaarde meer;
   R86 (maandelijks herhalen) blijft.

## Live gewijzigd (12 december, ±20:45 UTC)

Zeven plekken, back-up eerst in `private.d1_steekproef6_20261212` (7 rijen), velden in `sources.beheer` zodat een
volgende scrape ze niet stil terugzet (een afwijking wordt een voorstel in de inbox). Terugzetten: per id de rij uit
de back-up. Telling vóór en na: gepubliceerd 2.505 → 2.504 (Residence de Eese naar concept), gepubliceerd met
vertrekregel 1.719 → 1.718, plekken met een vertrekcontrole 80 → 80 (bij geen van de zeven stond er een).

| Plek | Veld | Was | Nu |
|---|---|---|---|
| residence-de-eese-de-bult | vertrekregel, vertrektijd, notitie | vast, 10:00, uitcheckzin van de woningen | leeg (onbekend); status concept |
| het-groene-hart-oude-wetering | aankomst vanaf | 21:00 | leeg (de eindtijd 21:00 blijft) |
| de-stelle-bruinisse | aankomst vanaf | leeg | 14:00 |
| welkom-slenaken | aankomst vanaf | leeg | 13:00 |
| camperplaats-wemeldinge-wemeldinge | aankomst vanaf | leeg | 12:00 |
| bek-n-schop-enschede | notitie | "Aankomst na 15:00 uur, vertrek voor 12:00 uur" | de zin van de campingpagina |
| scoutingkampeerterrein-st-walrick-overasselt | notitie | alleen de zomerzin | weekend- en zomerzin |
