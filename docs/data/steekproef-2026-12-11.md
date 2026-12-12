# Vierde steekproef van 30 plekken (D.1), 11 december 2026

Doel uit [`LANCERING.md`](../LANCERING.md) D.1: klopt de vertrekregel die we tonen met de eigen website van de plek?
Lat: **vaste vertrekregel ≥ 90% juist** en **Zonder vertrektijd 100% juist**. Vorige rondes:
[16 november](../review-2026-11-16.md), [8 december](steekproef-2026-12-08.md) en [9 december](steekproef-2026-12-09.md).
Backlog-taak 41.

## Opzet

- **Populatie** (11 december, 22:04 UTC): gepubliceerde plekken met een getoonde vertrekregel (`departure` gevuld,
  `departure_check` niet `afgewezen`) en een website: 1.674 met een vaste tijd en 48 op Zonder vertrektijd (39 `vrij`,
  9 `per24`). 4 plekken met een vertrekregel hebben geen website en vallen erbuiten.
- **Trekking**: 20 uit "vast" en 10 uit "vrij/per 24 uur", volgorde `md5(id || 'steekproef-2026-12-11')`. De 120
  plekken uit de vorige drie rondes zijn uitgesloten. Herhaalbaar met
  `node web/scripts/steekproef.mjs trek --zaad steekproef-2026-12-11 --sluit-uit docs/data/review-2026-11-16/steekproef-vast.json,docs/data/review-2026-11-16/steekproef-vrij.json,docs/data/review-2026-11-16/steekproef-leeg.json,docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json`.
- **Lezen**: alleen de eigen site (en een site van hetzelfde bedrijf waar de eigen site naar verwijst), `robots.txt`
  gevolgd, minstens 5 seconden per host, hoogstens 8 pagina's per plek, geen captcha of blokkade omzeild. Twee helpers
  lazen elk 15 plekken. Elke fout, elke twijfel en twee plekken waar een helper niets vond of een 429 kreeg
  (EuroParcs De Zanding, Camperpark Hellendoorn) heeft de bouwer daarna zelf op de site nagekeken.
- **Oordeel**: zoals in rondes 2 en 3. *Juist* = de kampeer- of camperpagina noemt dezelfde tijd (bij Zonder
  vertrektijd: de site zegt dat er geen vaste vertrektijd is, of rekent per 24 uur, en noemt nergens toch een tijd);
  *fout* = een andere tijd voor de kampeer- of camperplaats; *twijfel* telt niet mee in de noemer en staat hieronder
  bij naam.
- **Bestanden**: [`steekproef.json`](steekproef-2026-12-11/steekproef.json) (trekking met onze waarden en bronzin),
  [`uitkomst.json`](steekproef-2026-12-11/uitkomst.json) (per plek oordeel, citaat en URL, één regel per plek),
  [`correcties-steekproef4.sql`](steekproef-2026-12-11/correcties-steekproef4.sql) (wat live is rechtgezet). De test
  `web/tests/steekproef.test.ts` controleert dat trekking en uitkomst bij elkaar passen, dat elk oordeel juist of fout
  een citaat met URL heeft en dat de telling hieronder klopt.

**Wat deze ronde meet:** de live data. Van de 30 plekken zijn er 8 het laatst gelezen met parser 50, 2 met parser
49, 14 met parser 47, 5 met parser 45 en 1 met parser 38; bij 19 heeft beheer eerder een veld bewerkt. Parser 51
(taak 63) heeft nog geen van deze plekken gelezen.

## Uitkomst

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-11/steekproef.json docs/data/steekproef-2026-12-11/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 16 | 1 | 2 | 0 | 1 | 94% | 73% tot 99% |
| Zonder vertrektijd | 8 | 1 | 0 | 0 | 1 | 89% | 56% tot 98% |
| **Totaal** | 24 | 2 | 2 | 0 | 2 | 92% | 76% tot 98% |

**Rondes 2, 3 en 4 samen** (90 plekken, alle drie na de handmatige ronde van november; elke plek één keer):

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json,docs/data/steekproef-2026-12-11/steekproef.json docs/data/steekproef-2026-12-08/uitkomst.json docs/data/steekproef-2026-12-09/uitkomst.json docs/data/steekproef-2026-12-11/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 50 | 3 | 3 | 1 | 3 | 94% | 85% tot 98% |
| Zonder vertrektijd | 23 | 1 | 5 | 0 | 1 | 96% | 80% tot 99% |
| **Totaal** | 73 | 4 | 8 | 1 | 4 | 95% | 87% tot 98% |

**Vaste vertrektijd: 94% over drie rondes (50 van 53), de ondergrens is nu 85%** (was 82% na twee rondes). De lat
van 90% is gehaald, maar nog niet met zekerheid aangetoond. Blijft het aandeel rond 94%, dan zijn er ongeveer 100
beoordeelde plekken in deze laag nodig voor een ondergrens boven 90%: nog twee rondes van 30.

**Zonder vertrektijd: voor het eerst een fout** (Duynparc Soest, hieronder). Daarmee is de lat van 100% niet gehaald:
23 van 24 over drie rondes.

### Fout

| Plek | Wij toonden | Wat de site zegt | Nu |
|---|---|---|---|
| Landal Rabbit Hill, Uddel | vertrek vóór 10:30 | [Praktische info](https://www.landalcamping.nl/campings/rabbit-hill/praktische-info) van Landal Camping, per soort verblijf: "Camping: Uitchecken tot 12:00 uur", "Safaritent / stacaravan: Uitchecken tot 10:30 uur" (inchecken 13:00 en 16:00). Onze bronzin (parser 50) nam de tijden van de huurverblijven | vertrek vóór 12:00, aankomst 13:00 |
| Duynparc Soest | Geen vaste vertrektijd | Op de [campingpagina](https://www.duynparcsoest.nl/nl/camping) (camperplaatsen, comfortplaatsen, tentenveld): "Inchecken kan vanaf 13:00 uur. Uitchecken tot 11:00 uur." Onze bronzin komt uit de FAQ: "Bij ons kunt u met uw tent, caravan of camper komen en gaan wanneer u wilt" | vertrek vóór 11:00, aankomst 13:00 |

### Twijfel

| Plek | Wij toonden | Wat de site zegt | Wat er gebeurd is |
|---|---|---|---|
| Glamping Woudhaven, Uitgeest | vertrek vóór 09:00 (in beheer gezet, geen bronzin) | De enige 9.00 is "Liggeld is verschuldigd tussen 18.00 uur en 9.00 uur" bij de passantenhaven (boten). Voor de 5 camperplaatsen noemt de [prijslijst](https://www.woudhaven.nl/prijslijst) alleen € 10 per nacht | Live leeggemaakt: onbekend blijft leeg. Blijft gepubliceerd (prijs en stroom) |
| De Tovertuin, Woensdrecht | vertrek vóór 10:00 | Een familieresort met huuraccommodaties; de bronzin gaat over de digitale sleutel van een accommodatie. Op [detovertuin.nl](https://www.detovertuin.nl/) en de [FAQ van het resort](https://www.familieresortdetovertuin.nl/gastenservice/veelgestelde-vragen) geen kampeer- of camperplaats gevonden | Live leeggemaakt; de plek valt daardoor van gepubliceerd naar concept. Of hij in de gids hoort, is een vraag voor beheer |

### Niet leesbaar

- **Camping de Kapschuur, Stadskanaal** (`campingdekapschuur.nl`): elke pagina geeft een 404 (een standaard
  serverfoutpagina). Of de camping nog bestaat, is onbekend; niet gewijzigd.
- **Camperplaats De Voortse Akker, Harderwijk**: de verbinding wordt telkens verbroken, ook over `http`. Niet gewijzigd.

### Aankomst (bijvangst)

17 juist, 1 fout, 5 ontbreekt bij ons, 5 keer noemt geen van beide een tijd en 2 sites waren niet leesbaar.

| Plek | Wij toonden | De site zegt | Nu |
|---|---|---|---|
| Recreatiepark Darperes, Havelte | aankomst vanaf 09:00 | [Camperpagina](https://recreatiepark-darperes.nl/nl/camper): "aankomst 14.00 uur*", "vertrek 11.00 uur*"; de 9.00 is "Op de dag van aankomst kunt u bellen vanaf 9.00 uur" | 14:00 |
| Landal Rabbit Hill | (leeg) | Camping: inchecken vanaf 13:00 | 13:00 |
| Duynparc Soest | (leeg) | "Inchecken kan vanaf 13:00 uur." | 13:00 |
| Straat-Hof, Leimuiden | (leeg) | [FAQ](https://straat-hof.nl/contact/): "Voor kamperen na 14.00 uur." | 14:00 |
| Mini-camping Victoria, Middelburg | (leeg, terwijl onze bronzin de tijd al noemde) | "Inchecken kan vanaf 14:00 uur en uitchecken dient uiterlijk om 11:00 uur te gebeuren." | 14:00 |

Ontbreekt bij ons, niet ingevuld: De Peperkamp ("Alle prijzen gelden per overnachting vanaf 12.00 uur", een
tariefomschrijving en geen incheckregel; zoals De Balloohoeve in ronde 3).

### Overig gezien

- Nuances bij juist: EuroParcs De Zanding noemt de kampeertijd alleen in de algemene FAQ op `europarcs.nl` (het domein
  van ons websiteveld), de parksite noemt alleen de sleutel van een accommodatie (10.00); Darperes en Hellendoorn laten
  later vertrekken toe (Darperes € 5 tot 17.00 uur); Orvelterblok rekent per 24 uur met aankomst tussen 9.00 en 22.00
  uur; De Waterhoeve noemt alleen "Tarief per 24 uur" en geen zin "geen vaste tijd"; Renskers heeft geen vaste tijden
  "als Uw plaats niet dezelfde dag nog gereserveerd is".
- Geen plek meldt dat ze gesloten of opgeheven is. Mini-camping Victoria is "gesloten tot 20 maart 2027" (seizoen).
- `straat-hof.nl/camping/` (ons websiteveld) geeft een 404; de kampeerpagina is nu `/kamperen/`. Niet gewijzigd.

## Wat we leren

1. **Het verhuurpatroon is er nog, ook met parser 50.** Landal Rabbit Hill (parser 50) en De Tovertuin (parser 47)
   toonden de tijd van huurverblijven. Bij Landal staat de kampeertijd in een eigen blok op `landalcamping.nl`; de
   lezer las `landal.nl`, waar alleen staat dat "voor onze camping andere aankomst- en vertrektijden" gelden. Dat
   punt staat al open in taak 63 ("Landal noemt de kampeertijd alleen op een algemene pagina"). De andere Landal-
   en EuroParcs-plekken zijn niet nagelopen; dat is een kleine, gerichte vervolgtaak.
2. **"Komen en gaan wanneer u wilt" is geen bewijs voor Zonder vertrektijd** als een andere pagina van dezelfde site
   een uitchecktijd noemt. De eerste fout in deze laag in drie rondes komt daar vandaan. Hoort bij de regel voor wat
   als bewijs telt (R16/P8).
3. **Vaste vertrektijd: 94% over 90 plekken, ondergrens 85%.** Doorgaan met rondes van 30 en ze optellen; de
   herlees-porties met parser 51 kunnen tussendoor.

## Live gewijzigd (11 december, ±22:40 UTC)

Zeven plekken, back-up eerst in `private.d1_steekproef_20261211` (7 rijen), velden in `sources.beheer` zodat een
volgende scrape ze niet stil terugzet (een afwijking wordt een voorstel in de inbox). Terugzetten: per id de rij uit
de back-up. Telling vóór en na: gepubliceerd 2.509 → 2.508 (De Tovertuin naar concept), gepubliceerd met vertrekregel
1.730 → 1.728 (Woudhaven en De Tovertuin leeg; Duynparc telde al mee).

| Plek | Veld | Was | Nu |
|---|---|---|---|
| landal-rabbit-hill-uddel | vertrektijd, aankomst, bronzin | 10:30, leeg, zin van de huurverblijven | 12:00, 13:00, de twee kampeerzinnen |
| duynparc-soest-soest | vertrekregel, vertrektijd, aankomst, bronzin | vrij, leeg, leeg, FAQ-zin | vast, 11:00, 13:00, de campingzin |
| camperplaats-darperes-havelte | aankomst, bronzin | 09:00, zin met het belmoment | 14:00, de zinnen van de camperpagina |
| glamping-woudhaven-uitgeest | vertrekregel, vertrektijd | vast, 09:00 | leeg (onbekend) |
| de-tovertuin-woensdrecht | vertrekregel, vertrektijd, bronzin | vast, 10:00, sleutelzin | leeg (onbekend); status concept |
| straat-hof-boerderijcamping-leimuiden | aankomst | leeg | 14:00 |
| victoria-middelburg | aankomst | leeg | 14:00 |
