# Vertrektijden naast de bronzin nagelopen (12 december 2026)

> Bouwer 02:00, backlog taak 46b (B6 rest, deel 2; LANCERING 1.2). Vervolg op A.5 van 18 november, dat er 14 leegde. Bron:
> `times_note` (de zin of zinnen waar de vertrektijd uit komt) tegen `checkout_until` van alle 1.677 gepubliceerde plekken
> met vertrektype "vast", en voor elke verdachte plek de bewaarde paginatekst in `private.page_texts`. Elke wijziging heeft
> een citaat uit die tekst; onbekend blijft leeg.

## Regel

Een plek is verdacht als de tijd in `checkout_until` niet als vertrektijd in de bronzin staat, maar alleen bij een
aankomst- of huurwoord, of als de zin een andere vertrektijd noemt dan het veld. Per plek is daarna in de paginatekst
gezocht of de opgeslagen tijd ergens als vertrektijd voor een kampeerplek staat (dan blijft hij, ook als de notitie een
andere eenheid noemt, zoals een huisje met 10:00 naast een camping met 12:00).

## Uitkomst

| | Aantal |
|---|---|
| Gepubliceerde plekken met vertrektype "vast" | 1.677 |
| Met een bronzin (zonder "Volgens OpenStreetMap" of leeg) | 1.568 |
| Zonder bronzin (98 leeg, 11 alleen OpenStreetMap): niet te beoordelen, ongewijzigd | 109 |
| Bronzin noemt een andere vertrektijd dan het veld | 57 |
| waarvan de opgeslagen tijd wel als vertrektijd op de pagina staat (huisje of accommodatie in de bronzin, camping in het veld) | 43 |
| waarvan de opgeslagen tijd nergens als vertrektijd staat | 14 (7 bij nalezen goed: De Rijnstrangen, De Schans, Scoutcentrum Harderhaven, Tussen Wad en Strand, De Oase, De Hoogenkamp, Dwingelderhof; 3 gecorrigeerd, 3 geleegd, 1 open) |
| **Gecorrigeerd met citaat** | **3** |
| **Geleegd (geen tijd voor de kampeerplek op de pagina)** | **3** |
| Van gepubliceerd naar concept | 0 (droge proef in een teruggedraaide transactie, daarna live geteld: 2.508 gepubliceerd) |

Back-up vóór de wijziging: `private.b46b_vertrektijd_20261212` (6 rijen; RLS aan, geen rechten voor `anon` en
`authenticated`). Terugzetten: zie de kop van [`correcties.sql`](vertrektijd-bronzin-2026-12-12/correcties.sql). Elk
aangeraakt veld staat op slot in `sources.beheer` (R61). De back-up mag weg na 12 maart 2027.

## Per plek

| Plek | Was | Nu | Citaat |
|---|---|---|---|
| `bosveen-klazienaveen` | 11:00 | **12:00** | "Aankomst na 13:00 uur en vertrek voor 12:00 uur" (de 11.00 staat in een tabel met weekend- en midweekpakketten) |
| `minicamping-het-vogelbos-erica` | 08:00 | **11:00** | "Inchecken vanaf 15:00 uur, uitchecken tot 11:00 uur" (de 08:00 was het begin van "Check-out 08:00 - 11:00") |
| `strandcamping-groede-groede` | 10:00 | **12:00** | "Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven" (10:30 is de sleutel van de huuraccommodaties) |
| `buitengoed-de-boomgaard-bunnik` | 12:00 | leeg | Alleen accommodaties: "Op de vertrekdag vragen we je vóór 10:30 uur uit te checken"; voor een kampeerplek staat niets |
| `landgoedcamping-westerwolde-hoog-soeren` | 08:00 | leeg | "Uitchecktijd 11:00 uur" geldt voor de Woodlodge; de 08.00 is het einde van de stilte (22.00 tot 08.00) |
| `landgoed-wilgenheerd-ulrum` | 11:30 | leeg | Verhuur ("het gehuurde", 10.30 uur); 11.30 staat niet in de bewaarde tekst, kampeerplekken komen er niet in voor |

## Open

- **`camping-otterberg-wijster`** (gepubliceerd, 12:00): de bewaarde tekst noemt alleen "Voor alle accommodaties geldt:
  uitchecken moet voor 10.00 uur" en een veelgestelde vraag over 10.00 uur; de 12:00 staat nergens. Leegmaken zet de
  plek naar concept (te weinig kernfeiten), dus ongewijzigd gelaten. Eigenaar of een volgende lezing moet het
  beantwoorden.
- 109 plekken zonder bronzin: de tijd is niet naast een zin te zetten; die volgen via de steekproeven.
- De controle zoekt alleen naar tijden in de bronzin en op de bewaarde pagina. Een tijd die op een andere pagina van de
  site staat (nog niet gelezen) valt erbuiten.
