# Plekken zonder kampeerplaats en een camping die in 2027 dicht is (13 december 2026)

> Bouwer 04:00 UTC, backlog 67e, vervolg op [67d](alleen-huur-2026-12-13.md). Websites opnieuw gelezen op 13 december
> (±04:10 UTC). Onbekend blijft leeg; er is geen ander veld gewijzigd dan de status.

## Besluit

**Een plek waar een camper geen nacht kan staan, staat niet op de site.** Ook niet als ze genoeg andere kernfeiten
heeft (seizoen, stroom). Waarom: de bezoeker zoekt een plek om met de camper te overnachten; een pipowagen, een
groepsveld of een jaarplaats is dat niet, en een plek tonen die er niet is, is een verzonnen feit. Hetzelfde geldt voor
een camping die het hele jaar na de livegang dicht is.

**Hoe:** status `draft` met `status_locked = true`, zodat `places_before_write` de plek niet terug op gepubliceerd zet.
Veilig en omkeerbaar: back-up, en terugzetten staat in de kop van
[`correcties.sql`](geen-kampeerplaats-2026-12-13/correcties.sql). In de plekgeschiedenis staat de wijziging met bron
`beheer`.

**Niet in de publicatiestap.** De controle `alleen-huur.mjs` was in 67d 60% raak; een blokkade in `places_before_write`
of in de pipeline zou bij 40% vals alarm echte campings van de site halen. Wat wel automatisch kan: het script meldt nu
apart elke nagelopen plek met besluit "geen kampeerplaats" (of in een dicht jaar) die toch weer gepubliceerd staat.

## Uitkomst

| Plek | Wat de website zegt (13 december) | Status voor → na |
|---|---|---|
| `de-akker-ommeren` | "unieke overnachting in pipowagens", "Tarieven per nacht per pipowagen" | gepubliceerd → concept (slot) |
| `de-roerdomp-oost-west-en-middelbeers` | "De leukste groepsaccommodatie van Brabant!"; onder Kamperen alleen Groepskampeerveld, Tipi-dorp en Scoutingveld | gepubliceerd → concept (slot) |
| `vakantiepark-mooi-oavelt-havelte` | "Bij ons kunt u het hele jaar vakantie vieren in uw eigen stacaravan of chalet"; menu "Jaarplaats" | gepubliceerd → concept (slot) |
| `landgoed-wilgenheerd-ulrum` | "In 2027 is Wilgenheerd gesloten voor gasten. We nemen een sabbatical" (home en kampeerpagina) | gepubliceerd → concept (slot) |

Wilgenheerd houdt zijn tijden, seizoen en notitie: het blijft een camping met 13 plaatsen, en de gegevens kloppen
zodra hij weer open is. In `NAGELOPEN` staat `dicht: 2027`; vanaf 2028 meldt de controle hem niet meer, dus dan de
website opnieuw lezen (backlog 67e, vervolg in januari 2028).

## Live gewijzigd (13 december, ±04:20 UTC)

Back-up vooraf: `private.b67e_geen_kampeerplaats_20261213` (4 rijen; RLS aan, geen rechten voor `anon` en
`authenticated`; mag weg na 13 maart 2027).

Telling vóór en na (zonder samengevoegde plekken): gepubliceerd 2.498 → 2.494, concept 1.076 → 1.080. Vertrekregels en
vertrekcontrole niet geraakt (alleen Wilgenheerd had een vertrekregel; die blijft bewaard). Daarna meldt
`node web/scripts/alleen-huur.mjs`: 0 gemeld, en "Nagelopen en niet voor online, toch gepubliceerd: 0".

Wachtende voorstellen in de inbox voor deze plekken zijn niet aangeraakt (beslissen blijft bij de beheerder, P22).

## Open

- **Camping Vis** (uit 67d): of de camping zelf kampeerplaatsen heeft, staat nergens; blijft concept met lege tijd.
- **Wilgenheerd in januari 2028:** website lezen en bij heropening terugzetten met de regel uit `correcties.sql`.
