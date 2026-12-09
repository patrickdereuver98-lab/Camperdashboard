# Lab-meting van 9 december 2026: Mijn reis wachtte op de hele plekkenlijst

Taak 7 uit de [backlog](backlog.md) (LANCERING C.1, R65): Mijn reis sneller. Script `web/scripts/lab-meting.mjs`, zelfde
opzet als de [meting van zoeken](lab-meting-2026-12-09.md) (Chromium, 390 × 844 px, CPU 4× trager, 1,6 Mbit/s en
150 ms, 4 s na `load`). Nieuw in het script: `--reis` zet vooraf een reis van vijf plekken in de opslag (de eerste vijf
uit de sitemap), `--paginas=/mijn-reis` meet alleen die pagina.

## Wat er mis was

Mijn reis haalde bij elk bezoek de hele plekkenlijst op (`/api/places`, 308 kB over de lijn), ook met een lege reis.
De lijst van stops verscheen pas als die hele lijst binnen was en verwerkt: met vijf stops op 4G na ±4,9 s, terwijl
de code al na ±2,1 s klaar was. De lijst is alleen nodig voor **Langs de route** en voor de voorstellen om te
overnachten bij een te lange dag; voor de stops zelf zijn alleen hun eigen gegevens nodig.

## Wat de wijziging doet

1. **Alleen je eigen plekken.** Mijn reis vraagt `/api/places?slugs=…` met de plekken van al je reizen en van een
   gedeelde reis (`?r=`), zoals Bewaard al deed. Vijf plekken zijn een paar kB. De sleutels zijn gesorteerd, zodat
   dezelfde reis hetzelfde adres en dus dezelfde cache (service worker en CDN) krijgt (`lib/places-by-slug.ts`).
2. **Al vanuit de HTML.** Een klein script in de HTML (`TRIP_PLACES_SCRIPT`) leest je reizen uit de opslag en start
   die aanvraag terwijl de code nog laadt. De app neemt het lopende verzoek over als de sleutel precies gelijk is,
   anders vraagt hij zelf (dus nooit een verkeerde lijst). Bij een klik naar Mijn reis vanaf een andere pagina draait
   het script niet; dan vraagt de app het zelf, zoals voorheen.
3. **De hele lijst pas als hij nodig is:** bij **Langs de route** (met "Plekken langs de route laden…" zolang hij
   onderweg is, en zonder verbinding een eerlijke melding), bij een te lange dag (overnachtingsvoorstellen) en bij
   meer dan 200 plekken in je reizen (meer geeft de API niet in één keer). Eenmaal geladen blijft hij.
4. **Onderweg zonder bereik** werkt als voorheen: lukt de aanvraag niet, dan de kopie op dit toestel met de datum van
   die gegevens.

## Lokaal (offline build, zelfde machine, mediaan van 5 runs, vóór → na)

| Stand | LCP vóór | LCP na | TBT vóór | TBT na | CLS | axe |
|---|---|---|---|---|---|---|
| Reis met 5 stops (`--reis`) | **4.896** | **2.664** | 376 | 216 | 0,003 → 0,003 | 0 |
| Lege reis, terugkerend | 2.652 | 2.584 | 249 | 164 | 0,000 | 0 |
| Lege reis, eerste bezoek | 2.688 | 2.680 | 251 | 204 | 0,000 | 0 |

LCP-element is in alle standen tekst (de uitleg boven de stops of bij een lege reis). Netwerk: met een lege reis gaat
er geen aanvraag meer naar `/api/places` (was 308 kB); met vijf stops één aanvraag van een paar kB, de hele lijst pas
na de route als een dag te lang is (`e2e/mijn-reis-laden.spec.ts` legt beide vast).

## Wat dit wel en niet zegt

- **Met stops is de pagina ±2,2 s eerder bruikbaar** in het lab. Dat is het gewone gebruik van Mijn reis.
- **De lat van 2,5 s is nog niet gehaald** (2,6 tot 2,7 s). Wat overblijft is de code zelf: de lijst kan pas na de
  hydratatie (±2,1 s) verschijnen. De grootste brok die alleen Mijn reis laadt is `motion` (±50 kB gecomprimeerd),
  alleen nodig voor het slepen van stops. Vervolg (taak 7 deel 2): `motion` pas laden als er gesleept kan worden,
  zonder dat de lijst verspringt.
- TBT haalt het doel van taak 7 (onder 600 ms) lokaal al vóór en na; de 1.268 ms van 16 november kwam uit een
  andere meetomgeving.
- Productie is pas te meten als de wijziging op `main` staat (P21). Daarna:
  `node web/scripts/lab-meting.mjs https://camperdashboard.vercel.app 5 --paginas=/mijn-reis --reis`.
- Een lab in een cloud-container is geen echte telefoon (LANCERING 3.2).

## Deel 2 (9 december, avond): slepen pas na het laden

Taak 7 deel 2. `motion` (50,4 kB gecomprimeerd) zat in de code die Mijn reis nodig heeft vóór de lijst kan verschijnen,
alleen voor het slepen van stops. Nu:

1. **De lijst begint als gewone `<ol>`** met dezelfde `<li>`'s en klassen; de pijltjes, nachten, notities en het
   weghalen werken meteen. Het slepen zit in een eigen bestand (`mijn-reis/stop-drag.tsx`).
2. **Slepen komt binnen na `load`, op een rustig moment** (`lib/after-load.ts`: `requestIdleCallback`, in Safari na
   0,5 s; hangt `load` op een trage foto, dan na 5 s), of meteen als je de lijst aanraakt of met de muis op een greep
   komt. Daarna wordt de lijst één keer opnieuw
   opgebouwd als sleepbare lijst (`data-sleep="klaar"` op de `<ol>`).
3. **Wat je typt en waar je bent gaat niet verloren:** staat er een notitie open, dan wacht die wissel tot je hem
   sluit; staat de toetsenbordfocus in de lijst, dan wacht hij tot je de lijst verlaat (behalve als je een greep pakt).
4. **Zonder bereik** en zonder de code in de cache: geen slepen, de pijltjes blijven werken; bij de volgende aanraking
   van een greep probeert hij het opnieuw.

Bewijs dat motion uit het begin is: in de build laadt `/mijn-reis` vóór `load` 15 scripts, waarvan het motion-bestand
er één was; na de wijziging 14, en het motion-bestand komt ±0,4 s na `load`. `tests/mijn-reis-motion.test.ts` loopt de
statische imports vanaf `page.tsx` na en faalt als motion er weer in komt (op de oude code: via `trip-app.tsx`).

Lokaal (offline build, zelfde machine, mediaan van 5 runs; één ronde vóór, drie na, de derde na de reviewpunten):

| Stand | LCP vóór | LCP na | TBT vóór | TBT na | CLS | axe |
|---|---|---|---|---|---|---|
| Reis met 5 stops (`--reis`) | **2.888** | **2.600, 2.520 en 2.532** | 346 | 260, 247 en 215 | 0,003 → 0,003 | 0 |
| Reis met 5 stops, eerste bezoek | | 2.552 | | 223 | 0,003 | 0 |
| Lege reis, terugkerend | 2.648 | 2.544 | 215 | 236 | 0,000 | 0 |

**Lat van 2,5 s: nog net niet aangetoond.** De wijziging haalt ±0,3 s van de reis met stops af en brengt hem op
2,5 tot 2,6 s; tussen rondes schommelt deze container ±0,1 s (de 2.664 ms na deel 1 vanochtend tegen 2.888 ms nu, op
dezelfde code). Wat er vóór `load` overblijft is ±216 kB gecomprimeerd: React en Next (±118 kB), de gedeelde
site-code en de app van Mijn reis zelf (±26 kB). Verder omlaag vraagt de app zelf kleiner te maken (onderdelen die pas
op een tab nodig zijn, zoals Kaart, Kosten en Uitgaven, apart laden); dat is een nieuwe taak, geen deel van deze.
Opnieuw meten op productie na de release (P21).

## Deel 3 (9 december, nacht): de tabs Kaart, Kosten en Uitgaven apart

Taak 7 deel 3. Alles van Mijn reis zat in één bestand dat de pagina vóór de eerste weergave nodig had, ook de tabs die
je bij openen niet ziet. Het zwaarste daarvan was de kaart: `place-map.tsx` brengt de CSS van maplibre-gl mee (72 kB,
11,2 kB gecomprimeerd), en CSS houdt het tekenen van de hele pagina op tot hij binnen is. Ook het punt kiezen
(`add-point.tsx`) trok die CSS mee, via de vaste waarden `NL_BOUNDS` en `STYLE_*` uit `place-map.tsx`.

1. **Eigen bestanden per tab:** `mijn-reis/kaart-tab.tsx` (kaart, routevoorkeuren, exporteren) en
   `mijn-reis/kosten-tab.tsx` (overzicht en uitgangspunten); Uitgaven was al `expenses-panel.tsx`. De berekening blijft
   in `trip-app.tsx`, want de regel onder de naam van de reis en de tab Uitgaven gebruiken dezelfde getallen.
2. **Pas laden als het nodig is:** `trip-app.tsx` laadt de drie tabs en het punt kiezen met `next/dynamic`. Na `load`,
   op een rustig moment (`lib/after-load.ts`, zoals het slepen in deel 2), haalt hij ze alvast op, zodat een tabwissel
   daarna meteen werkt en de service worker ze bewaart voor onderweg. Zolang een tab laadt staat er een vak van
   ongeveer dezelfde hoogte; lukt het laden niet (geen bereik en nog niet bewaard), dan een melding met "Opnieuw
   laden" in de tab, geen foutpagina.
3. **Vaste kaartwaarden los:** `lib/map-style.ts` (`place-map.tsx` geeft ze door, dus de andere pagina's veranderen
   niet); `add-point.tsx` laadt de kaart-CSS nu zelf. `vehicleText` staat in `lib/vehicle.ts`, zodat `trip-app.tsx`
   het routevoorkeurenpaneel niet meer nodig heeft.

Bewijs in de build (`/mijn-reis` met 5 stops, wat vóór `load` binnenkomt, gecomprimeerd): script 231,9 → 220,2 kB,
CSS 26,6 → 15,4 kB; de maplibre-CSS en de tab-bestanden komen nu na `load`. `tests/mijn-reis-tabs.test.ts` loopt de
statische imports vanaf `page.tsx` na en faalt als de kaart, de maplibre-CSS of een tab-bestand er weer in komt (op de
oude code: `components/place-map.tsx zit statisch in Mijn reis`). De walker van deel 2 staat nu in
`tests/static-imports.ts`.

Lokaal (offline build, zelfde machine, mediaan van 5 runs, oud en nieuw om en om gemeten):

| Stand | LCP oud | LCP nieuw | TBT oud | TBT nieuw | CLS oud → nieuw | axe |
|---|---|---|---|---|---|---|
| Reis met 5 stops (`--reis`), ronde 1 | 2.584 | **2.428** | 210 | 196 | 0,003 → 0,013 | 0 |
| Reis met 5 stops, ronde 2 | 2.548 | **2.480** | 211 | 222 | 0,003 → 0,003 | 0 |
| Reis met 5 stops, ronde 3 | 2.568 | **2.428** | 209 | 202 | 0,003 → 0,003 | 0 |
| Reis met 5 stops, eerste bezoek | 2.584 | **2.460** | 204 | 211 | 0,003 → 0,003 | 0 |
| Lege reis, terugkerend | 2.420 | **2.276** | 158 | 154 | 0,000 → 0,000 | 0 |

**Lat van 2,5 s: lokaal gehaald**, in alle vier de metingen met stops (2.428 tot 2.480 ms; oud 2.548 tot 2.584 ms).
De winst is 70 tot 160 ms per ronde, kleiner dan de schommeling tussen dagen in deze container (±0,1 s), maar in elke
ronde dezelfde kant op. De CLS van 0,013 kwam in één van de drie rondes voor en bleef ruim onder de grens van 0,1; de
stops-tab zelf is niet veranderd. Getest: check, 867 unit-tests, de e2e van Mijn reis (81 groen), a11y, ux-audit en de
sweep (254 groen; 1 rood door een server die na 17 minuten tests de limiet raakte, groen op een verse server 3 van 3,
en ook groen op de oude code). Opnieuw meten op productie na de release (P21).
