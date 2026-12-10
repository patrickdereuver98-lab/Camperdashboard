# Landingspagina's en de doorway-regel (10 december 2026)

Backlog 44, voorstel 1 uit het [onderzoek van 10 december](../onderzoek/2026-12-10-waar-naartoe.md). Vraag: hoeveel van
de indexeerbare landingspagina's zijn zo dun dat Google ze als doorway-pagina kan zien? Google noemt pagina's per stad
of regio die niets eigens bieden doorway-misbruik ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies),
geraadpleegd 10 december).

**Bron en herhalen:** de lijst gepubliceerde plekken van `https://camperdashboard.vercel.app/api/places` (2.506 plekken, 10
december 12:10 UTC). Het script telt met dezelfde regels als `sitemap.ts` (`web/src/lib/seo-doorway.ts`):

```
cd web && node --no-warnings --import ./tests/register.mjs scripts/seo-doorway.ts [--bron=<url of bestand>] [--dunste=25]
```

## Wat in de sitemap staat

Met `MIN_PLACES = 3` staan er 308 landingspagina's in de sitemap: 12 provincies, 12 provinciepagina's Uitslapers, 5
eilanden en 279 plaatsen. Provinciepagina's staan er altijd in (twaalf vaste pagina's met veel plekken).

Plaats- en eilandpagina's (284 stuks, de dunne kant):

| Plekken op de pagina | Pagina's |
|---|---|
| 3 | 114 |
| 4 | 64 |
| 5 tot en met 9 | 81 |
| 10 of meer | 25 |

Hoeveel van die plekken een bekende vertrektijd hebben, ons kernfeit: 7 pagina's hebben er geen enkele, 36 hooguit één,
248 minstens twee en 186 minstens drie. 18 pagina's hebben geen enkele plek met een bekende prijs en 69 hooguit één.

De tekst op zo'n pagina komt uit de cijfers (`areaIntro`) plus de lijst plekken; eigen tekst over de plaats staat er niet
op. Dat is precies wat de doorway-regel als risico noemt als de lijst zelf dun is.

## Wat een andere drempel doet

| Drempel | Provincie | Plaats | Eiland | Uitslapers | Totaal in sitemap |
|---|---|---|---|---|---|
| 3 (nu) | 12 | 279 | 5 | 12 | 308 |
| 4 | 12 | 167 | 3 | 12 | 194 |
| 5 | 12 | 103 | 3 | 12 | 130 |
| 6 | 12 | 67 | 3 | 12 | 94 |
| 8 | 12 | 36 | 2 | 12 | 62 |
| 10 | 12 | 23 | 2 | 12 | 49 |

Een andere weg is niet het aantal plekken maar het kernfeit: een plaatspagina alleen indexeerbaar als minstens 2 van de
plekken een bekende vertrektijd hebben. Dat laat 248 van de 284 plaats- en eilandpagina's staan (36 minder) en haalt
juist de pagina's weg waar het kernfeit ontbreekt. Een drempel van 4 plekken met minstens 2 bekende vertrektijden laat er 162 staan.

## De dunste pagina's

Zie de tabel onderaan: de dunste indexeerbare pagina's hebben 3 plekken, waarvan er 0 of 1 een bekende vertrektijd heeft.

## Besluit en uitvoering (10 december, 14:35 UTC)

Patrick zei ja op punt 2 hieronder. Gebouwd als `indexableArea()` in `web/src/lib/seo-pages.ts` (`MIN_KNOWN_DEPARTURE = 2`): plaats- en
eilandpagina's met minder dan 2 plekken met bekende vertrektijd staan op `noindex, follow` en niet in de sitemap, ook niet in
de interne lijsten. De 36 pagina's gaan eruit, 308 → 272 in de sitemap (`seo-doorway.ts` geeft hetzelfde aantal). Provincie- en
Uitslapers-pagina's veranderen niet. Zodra er een bekende vertrektijd bij komt, is de pagina vanzelf weer indexeerbaar.

## Voorstel (was niet doorgevoerd, punt 2 nu wel)

1. **`MIN_PLACES` blijft 3 tot er meetgegevens zijn.** Er is nog geen Search Console (het domein wijst niet naar Vercel, P1),
   dus we weten niet welke van deze pagina's Google indexeert of afwijst. Een hogere drempel zonder die gegevens is een gok.
2. **Als er wel iets moet gebeuren vóór de bevriezing van 19 december:** de regel "minstens 2 plekken met bekende vertrektijd"
   erbij (36 pagina's gaan naar `noindex`, links blijven werken). Dat is een kleine, terug te draaien wijziging in
   `indexable()` en `sitemap.ts`, met een test; `noindex` is omkeerbaar. Dit is een besluit over zichtbaarheid voor
   Patrick, dus ik doe het pas na een ja.
3. **Na de livegang:** na twee weken in Search Console kijken welke plaatspagina's "Gecrawld, momenteel niet geïndexeerd"
   krijgen en de drempel daarop afstemmen.

Niet gedaan, zoals afgesproken: `llms.txt` of AI-opmaak (Google vraagt er niet om).

## De dunste 12 pagina's (10 december)

| Pagina | Plekken | Met vertrektijd | Met prijs | Prijsbereik |
|---|---|---|---|---|
| /camperplaatsen/drenthe/zuidwolde | 3 | 0 | 1 | € 17,50 tot € 17,50 |
| /camperplaatsen/friesland/leeuwarden | 3 | 0 | 3 | € 10,50 tot € 19,00 |
| /camperplaatsen/friesland/westergeast | 3 | 0 | 2 | € 8,50 tot € 18,50 |
| /camperplaatsen/noord-holland/oosterend | 3 | 0 | 1 | € 27,50 tot € 27,50 |
| /camperplaatsen/overijssel/wierden | 3 | 0 | 3 | € 15,00 tot € 20,00 |
| /camperplaatsen/drenthe/havelte | 3 | 1 | 2 | € 20,00 tot € 25,50 |
| /camperplaatsen/drenthe/hijken | 3 | 1 | 2 | € 21,90 tot € 50,00 |
| /camperplaatsen/drenthe/hollandscheveld | 3 | 1 | 1 | € 10,00 tot € 10,00 |
| /camperplaatsen/drenthe/noord-sleen | 3 | 1 | 2 | € 14,60 tot € 17,00 |
| /camperplaatsen/drenthe/wapse | 3 | 1 | 2 | € 17,50 tot € 26,00 |
| /camperplaatsen/friesland/wommels | 3 | 1 | 2 | € 21,00 tot € 22,00 |
| /camperplaatsen/gelderland/de-glind | 3 | 1 | 2 | € 17,00 tot € 18,00 |
