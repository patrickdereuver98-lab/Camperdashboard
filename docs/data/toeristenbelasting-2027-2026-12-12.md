# Toeristenbelasting per 1 januari 2027 (12 december 2026)

> Bouwer 08:00, backlog taak 64 (T2 van de [to-do van 12 december](../todo-vandaag.md)). Vervolg op het
> [onderzoek van 12 december](../onderzoek/2026-12-12-samenvatting-van-de-week.md) (3.2, voorstel 1), waar de bedragen
> voor 2027 alleen tweedehands waren (financieblog van 8 december). **Niets in de data gewijzigd**: een tarief van 2027
> hoort niet bij een verblijf in 2026. Het doorvoerscript staat klaar, met datumslot.

## Uitkomst

| | Aantal |
|---|---|
| Gepubliceerde plekken (12 december, 08:20 UTC) | 2.507 |
| met "toeristen" in `price_extras` | **970**, in 224 gemeenten |
| met toeristenbelasting inbegrepen in de prijs (`tourist_tax_included`) | 288 |
| in Zwolle, Nunspeet, Ooststellingwerf en Teylingen | **10** (4, 4, 2 en 0) |
| waarvan ons bedrag gelijk is aan het tarief 2026 van de verordening, en dus mee kan naar 2027 | **5** |
| Verordening 2027 gevonden in het Gemeenteblad of CVDR | **0 van 4** (op 12 december) |

`places` heeft geen kolom voor de gemeente (wel `town` en `province`). De gemeente komt per plek van de PDOK
Locatieserver (`reverse`, type `gemeente`, afstand 0: het punt ligt in de gemeente; tier 1). Zo valt Mennorode
(`town` Elspeet) onder Nunspeet en Camping Fraai (Haulerwijk) onder Ooststellingwerf. Script:
[`web/scripts/toeristenbelasting.mjs`](../../web/scripts/toeristenbelasting.mjs) `telling`; SQL in
[`telling.sql`](toeristenbelasting-2027-2026-12-12/telling.sql). De volledige lijst per gemeente maakt het script
opnieuw; hier de grootste: Veere 54, Schouwen-Duiveland 41, Steenwijkerland 23, Texel 22, Bronckhorst 20,
Súdwest-Fryslân 20, De Fryske Marren 18, Noardeast-Fryslân 17, Midden-Drenthe 16, Aa en Hunze 15. Alle 970 plekken lagen in een gemeente (0 zonder gemeente).

## De vier gemeenten

Gezocht met `toeristenbelasting.mjs register 2027 …` (Gemeenteblad via repository.overheid.nl, titel met
"toeristenbelasting" of "verblijfsbelasting", gepubliceerd vanaf 1 juni 2026) en in CVDR (lokaleregelgeving.overheid.nl).
Controle dat de zoekvraag werkt: voor Bronckhorst vindt hij wel de verordening 2027 (zie Open). Alles geraadpleegd op
12 december 2026.

| Gemeente | Tarief 2026 (kamperen), letterlijk | Bron 2026 | Tarief 2027 |
|---|---|---|---|
| Zwolle | "Het tarief bedraagt per persoon per overnachting: 1. op een camping of camperplaats € 1,30" (artikel 7) | [Gemeenteblad 2025, 555022](https://zoek.officielebekendmakingen.nl/gmb-2025-555022.html); CVDR751058 geldt tot 1 januari 2027 | **Niet gevonden.** Geen verordening 2027 bekendgemaakt. Het blog noemt € 1,40 (niet bij een verordening bevestigd) |
| Nunspeet | "Het tarief bedraagt per persoon, per overnachting € 1,50." (artikel 6 lid 1) | [Gemeenteblad 2025, 563422](https://zoek.officielebekendmakingen.nl/gmb-2025-563422.html); CVDR752610 geldend vanaf 1 januari 2026 | **Niet gevonden.** Het blog noemt € 2,00 (één bron) |
| Ooststellingwerf | "In afwijking van het eerste lid bedraagt het tarief € 1,20 per persoon per overnachting bij verblijf: a. in seizoensgebonden kampeermiddelen op kampeerterreinen" (artikel 6 lid 2; lid 1: € 1,65) | [Gemeenteblad 2024, 138296](https://zoek.officielebekendmakingen.nl/gmb-2024-138296.html); CVDR717730 geldend "t/m heden" | **Niet gevonden.** Het blog noemt € 1,20 "vanaf 1 januari 2027", gelijk aan wat nu al geldt |
| Teylingen | Geen verordening toeristen- of verblijfsbelasting gevonden (wel forensen-, precario- en roerende-zaakbelasting 2026, CVDR750971, 750968, 750957) | — | **Niet gevonden.** Het blog noemt een voorstel van € 1,25 voor campers vanaf 2027, "nog niet vastgesteld". Wij hebben 0 plekken met toeristenbelasting in Teylingen |

## Per plek

"Mee naar 2027" betekent: ons bedrag is gelijk aan het tarief 2026 uit de verordening, met eenheid leeg of per
persoon per nacht, en de belasting is niet inbegrepen in de prijs. Alleen die plekken past het doorvoerscript aan.

| Plek | Gemeente | Wij tonen | Verordening 2026 | 2027 | Mee naar 2027 |
|---|---|---|---|---|---|
| `terra-nautic-zwolle` | Zwolle | € 1,30 p.p.p.n. | € 1,30 | niet gevonden | ja |
| `molecaten-park-de-agnietenberg-zwolle` | Zwolle | € 1,40 p.p.p.n. | € 1,30 | niet gevonden | nee: wijkt af (niet nagekeken waarom; nakijken) |
| `t-hofje-van-hoog-zuthem-zwolle` | Zwolle | € 6,00, geen eenheid | € 1,30 | niet gevonden | nee: wijkt af (waarschijnlijk geen bedrag per persoon per nacht; nakijken) |
| `buitenplaats-de-luwte-zwolle` | Zwolle | € 2,75, geen eenheid, inbegrepen | € 1,30 | niet gevonden | nee: inbegrepen en wijkt af |
| `camping-de-plagge-vierhouten` | Nunspeet | € 1,50, geen eenheid | € 1,50 | niet gevonden | ja |
| `camping-de-witte-wieven-nunspeet` | Nunspeet | € 1,50 p.p.p.n. | € 1,50 | niet gevonden | ja |
| `samoza-nunspeet` | Nunspeet | € 1,50 p.p.p.n. | € 1,50 | niet gevonden | ja |
| `mennorode-uddel` | Nunspeet | € 2,50 p.p.p.n. | € 1,50 | niet gevonden | nee: wijkt af (nakijken) |
| `camping-fraai-haulerwijk` | Ooststellingwerf | € 1,20 p.p.p.n. | € 1,20 | niet gevonden | ja |
| `de-cuynder-donkerbroek` | Ooststellingwerf | € 1,50, geen eenheid | € 1,20 | niet gevonden | nee: wijkt af (nakijken) |

De vijf afwijkende bedragen komen van de eigen site van de plek; die heb ik niet veranderd en niet opnieuw gelezen
(buiten deze taak). Ze staan als vervolg in de [backlog](../backlog.md).

## Doorvoer op 1 januari

[`doorvoer-2027-01-01.sql`](toeristenbelasting-2027-2026-12-12/doorvoer-2027-01-01.sql), met `web/scripts/sql.sh -f`:

- **Datumslot**: weigert vóór 1 januari 2027 ("Niet vóór 1 januari 2027 draaien"), live getest op 12 december.
- **Geen tarief ingevuld.** Per gemeente komt er pas een regel in `tarief` met een vastgestelde, bekendgemaakte
  verordening 2027 (alleen URL's van officielebekendmakingen.nl of lokaleregelgeving.overheid.nl; de tabel weigert
  andere). Zonder regel verandert er niets.
- **Back-up** in `private.b64_toeristenbelasting_2027` vóór de wijziging (RLS aan, geen rechten voor `anon` en
  `authenticated`), terugzetten staat in de kop van het script.
- **Stopt zelf** als een plek na de wijziging niet meer gepubliceerd is, bij een bedrag dat geen getal is, en slaat een
  gemeente over waar het tarief 2027 gelijk is aan dat van 2026 (dan klopt ons bedrag al).
- **Slot en bron**: `price_extras` in `sources.beheer` en `sources.toeristenbelasting` (`url`, `geraadpleegd`, `jaar`);
  de geschiedenis krijgt bron `beheer`.
- **Droge proef** (12 december, in een transactie met `rollback`, proeftarieven 2026 + € 0,01 die nooit zijn
  vastgelegd): Zwolle 1, Nunspeet 3, Ooststellingwerf 1 plek gewijzigd, **0 van gepubliceerd naar concept**, back-up 5
  rijen, slot en bron gezet, één geschiedenisregel per plek met bron `beheer`. Daarna live nagekeken: Terra Nautic nog
  op € 1,30, geen back-uptabel. Na de review een tweede proef met Ooststellingwerf op een gelijk tarief (€ 1,20 → € 1,20): Zwolle 1,
  Nunspeet 3, Ooststellingwerf overgeslagen, 0 naar concept; live weer ongewijzigd.

## Open

- **Vraag aan Patrick (in de PR):** mag de orchestrator op of na 1 januari de bedragen uit de vastgestelde
  verordeningen 2027 doorvoeren met dit script? Zonder antwoord blijft het staan (het raakt geld dat een bezoeker
  betaalt; zie ook P28).
- **Opnieuw zoeken** na de raadsvergaderingen van december: `node web/scripts/toeristenbelasting.mjs register 2027
  Zwolle Nunspeet Ooststellingwerf Teylingen`. Gemeenten maken hun verordening meestal eind december bekend.
- **Bronckhorst** (20 plekken bij ons) heeft de verordening 2027 al bekendgemaakt
  ([Gemeenteblad 2026, 556975](https://zoek.officielebekendmakingen.nl/gmb-2026-556975.html), 30 november): "In
  afwijking van het eerste lid, bedraagt het tarief per persoon per overnachting in een mobiel kampeeronderkomen:
  € 1,10" (artikel 7 lid 2). Het tarief 2026 en onze 20 bedragen heb ik niet nagelopen. Zo zijn er meer gemeenten;
  de bredere ronde (224 gemeenten) is een vervolg na 1 januari, niet voor de bevriezing.
- **Vijf afwijkende bedragen** (Agnietenberg, Hofje van Hoog-Zuthem, De Luwte, Mennorode, De Cuynder) op de eigen site
  nakijken.
