# Otterberg en de overgebleven plekken met twee tijden (13 december 2026)

> Bouwer 10:00 UTC, taak T4 (backlog 87), vervolg op [73](twee-tijden-2026-12-12.md) en
> [79](tijdnotitie-2026-12-12.md). De eigen websites zijn live gelezen op 13 december (±10:10 UTC), niet de bewaarde
> tekst: bij deze plekken stond het antwoord juist niet in `private.page_texts`. Vaste keuze: de tijd voor een kampeer-
> of camperplek, niet die van een huisje of accommodatie. Onbekend blijft leeg.

## Welke nog open waren

Bij 73 bleven 3 plekken "niet te beslissen", bij 79 waren het er 9. Samen zijn dat 10 verschillende plekken. Hunzedal,
Roompot Kamperland en De Sikkenberg zijn in [steekproef 5](steekproef-2026-12-12.md) al gedaan. Op 13 december waren de
andere **7** nog ongewijzigd (SQL op `places` en `place_history`): Otterberg, Camperplaats Heusden, Okkernoot, Hoeve
Heikant, Klepperstee, 't Zwammetje en EuroParcs Maasduinen.

## Uitkomst

| | Aantal |
|---|---|
| Plekken nagelopen | 7 |
| Vertrektijd rechtgezet met citaat | **2** (Camperplaats Heusden 13:00 → 12:00, Okkernoot 12:00 → 11:00) |
| Vertrektijd klopte, notitie vervangen door de zin voor de kampeerplek | **4** (Otterberg, Hoeve Heikant, Klepperstee, 't Zwammetje) |
| Geleegd: de site noemt alleen de tijd van de accommodaties | **1** (EuroParcs Maasduinen) |
| Website vervangen (oude pagina gaf 404) | 1 (Camperplaats Heusden) |
| Van gepubliceerd naar concept | **0** (droge proef in een teruggedraaide transactie, daarna live: 2.494 vóór en na) |
| Vertrekcontrole | blijft "bevestigd" bij Klepperstee en 't Zwammetje (teruggezet uit de back-up) |

Back-up vooraf: `private.t4_twee_tijden_20261213` (7 rijen; RLS aan, geen rechten voor `anon` en `authenticated`; mag
weg na 13 maart 2027). Terugzetten: zie de kop van [`correcties.sql`](twee-tijden-2026-12-13/correcties.sql). Elk
aangeraakt veld staat op slot in `sources.beheer` (R61), en de plekgeschiedenis noemt bron `beheer`.

## Per plek

| Plek | Was | Nu | Citaat en bron (13 december) |
|---|---|---|---|
| `camping-otterberg-wijster` | 12:00, notitie van de accommodaties | 12:00, kampeerzin | [otterberg.nl/kampeerplaatsen](https://otterberg.nl/kampeerplaatsen/): "Inchecken vanaf 14.00 uur Uitchecken vóór 12.00 uur"; "circa 50 kampeerplaatsen … geschikt voor zowel tenten, vouwwagens, caravans en campers" |
| `camperplaats-heusden-heusden` | 13:00, website 404 | **12:00**, nieuwe website | [camperplaatsheusden.nl/veelgestelde-vragen-faq](https://www.camperplaatsheusden.nl/veelgestelde-vragen-faq/): "Tot hoe laat mag ik blijven? Uitchecken is uiterlijk om 12:00 uur"; ook op de reserveerpagina "Uitchecken uiterlijk 12:00 uur" |
| `okkernoot-swolgen` | 12:00 | **11:00** | [forestcamp.nl/camping-tarieven-2027](https://www.forestcamp.nl/camping-tarieven-2027/): "Inchecktijd: tussen 14.00 – 19.00u Uitchecktijd: voor 11.00u"; "Net als bij vertrek na 12.00u" is een later vertrek op aanvraag |
| `hoeve-heikant-bladel` | 11:00, notitie van het vakantiehuis | 11:00, kampeerzin | [algemene voorwaarden](https://hoeveheikant.nl/algemene-voorwaarden/): "Bij vertrek dient de plaats om 11.00 uur schoon en leeg te worden opgeleverd"; de kampeerpagina zegt "voor 11:00u" |
| `klepperstee-ouddorp-2` | 11:00, geen notitie | 11:00, notitie | [klepperstee.nl/faq](https://www.klepperstee.nl/faq): kamperen "Uitchecken voor 11:00 uur", Drive-In Camperpark "Uitchecken voor 11:00 uur" |
| `t-zwammetje-gennep` | 12:00, notitie alleen over aankomst | 12:00, notitie met vertrek | [reserveren](https://www.campinghetzwammetje.nl/reserveren), huisreglement: "Vertek: Voor 12:00 uur camping, voor 10:30 accommodaties" (letterlijk, met de tikfout van de site) |
| `europarcs-maasduinen-belfeld` | 10:00 | **leeg** | [parkinformatie](https://www.europarcsmaasduinen.nl/parkinformatie): alleen "Check-out Accommodaties: uitchecken vóór 10.00 uur"; de kampeerpagina's (`/camping-belfeld`, `/kampeerplaatsen/kampeerplaats-comfort`, ook Duits en Engels) noemen geen tijd |

### Otterberg: niet naar concept

Het verslag van 12 december zei dat het menu van otterberg.nl alleen chalets, pipowagen en pods had. Dat klopt niet: het
menu heeft ook "Kamperen" met de pagina `/kampeerplaatsen/`, en die pagina noemt kampeerplaatsen voor campers met een
eigen vertrektijd. Het besluit van 67e (geen kampeerplaats: concept met slot) geldt hier dus niet. De plek blijft
gepubliceerd, de tijd 12:00 klopt, alleen de notitie was van de accommodaties ("Voor alle accommodaties geldt:
uitchecken moet voor 10.00 uur").

### Camperplaats Heusden: nieuwe website

De opgeslagen pagina `nauticalservicesheusden.nl/camperplaats-heusden/` gaf een 404. De startpagina van
nauticalservicesheusden.nl linkt naar camperplaatsheusden.nl, met hetzelfde telefoonnummer. Die site is van dezelfde
camperplaats (40 plaatsen bij de jachthaven van Heusden). De 13:00 kwam van een bulkwijziging op 21 november
(`place_history`, bron `systeem`); de oude notitie zei al 12:00.

### EuroParcs Maasduinen: geleegd

Hetzelfde als bij 74 ([verslag](landal-europarcs-2026-12-12.md)): de algemene EuroParcs-pagina noemt 11:00 voor
kampeerplaatsen, maar Marina Strandbad Doesburg (ook EuroParcs) noemt op de eigen site 10:00 voor de kampeerplaats. De
tijd voor een camper is hier dus niet te bepalen. De plek blijft gepubliceerd (stroom en prijs zijn er) en toont nu
"zonder vertrektijd". De aankomsttijd (16:00, "Inchecken kan vanaf 16.00 uur tot de sluitingstijd van de receptie") is
niet aangeraakt: de parkinformatie zegt niet dat die alleen voor accommodaties geldt.

## Wachtende voorstellen in de inbox (niet aangeraakt)

Beslissen blijft bij de beheerder (P22). Advies op grond van deze lezing:

| Plek | Voorstel | Advies |
|---|---|---|
| `camping-otterberg-wijster` | vertrektijd 12:00 → 10:00 (11 december) | afwijzen: 10:00 is de tijd van de accommodaties |
| `hoeve-heikant-bladel` | vertrekregel `vast` → leeg (12 december) | afwijzen: de voorwaarden noemen 11.00 uur |
| `okkernoot-swolgen` | vertrektijd 12:00 → 11:00 (11 december) | al doorgevoerd; het voorstel is achterhaald |

## Gevolg voor de dekking

Vertrekregels: 1 minder (Maasduinen). Gepubliceerd: 2.494, ongewijzigd.

## Open

- Hoeve Heikant noemt op de kampeerpagina een aankomsttijd van 15:00 ("vanaf 11:00u i.p.v. 15:00u"), Klepperstee 13:00
  (kamperen) en 12:00 (camperpark), Heusden 12:00. Die velden zijn leeg gebleven: buiten deze taak. Een volgende
  aankomstronde kan ze met deze citaten vullen.
- Twee Klepperstee-plekken (`klepperstee-ouddorp` en `klepperstee-ouddorp-2`, 300 meter uit elkaar, allebei
  "camping") zijn misschien de camping en het Drive-In Camperpark van hetzelfde park, of een dubbele. Dat is een zaak
  voor de dubbelencontrole; de vertrektijd is voor allebei 11:00.
