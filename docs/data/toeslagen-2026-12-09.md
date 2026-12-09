# Toeslagen na de herlezing nagekeken (9 december 2026)

> Bouwer 11:00, backlog taak 35. Vervolg op de [herlees-portie](herlees-portie-2026-12-09.md) (taak 19): daar
> verdween of veranderde bij 10 plekken een persoonstoeslag en waren bij 3 plekken alle toeslagen weg. Vaste regel:
> prijzen met alle toeslagen. Per plek de eigen site gelezen; elke waarde met een letterlijk citaat, anders leeg.

## Uitkomst

| | Aantal |
|---|---|
| Plekken nagelezen in de bron | **18** (12 uit de herlees-portie, 6 uit het veldlog, zie hieronder) |
| Toeslagen rechtgezet met citaat | **9** plekken |
| waarvan ook de nachtprijs rechtgezet | 4 (Bijsterveld, Slagershof, Hoeve Konstance, Hof van Moeder Aarde) |
| Leeg gelaten: de site noemt (nu) geen toeslag | 7 (Kiekendief, twee RCN-parken, Driewegsluis, It Lege Midden, De Bosgraaf, De Jutberg) |
| Al goed na de herlezing | 2 (Landgoed De Wildert: stroom € 0,58 per kWh; Hoeve Konstance: toeristenbelasting en douche) |
| Niet te lezen | 1 (De Graafschap: de server sluit de verbinding) |
| Van gepubliceerd naar concept | **0** (alle 9 gecorrigeerde plekken blijven gepubliceerd) |

Back-up vóór de wijziging: `private.toeslagen_20261209` (9 rijen: status, prijs, prijsnotitie, toeslagen,
toeristenbelasting inbegrepen, sources; RLS aan, geen rechten voor `anon` en `authenticated`). Terugzetten: zie de kop
van [`correcties.sql`](toeslagen-2026-12-09/correcties.sql). Elk aangeraakt veld staat nu in `sources.beheer` (zoals
bij B6): een volgende lezing zet er niets stil overheen, een afwijkende prijs wordt een voorstel (R61). De back-up mag
weg na 9 maart 2027.

## Per plek

| Plek | Was (na herlezing) | Nu | Citaat van de eigen site |
|---|---|---|---|
| `keijser-den-burg` | Toeristenbelasting 2,65, Kind 6, Hond 2 | Toeristenbelasting 2,65, **Extra persoon 6**, **Kind 4,50**, Hond 2 | "Indien meer dan twee personen … geldt een toeslag van € 6,- per persoon per nacht"; "Kind(eren) jonger dan 12 jaar: € 4,50 per kind per nacht" |
| `minicamping-bijsterveld-middelburg` | € 21; Toeristenbelasting 1,68, Bezoek 1, Hond 1 | **€ 24** (SVR-leden € 21 in de notitie); **Extra persoon 3,75**, rest gelijk | "€ 21,- per nacht voor SVR-leden"; "Geen SVR-lid + € 3,- per nacht"; "Meer dan 2 personen inclusief toeristenbelasting € 3,75 p.p.p.n." |
| `de-horizon-kloosterburen` | Toeristenbelasting 2, Hond 10 | Toeristenbelasting 2, **Hond 1** | "Hond € 1,00 per nacht"; "Toeristenbelasting € 2,00 per persoon per nacht" |
| `camping-de-wijde-blik-garderen` | € 7,80; Per persoon 8,30 | **Stroom 5,50** erbij | "aansluiting electra 10 ampère en CAI € 5,50"; de site rekent zelf € 29,90 voor 2 personen met elektra (7,80 + 2 × 8,30 + 5,50) |
| `boerderijcamping-de-kluijthoek-middelburg` | zonder extra persoon | **Extra persoon 10**; toeristenbelasting per persoon per nacht | "extra persoon / logees €10 per persoon per dag"; "toeristenbelasting/afvalheffing € 2,30 per persoon per dag" |
| `slagershof-scharendijke` | **€ 8**; Toeristenbelasting 2,10, Stroom 4, Bezoek 2, Hond 4,50, Douche 0,50, Extra auto 2 | **€ 31** (SVR € 29 in de notitie); Toeristenbelasting 2,10 (inbegrepen), **Extra persoon 9,50**, Hond 4,50, Douche 0,50, Extra auto 2 | "€31,00 euro voor 2 personen per nacht, incl. stroom, kampeermiddel, auto en toeristenbelasting"; "Extra persoon incl. toeristenbelasting €9,50"; "Douches à € 0,50 per douchebeurt" |
| `camperplaats-hoeve-konstance-hulst` | **€ 19** | **€ 20**; toeslagen gelijk | "€ 20 per camper per nacht. Inclusief stroom"; "Exclusief toeristenbelasting: € 1,25 per persoon per nacht" |
| `hof-van-moeder-aarde-neede` | geen prijs; Stroom 2,50 per persoon | **€ 10**; Per persoon 6, Kind 4, Hond 3, Stroom 5, Douche 1, Toeristenbelasting 1,50 | "Kampeerplaats voor tent/caravan/camper € 10,00"; "Personen 13 jaar en ouder € 6,00"; "Elektra (6 Ampere tot 4 kWu per nacht) € 5,00"; alleen voor kampeerleden (€ 15 per volwassene per jaar, in de notitie) |
| `camperplaats-hunebed-highway-emmen` | € 18,70; geen toeslagen (stil gewist op 19 november) | **Stroom 0,70 per kWh** | "€ 18,70 per overnachting inclusief toeristenbelasting"; "€ 0,70 per KWh stroom" |

Toelichting bij de keuzes:

- **Slagershof, € 8 → € 31.** De € 8 is de regel "Camper €8,00" uit de lijst "Overige per nacht", naast de prijs voor
  2 personen inclusief kampeermiddel. "Extra stroom €4,00" laat ik weg: stroom zit in de € 31, en als toeslag "Stroom"
  zou het totaal voor één nacht € 4 te hoog worden. "Bezoek 2" staat nergens op de site.
- **Bijsterveld, € 21 → € 24.** Zelfde regel als B6: de prijs die iedereen betaalt, de ledenprijs in de notitie.
- **Hof van Moeder Aarde** rekent per plaats plus per persoon; zonder nachtprijs toonde de site alleen "Stroom € 2,50
  per persoon" (een verkeerde lezing). Kamperen kan alleen als kampeerlid; dat staat in de prijsnotitie.
- **Toeristenbelasting als toeslag terwijl die inbegrepen is** (Bijsterveld, Slagershof): blijft staan omdat de site het
  bedrag noemt; `tourist_tax_included = true`, dus het totaal telt het niet mee (`nightTotal`).

### Leeg gelaten (onbekend blijft leeg)

| Plek | Oude toeslagen | Waarom leeg |
|---|---|---|
| `minicamping-de-kiekendief-vlissingen` | Toeristenbelasting 1,68, Per persoon 3,18, Douche 2, Extra auto 1,50 | De site (ook `camping-2027`, `faciliteiten`) noemt geen tarief meer; "6 Warme douches (zónder muntjes)" |
| `het-grote-bos-driebergen-rijsenburg`, `rcn-de-jagerstee-epe` | Stroom 0,35 per kWh | Het bedrag kwam van de pagina voor seizoensplaatsen ("voorschot … na het seizoen"), niet voor een camper |
| `landgoed-de-wildert-rucphen` | Per persoon 1,35 | Klopt nu: "De prijs per KWh. elektra is in 2027 € 0,58 per KWh"; de persoonstoeslag staat er niet meer |
| `driewegsluis-oldemarkt` | Per persoon 4,70, Douche 0,20 | Pagina geeft 404 |
| `it-lege-midden-goengahuizen` | Toeristenbelasting 1,50, Per persoon 20, Hond … | De site noemt geen tarieven (alleen een boekingsmodule) |
| `de-bosgraaf-lieren`, `vakantiedorp-de-jutberg-laag-soeren` | Extra auto 2,50 | De Ardoer-pagina's noemen geen toeslag voor een extra auto |
| `de-graafschap-doetinchem-2` | Toeristenbelasting 1,75, Stroom 0,40 per kWh, … | Site niet te lezen (verbinding gesloten); blijft leeg tot een volgende lezing |

## Het wissen van alle toeslagen bij een blijvende prijs

**Besluit: ja, dat wordt een voorstel.** In `private.field_log` staan sinds 19 november 55 keer dat alle toeslagen van
een plek verdwenen. Bij **7 plekken** bleef de prijs staan, onder andere De Wijde Blik op 9 december (parser 49) en
Hunebed Highway, Driewegsluis, De Graafschap, De Bosgraaf, It Lege Midden en De Jutberg (parser 45 en 47). De regel van
3 december hield de toeslagen alleen vast als de prijs zelf een voorstel om te wissen werd; noemde de site de prijs nog
wel, dan gingen de toeslagen stil weg.

Wat de controle hierboven ook laat zien: bij 3 van die 7 was het wissen terecht (It Lege Midden, De Bosgraaf en De
Jutberg noemen geen toeslag meer), bij 2 niet (De Wijde Blik miste de prijs per persoon, Hunebed Highway de
stroomprijs; de oude toeslagen van Hunebed klopten overigens ook niet) en bij 2 is het niet meer na te gaan
(Driewegsluis geeft 404, De Graafschap is niet te lezen). Dat is precies waar een voorstel voor is: beheer beslist,
niets verdwijnt stil.

Migratie `20261209110000_toeslagen_niet_stil_wissen` (alleen functies, achterwaarts compatibel):

- `apply_scrape`: vindt een nieuwe parser nog een prijs (of blijft de prijs staan, ook onder een slot) maar geen
  enkele toeslag meer, dan blijven de toeslagen staan en komt er één voorstel `price_extras` → leeg (bron `pipeline`)
  in de Triage Inbox. Noemt de site later weer toeslagen, dan vervalt dat voorstel. Zonder prijs gaan toeslagen weg
  zoals voorheen. Een gedeeltelijke wijziging (andere of minder toeslagen) gaat gewoon door en staat in het veldlog.
- `private.apply_queue_row`: `price_extras` mag via de inbox (goedkeuren wist de toeslagen en zet ze op slot). Bewust
  niet in `private.queue_fields()`, zodat inzendingen en de AI-lezer geen toeslagen kunnen voorstellen.
- Herbouwtest `14_toeslagen_niet_stil_wissen` (zeven gevallen, geslaagd op de herbouwde database).

## Wat nog open is

- **Keijser (Texel):** in de inbox staat het voorstel € 31 → € 50 van de pipeline. De site noemt beide: "april t/m
  september: €31,-" (2 personen met tent of caravan, auto en stroom) en "Losse camper voor één nacht € 50,00". Voor een
  camper die één nacht blijft lijkt € 50 juist; de beslissing ligt bij beheer (P22).
- **Partiële wijzigingen** blijven kwetsbaar: parser 49 las bij Keijser "Kind 6" en liet de extra persoon weg, en bij
  De Horizon "Hond 10". Die gaan niet via een voorstel. Een goudtest voor de lezer met deze twee pagina's ligt voor de
  hand (`web/tests/golden/gevallen.ts`).
