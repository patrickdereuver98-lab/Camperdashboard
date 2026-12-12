# Vijfde steekproef van 30 plekken (D.1), 12 december 2026

Doel uit [`LANCERING.md`](../LANCERING.md) D.1: klopt de vertrekregel die we tonen met de eigen website van de plek?
Lat: **vaste vertrekregel ≥ 90% juist** en **Zonder vertrektijd 100% juist**. Vorige rondes:
[16 november](../review-2026-11-16.md), [8 december](steekproef-2026-12-08.md), [9 december](steekproef-2026-12-09.md)
en [11 december](steekproef-2026-12-11.md). Backlog-taak 67.

## Opzet

- **Populatie** (12 december, 16:05 UTC): gepubliceerde plekken met een getoonde vertrekregel en een website: 1.669
  met een vaste tijd en 48 op Zonder vertrektijd (39 `vrij`, 9 `per24`).
- **Trekking**: zaad `steekproef-2026-12-12`, de 150 plekken uit de vorige vier rondes uitgesloten. **De laag Zonder
  vertrektijd had nog maar 4 plekken die nooit getrokken waren**; die zijn alle vier gelezen. Om op 30 te komen zijn er
  26 uit "vast" getrokken in plaats van 20 (zelfde volgorde, de lijst loopt alleen door). Herhaalbaar met
  `node web/scripts/steekproef.mjs trek --zaad steekproef-2026-12-12 --vast 26 --sluit-uit docs/data/review-2026-11-16/steekproef-vast.json,docs/data/review-2026-11-16/steekproef-vrij.json,docs/data/review-2026-11-16/steekproef-leeg.json,docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json,docs/data/steekproef-2026-12-11/steekproef.json`.
- **Lezen**: alleen de eigen site (en het domein van ons websiteveld, zoals de FAQ van siblu of Landal Camping),
  `robots.txt` gevolgd, minstens 5 seconden per host, hoogstens 8 pagina's per plek, met dezelfde botnaam als de
  pipeline. Geen captcha of blokkade omzeild. Een script haalde de zinnen met een tijd naast een woord als vertrek of
  inchecken eruit; de bouwer las daarna elke plek zelf na, en bij elke twijfel de hele pagina.
- **Oordeel**: zoals in rondes 2 tot en met 4. *Juist* = de kampeer- of camperpagina noemt dezelfde tijd (bij Zonder
  vertrektijd: de site zegt dat er geen vaste tijd is en noemt nergens toch een tijd); *fout* = een andere tijd voor
  de kampeer- of camperplaats; *twijfel* telt niet mee in de noemer en staat hieronder bij naam.
- **Bestanden**: [`steekproef.json`](steekproef-2026-12-12/steekproef.json) (trekking met onze waarden en bronzin),
  [`uitkomst.json`](steekproef-2026-12-12/uitkomst.json) (per plek oordeel, citaat en URL, één regel per plek),
  [`correcties-steekproef5.sql`](steekproef-2026-12-12/correcties-steekproef5.sql) (wat live is rechtgezet). De test
  `web/tests/steekproef.test.ts` controleert dat trekking en uitkomst bij elkaar passen, dat elk oordeel juist of fout
  een citaat met URL heeft en dat de tellingen hieronder kloppen.

**Wat deze ronde meet:** de live data. Van de 30 plekken zijn er 3 het laatst gelezen met parser 51, 9 met parser 50,
1 met parser 49, 16 met parser 47 en 1 met parser 45; bij 20 heeft beheer eerder een veld bewerkt.

## Uitkomst

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-12/steekproef.json docs/data/steekproef-2026-12-12/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 22 | 0 | 3 | 0 | 1 | 100% | 85% tot 100% |
| Zonder vertrektijd | 4 | 0 | 0 | 0 | 0 | 100% | 51% tot 100% |
| **Totaal** | 26 | 0 | 3 | 0 | 1 | 100% | 87% tot 100% |

**Rondes 2 tot en met 5 samen** (120 plekken, elke plek één keer):

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json,docs/data/steekproef-2026-12-11/steekproef.json,docs/data/steekproef-2026-12-12/steekproef.json docs/data/steekproef-2026-12-08/uitkomst.json docs/data/steekproef-2026-12-09/uitkomst.json docs/data/steekproef-2026-12-11/uitkomst.json docs/data/steekproef-2026-12-12/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 72 | 3 | 6 | 1 | 4 | 96% | 89% tot 99% |
| Zonder vertrektijd | 27 | 1 | 5 | 0 | 1 | 96% | 82% tot 99% |
| **Totaal** | 99 | 4 | 11 | 1 | 5 | 96% | 90% tot 98% |

**Vaste vertrektijd: 96% over vier rondes (72 van 75), de ondergrens is nu 89%** (was 85% na drie rondes). De lat
van 90% is gehaald; de ondergrens ligt er nog net onder. Eerlijk gezegd: telt een twijfel als fout, dan is het 72 van
81 = 89%. Eén ronde van 30 vaste plekken met hoogstens één fout brengt de ondergrens boven 90%.

**Zonder vertrektijd: elke plek is nu een keer gelezen.** Na deze ronde is er in die laag geen plek meer die nooit
getrokken is; het is geen steekproef meer maar een volledige telling. Uitkomst: 27 juist, 1 fout (Duynparc Soest,
ronde 4, rechtgezet), 5 twijfel en 1 niet leesbaar. De lat van 100% is daarmee niet gehaald, maar de ene fout is
hersteld.

### Twijfel

| Plek | Wij toonden | Wat de site zegt | Wat er gebeurd is |
|---|---|---|---|
| Vakantiecentrum 't Schuttenbelt, Enter | vertrek vóór 10:00 | Een vakantiepark met lodges, luxe tenten, vakantiehuizen en groepsaccommodaties. De 10:00 staat op de [algemene informatie](https://www.vakantiecentrum-schuttenbelt.nl/algemene-informatie) bij die verblijven: "Lodges en luxe tenten: ... Vertrek voor 10:00 uur." Op zes gelezen pagina's (ook reserveren en faciliteiten) geen kampeer- of camperplaats | Live leeggemaakt; de plek valt daardoor naar concept. Of hij in de gids hoort, is een vraag voor beheer |
| Zorgcamping De Ruif, Stoutenburg | vertrek vóór 11:00, aankomst 15:00 | [Startpagina](https://www.zorgcampingderuif.nl): "Wij bieden uitsluitend onze safaritenten aan / No pitches for tents or campers." De tijden staan in de huisregels van de safaritenten | Live leeggemaakt; de plek valt daardoor naar concept |
| Formule 1 Camping Zandvoort, Bloemendaal | vertrek vóór 12:00, aankomst 08:00 | Een camping die alleen tijdens de Grand Prix open is. De [infopagina](https://circuitcampingelta.nl/info/) noemt uitchecken per dag ("Zaterdag en zondag van 08:00 tot 17:00", "Maandag van 07:00 tot 13:00") en "open tot maandag 1 september 12:00", met data van 2024 en 2025 door elkaar; de algemene voorwaarden (standaardtekst) noemen vóór 12.00 uur | Niet gewijzigd: geen eenduidige tijd. Voorstel voor beheer: nakijken of een evenementencamping in de gids hoort |

### Niet leesbaar

- **Minicamping Boerderij Berghemmerhof, Gulpen**: de site toont alleen "Onze website is momenteel in onderhoud, wij
  zullen snel weer online zijn!". Onze bewaarde tekst van 20 november noemt "Vertrek voor 11.30 uur."; niet gewijzigd.

### Aankomst (bijvangst)

21 juist, 0 fout, 1 ontbreekt bij ons, 7 keer noemt geen van beide een tijd (of hoort de tijd bij een huurverblijf), 1
site niet leesbaar.

- **Achter 't Veer, Geldermalsen**: ontbrak bij ons; het [camperplaatsreglement](https://www.wsvachtertveer.com/kopie-van-camperplaats-reglement)
  zegt "In principe geldt: Aankomst na 12:00 uur en vertrek voor 12:00 uur." Live ingevuld (12:00).
- **De Cokse Heide** (Staatsbosbeheer): de site spreekt zichzelf tegen. De [algemene voorwaarden](https://www.logerenbijdeboswachter.nl/informatie/algemene-voorwaarden)
  zeggen "De aankomsttijd is tussen 13:00 uur en 20:00 uur" (onze waarde, slot van beheer), een ander artikel daarin
  en de FAQ noemen 12:00 tot 20:00. Niet gewijzigd.
- **Hoeve Batenburg**: onze 07:30 is de openingstijd van de slagboom, de enige tijd onder "Aankomst en vertrek" in de
  FAQ. Telt als juist, met die kanttekening.

### Overig gezien

- **Twee siblu-parken, twee tijden in de keten.** De algemene FAQ van siblu zegt "Voor kampeerplaatsen kun je tot
  11:00 uur uitchecken" (Nederlandse parken); de parkpagina van Meerwijck heeft een eigen blok "Kampeerplekken ...
  Uitchecken: tot 12:00 uur". Wij tonen bij De Oase 11:00 (FAQ, de parkpagina noemt alleen de chalets) en bij
  Meerwijck 12:00 (parkpagina). Beide juist; de parkpagina gaat voor.
- **Achter een toeslag.** De Groene Waard ("Vertrek na 12.00 uur € 8,00") en De Maashof ("Kampeerplaats per nacht tot
  12.00 uur", toeslag tussen 12.00 en 18.00 uur) noemen de vertrektijd alleen in de prijslijst. Juist.
- **Verhuisde pagina's.** Het websiteveld van De Wynmole (`hierishetmooi.nl/minicamping/`) geeft een 404; de tijd staat
  nu op `/minicamping-sneek/minicamping-tarieven`. Niet gewijzigd.
- **Kleine Camping De Duin** gaf eerst een 403 en later met dezelfde botnaam een 200.
- Runsvoort noemt op de tariefpagina alleen de appartementen (11.00); de FAQ noemt de camping apart (12.00, juist).

## Drie plekken uit backlog 79 (buiten de telling)

Backlog 79 wees Hunzedal, Roompot Kamperland en De Sikkenberg aan om in deze ronde mee te nemen. Ze tellen niet mee
(ze zijn niet getrokken), maar zijn op dezelfde manier gelezen.

| Plek | Wij toonden | Wat de site zegt | Nu |
|---|---|---|---|
| Vakantiepark Hunzedal, Borger | vertrek vóór 10:00, aankomst 14:00; notitie over "Parkhotel Bad Arcen" | De parkpagina van Roompot verwijst voor de camping naar Landal Camping; de [praktische info](https://www.landalcamping.nl/campings/vakantiepark-hunzedal/praktische-info) zegt per soort verblijf "Camping: Inchecken vanaf 13:00 uur", "Uitchecken tot 11:00 uur"; 16:00 en 10:00 staan bij "Safaritent / stacaravan" | vertrek vóór 11:00, aankomst 13:00, de twee kampeerzinnen |
| Roompot Kamperland | vertrek vóór 10:00, aankomst 14:00; zelfde notitie | [Praktische info Beach Resort Kamperland](https://www.landalcamping.nl/campings/beach-resort-kamperland/praktische-info): "Camping: Inchecken vanaf 13:00 uur", "Uitchecken tot 11:00 uur" | vertrek vóór 11:00, aankomst 13:00, de twee kampeerzinnen |
| Vakantiepark De Sikkenberg, Onstwedde | vertrek vóór 12:00, aankomst 14:00 (slot van beheer); notitie "vanaf 16.00 ... voor 10.00 uur" | [Algemene voorwaarden](https://www.sikkenberg.nl/algemene-voorwaarden/), kampeerplaatsen: "Inchecken is mogelijk vanaf 14.00 uur en uitchecken graag voor 12.00 uur." De 16.00 en 10.00 gelden voor de verhuuraccommodaties | tijden ongewijzigd, notitie vervangen door de kampeerzin |

Hunzedal en Kamperland zijn hetzelfde patroon als Landal Rabbit Hill (ronde 4): Roompot-parken met een camping die op
`landalcamping.nl` staat. Taak 74 liep de Landal- en EuroParcs-plekken na; de Roompot-plekken met camping zijn nog niet
allemaal nagelopen (zie backlog).

## Wat we leren

1. **Geen enkele fout in een tijd die we tonen voor een kampeer- of camperplaats**, voor het eerst in vijf rondes.
   Wat overblijft zijn plekken die geen kampeer- of camperplaats hebben (Schuttenbelt, De Ruif; in ronde 4 De
   Tovertuin): drie van de laatste 56 vaste plekken. Daar is de tijd niet verkeerd gelezen, maar de plek hoort er
   misschien niet in. Een controle op "alleen huurverblijven" bij het publiceren zou die vangen.
2. **De Roompot-keten heeft het Landal-patroon.** Bij twee Roompot-parken stond de tijd van de huurverblijven, omdat
   de campingtijden op `landalcamping.nl` staan.
3. **Vaste vertrektijd: 96% over 120 plekken, ondergrens 89%.** Nog één ronde van 30 vaste plekken; de laag Zonder
   vertrektijd is helemaal gelezen.

## Live gewijzigd (12 december, ±16:40 UTC)

Zes plekken, back-up eerst in `private.d1_steekproef_20261212` (6 rijen), velden in `sources.beheer` zodat een
volgende scrape ze niet stil terugzet (een afwijking wordt een voorstel in de inbox). Terugzetten: per id de rij uit
de back-up. Telling vóór en na: gepubliceerd 2.507 → 2.505 (Schuttenbelt en De Ruif naar concept), gepubliceerd met
vertrekregel 1.717 → 1.715. Geen vertrekcontrole leeggemaakt (bij alle zes stond er geen).

| Plek | Veld | Was | Nu |
|---|---|---|---|
| vakantiecentrum-t-schuttenbelt-enter | vertrekregel, vertrektijd, notitie | vast, 10:00, lodgezin | leeg (onbekend); status concept |
| zorgcamping-de-ruif-stoutenburg | vertrekregel, vertrektijd, aankomst, notitie | vast, 11:00, 15:00, zin van de safaritenten | leeg (onbekend); status concept |
| camperplaats-achter-t-veer-geldermalsen | aankomst | leeg | 12:00 |
| vakantiepark-hunzedal-borger | vertrektijd, aankomst, notitie | 10:00, 14:00, zin over een ander park | 11:00, 13:00, de twee kampeerzinnen |
| roompot-kamperland | vertrektijd, aankomst, notitie | 10:00, 14:00, zin over een ander park | 11:00, 13:00, de twee kampeerzinnen |
| vakantiepark-de-sikkenberg-onstwedde | notitie | zin van de verhuuraccommodaties | de kampeerzin |
