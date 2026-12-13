# Plekken met twee tijden op de site nagelopen (12 december 2026)

> Bouwer 06:00, taak T5 (backlog 73). Open resten van 46b en 46c: acht plekken waarvan de eigen site meer dan één
> vertrektijd noemt (de negende, Boomgaard, is in #332 al geleegd), en Otterberg. Per plek de bewaarde paginatekst (`private.page_texts`) gelezen; elke wijziging heeft
> een citaat uit die tekst, onbekend blijft leeg. Vaste keuze: de tijd voor een kampeer- of camperplek, niet die van een
> huisje, accommodatie of een plek met privé sanitair.

## Uitkomst

| | Aantal |
|---|---|
| Plekken nagelopen | 8 plus Otterberg |
| Tijd gecorrigeerd | 1 (De Maasterp 11:00 → 12:00) |
| Tijd klopte, tijdnotitie bijgewerkt naar de zin van de kampeerplek | 3 (De Kuilart, De Oase, De Solse Berg) |
| Geleegd (geen tijd voor een gewone kampeerplek op de pagina) | 1 (Torentjeshoek) |
| Ongewijzigd, niet te beslissen | 3 (Camperplaats Heusden, Klepperstee, 't Zwammetje) |
| Otterberg | voorstel aan Patrick (zie onder) |
| Van gepubliceerd naar concept | 0 (droge proef in een teruggedraaide transactie, daarna live geteld) |

Back-up vóór de wijziging: `private.t5_twee_tijden_20261212` (5 rijen; RLS aan, geen rechten voor `anon` en
`authenticated`). Terugzetten: zie de kop van [`correcties.sql`](twee-tijden-2026-12-12/correcties.sql). Elk aangeraakt
veld staat op slot in `sources.beheer` (R61). De back-up mag weg na 12 maart 2027.

## Per plek

| Plek | Was | Nu | Citaat |
|---|---|---|---|
| `de-maasterp-maasbracht` | 11:00 | **12:00** | "Op de dag van vertrek dien je de camperplaats voor 12:00 uur en de Maasvilla voor 10:00 uur te hebben verlaten"; de 11:00 staat in een algemene alinea over "de kampeerplaats" |
| `de-kuilart-koudum` | 12:00 | 12:00, notitie | "Je dient vóór 12.00 uur van de plaats te vertrekken"; de oude notitie (10:00) gold voor de accommodaties |
| `de-oase-renesse` | 11:00 | 11:00, notitie | "Op onze Nederlandse parken … Voor kampeerplaatsen kun je tot 11:00 uur uitchecken"; 10:00 is de chalet |
| `de-solse-berg-garderen` | 11:00 | 11:00, notitie | "Kamperen: Aankomst is mogelijk vanaf 14.00 uur - vertrek uiterlijk 11.00 uur"; 10:00 is voor de Boskamer en de hutten |
| `torentjeshoek-dwingeloo` | 11:30 | leeg | 11:30 geldt voor comfortplekken, 11:00 voor privé sanitair en accommodaties; voor gewoon kamperen staat er alleen "Voor het kamperen gelden andere tijden" zonder tijd |
| `camperplaats-heusden-heusden` | 13:00 | ongewijzigd | Twee pagina's van dezelfde eigenaar: 12:00 ("Check-out ist spätestens um 12:00 Uhr", wohnmobilplatz) en 13:00 (Plattegrond Camperplaatsen, wohnmobilstellplatz); niet te zien welke bij deze plek hoort |
| `klepperstee-ouddorp-2`, `t-zwammetje-gennep` | 11:00, 12:00 | ongewijzigd | Geen vertrekzin in de bewaarde tekst; beide staan op "bevestigd" met een slot |

## Otterberg: besluit voor Patrick

`camping-otterberg-wijster` staat gepubliceerd met vertrektijd 12:00 zonder bron. De site noemt alleen "Voor alle
accommodaties geldt: uitchecken moet voor 10.00 uur", en het menu van otterberg.nl (12 december) bestaat uit chalets,
pipowagen en pods, zonder kampeerplaatsen. Het lijkt dus een verhuurpark. Opties:
1. Vertrektijd leeg laten (geen kampeerplaats op de site). De plek gaat dan naar concept (te weinig kernfeiten).
2. 10:00 zetten met het citaat hierboven; klopt voor de accommodaties, maar niet voor een camper.
3. Zo laten tot een volgende lezing. De 12:00 blijft dan zichtbaar zonder bron.

Aanbeveling: optie 1, want er is geen camperplek om een tijd voor te geven. Niets aangepast tot Patrick kiest.

**Achteraf (13 december, T4, [verslag](twee-tijden-2026-12-13.md)):** otterberg.nl heeft wel kampeerplaatsen voor
campers (menu "Kamperen", pagina `/kampeerplaatsen/`: "Inchecken vanaf 14.00 uur Uitchecken vóór 12.00 uur"). De 12:00
klopt; de plek blijft gepubliceerd en de notitie is nu de kampeerzin. De andere drie open plekken hierboven zijn ook
beslist.
