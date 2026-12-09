# Advies: Next 16.4.6 naar 16.5.0 (Dependabot #227), 9 december 2026

Backlog taak 27. PR #227 zet `next` en `eslint-config-next` van 16.4.6 naar 16.5.0 en `@playwright/test` van 1.65.1
naar 1.65.2 (`playwright` blijft `^1.65.0`, de lockfile neemt 1.65.2). Base is `main`; `package.json` en
`package-lock.json` zijn op `main` en `acceptatie` gelijk, dus de wijziging past op allebei zonder conflict.

## Advies

**Mergen vóór de bevriezing van 19 december, liefst deze week, via `acceptatie`.**

1. Zet de base van #227 op `acceptatie` (de bestanden zijn gelijk, dus geen conflict) of laat de volgende release
   `acceptatie` → `main` hem meenemen. Dan zien we hem op de preview voordat hij live gaat (P21).
2. Na de merge één controle op de preview of live: wijzig in beheer één veld van een plek en kijk of de plekpagina het
   binnen een minuut toont. Dat is `revalidateTag` na een beheerwijziging (R36), het deel van de cache waar 16.5.0
   het meest aan verandert (zie hieronder).
3. Gaat er iets mis: `git revert` van de merge. De update raakt alleen `package.json` en `package-lock.json`.

Waarom nu en niet na 1 januari:

- **Er is geen consistent verschil**, niet in snelheid, niet in tests (zie de meting). De update levert ons weinig op,
  maar kost nu ook niets.
- **Beveiligingsfixes komen in de nieuwste minor.** Verschijnt er in december of januari een beveiligingsfix voor
  Next, dan landt die naar verwachting in 16.5.x. Staan we nog op 16.4.6, dan moeten we op dat moment twee stappen
  tegelijk zetten (de minor én de fix), midden in de lancering. Nu hebben we nog tien dagen om de minor rustig te zien
  draaien.
- Na 19 december mogen alleen fixes de site in (taak 14). Wordt het niet vóór die datum, dan wordt het pas half januari.

Wanneer **niet** mergen: als de controle in punt 2 faalt, of als de preview na de merge iets laat zien wat op 16.4.6
goed ging. Dan terugdraaien en tot na de livegang wachten.

## Meting

Zelfde machine (cloud-container), zelfde script (`web/scripts/lab-meting.mjs`, 390 px, CPU 4× vertraagd,
1,6 Mbit/s met 150 ms vertraging), zelfde build-opzet (`VRIJSTAAN_OFFLINE=1 npm run build`, daarna `next start` met
live data). Per versie twee rondes, elke ronde de mediaan van 5 runs. LCP en TBT in milliseconden; de cel is
"ronde 1 / ronde 2".

| Pagina | LCP 16.4.6 | LCP 16.5.0 | TBT 16.4.6 | TBT 16.5.0 |
|---|---|---|---|---|
| `/` | 3.372 / 3.436 | 3.344 / 3.472 | 249 / 276 | 417 / 282 |
| `/zoeken` | 3.416 / 3.596 | 3.704 / 3.384 | 640 / 649 | 683 / 585 |
| `/zonder-vertrektijd` (→ `/uitslapers`) | 984 / 1.032 | 1.040 / 1.108 | 517 / 545 | 441 / 327 |
| `/dichtbij` | 708 / 696 | 708 / 720 | 143 / 169 | 197 / 184 |
| `/mijn-reis` | 2.672 / 2.676 | 2.464 / 2.560 | 229 / 274 | 263 / 286 |
| `/plek/aagtekerke-middelburg` | 2.500 / 2.572 | 2.472 / 2.432 | 261 / 374 | 225 / 228 |

CLS is op elke pagina in elke ronde 0,000.

- **Geen consistent verschil, en alle verschillen zijn klein.** De meeste vallen binnen het verschil tussen twee
  rondes van dezelfde versie (bijvoorbeeld TBT op `/` bij 16.5.0: 417 en 282). Drie niet: op 16.5.0 liggen LCP van
  `/mijn-reis` (120 tot 200 ms) en TBT van `/uitslapers` (100 tot 200 ms) iets lager, TBT van `/dichtbij` iets hoger
  (20 tot 50 ms). Geen van die drie verandert of een pagina het doel haalt.
- `/zoeken` blijft in beide versies boven de 2,5 s LCP (doel 2.3): de update lost taak 8 niet op en maakt hem ook niet
  erger.
- axe: 0 meldingen op 16.4.6. Op 16.5.0 meldde axe in één run van ronde 1 `document-title` en `aria-prohibited-attr`
  op de plekpagina. In 14 losse herhalingen daarna (6 zonder en 8 met dezelfde netwerkvertraging, eigen kort script, niet
  bewaard) kwam dat niet terug, en ronde 2
  gaf 0 meldingen. De schone sweep hieronder draait axe op elke soort pagina, licht en donker: 0 meldingen.
- JavaScript naar de browser (alle chunks, samen gzip): 867.888 bytes op 16.4.6, 870.355 op 16.5.0 (+0,3%). De
  routetabel van de build is gelijk, op de weergave van de samengevatte regels ("+98 more paths") na.

Wat de meting niet zegt: dit is een lab in een container, geen echte telefoon, en niet op Vercel.

## Tests

| Controle | 16.4.6 (`acceptatie`) | 16.5.0 |
|---|---|---|
| `npm run check` (lint met `eslint-config-next`, typecheck) | groen (CI) | groen |
| `npm test` | groen (CI) | 796 van 796 |
| `VRIJSTAAN_OFFLINE=1 npm run build` (duur met `time`) | groen, 63 s | groen, 68 s |
| Volledige e2e lokaal (522 tests, alles tegelijk) | 482 groen, 11 rood | 491 groen, 2 rood |
| Rode e2e los opnieuw: de 6 rode spec-bestanden van 16.4.6 plus `lozen-en-water` (rood op 16.5.0), 154 tests | niet gedraaid | 152 groen, 2 overgeslagen |
| Sweep op een schone build (`site-sweep.spec.ts`) | groen (CI) | 128 groen, 0 rood |
| CI op #227 (`web`, `sweep`, `herbouw` en de rest) | n.v.t. | alles groen |

De rode e2e in de volle lokale runs zijn ruis van de meetopzet, geen verschil tussen de versies:

- De container draait 522 tests tegelijk; de rode tests (o.a. `bbox`, `nearby`, `place-decision`, `outbound`, `a11y`
  focus op 16.4.6, `lozen-en-water` op 16.5.0) wisselden per run, en alle 7 spec-bestanden waren op 16.5.0 groen toen
  ze los draaiden. De servermelding "Expected the resume to render" bij die test staat ook 11 keer in de serverlog van
  16.4.6, dus ook die is geen verschil. CI op `acceptatie` (16.4.6) en
  op #227 (16.5.0) is groen.
- De sweep vond in beide runs plekpagina's zonder `<h1>` (7 en 177). Oorzaak: de meetserver draaide met live data en
  ververste de sitemap in de cache van `.next`; de offline testserver daarna kreeg slugs die niet in de snapshot staan
  en gaf de pagina "Plek niet gevonden". Op een schone build is de sweep op 16.5.0 helemaal groen. Les voor de
  volgende meting: na een meting met live data eerst `rm -rf .next` voor de e2e.

## Release-notes, nagelopen op wat ons raakt

Bron: de release van v16.5.0 op GitHub (vercel/next.js). Wij gebruiken `cacheComponents`, `partialPrefetching`,
`'use cache'` met `cacheLife` (`lib/places.ts`, `lib/routing.ts`, `lib/locatie.ts`, `api/service-points`),
`next/font/google` (Geist) en een eigen CSP met `'unsafe-inline'` zonder nonce.

| Wijziging in 16.5.0 | Raakt ons? |
|---|---|
| "Enable durableUseCacheEntries by default", "Durable use cache: exclude context for path and code hashes", "Deopt durable use cache entries on dynamic process.env access" | Ja, onze plekdata staat in `'use cache'`. Wij lezen geen `process.env[...]` met een berekende sleutel. Lokaal geen verschil gezien; op Vercel pas te zien na de merge, daarom controle 2 hierboven |
| Partial Prefetching en Cached Navs: o.a. "Prefer non-partial entries regardless of FetchStrategy", "Fix RSC navigation and runtime prefetches in `next start`" | Ja (`partialPrefetching: true`). Navigatie-tests in de e2e (`ux-audit`, `map-and-trip-flow`, `gestures`) zijn groen |
| "Enable Turbopack GC by default", "Enable turbopackMinifyBeforeChunking by default" | Alleen de build; build groen, bundel +0,3% |
| "Automatically compress route handler responses if not already compressed" | `/api/places` e.a.; op Vercel comprimeert de edge al. Geen verschil in de e2e |
| "Fail next build early when NODE_ENV=development" | Nee: geen workflow of script zet `NODE_ENV=development` voor de build |
| "Fix extensionless Google font URLs in both bundlers", Turbopack-fixes voor `next/font/google` | Geist laadt; de preload-link staat in beide versies in de kop |
| CSP-nonce-fixes ("Preserve CSP nonces on static fallback bootstrap scripts" e.a.) | Nee: wij gebruiken geen nonce |
| Wijzigingen in `next/image-optimizer-transform`, `proxy.go`, experimentele testing-API | Nee: niet in gebruik |

Geen wijziging in de notes breekt iets wat wij gebruiken.

## Uitvoering (T3, 9 december 2026, bouwer 20:00)

Branch `claude/bouwer-20261209-20-t3-next165`: de commit van Dependabot #227 overgenomen op `acceptatie` (cherry-pick,
geen conflict; alleen `web/package.json` en `web/package-lock.json`). `npm ci` installeert `next` 16.5.0,
`eslint-config-next` 16.5.0 en `@playwright/test` 1.65.2. `npm run check`, `npm test` (845 van 845) en
`VRIJSTAAN_OFFLINE=1 npm run build` (462 pagina's) zijn groen. #227 zelf (base `main`) kan dicht zodra dit op `main`
staat.

### Proef `revalidateTag` vóór de merge (controle 2, lokaal)

Controle 2 hierboven vraagt een beheerwijziging op de preview of live. Vóór de merge heb ik het mechanisme los getest,
zonder live data aan te raken: een kleine Next-app met dezelfde instellingen als `web/next.config.ts`
(`cacheComponents`, `partialPrefetching`, cacheprofiel `plekken` 300/300/86400), een plekpagina met
`generateStaticParams` waarvan de data in `'use cache'` staat met `cacheLife("plekken")` en
`cacheTag("places", "plek-<slug>")` (zoals `getPlace` in `lib/places.ts`), en een route die net als
`/api/admin/revalidate` `revalidateTag(tag, "max")` doet voor `places`, `reviews`, `faq` en `settings`. De "database"
is een tekstbestand. Stappen onder `next build` en `next start`:

| Stap | 16.4.6 | 16.5.0 |
|---|---|---|
| Na de build (bestand `v1`) | v1 | v1 |
| Bestand naar `v2`, geen ververs (2 keer opgehaald) | v1, v1 | v1, v1 |
| Na `revalidateTag`: eerste bezoeker | v1 | v1 |
| Tweede en derde bezoeker | v2, v2 | v2, v2 |

Beide versies gedragen zich gelijk en zoals de route belooft: zonder ververs blijft de cache staan, na de ververs
krijgt de eerstvolgende bezoeker nog de oude versie (stale-while-revalidate, `"max"`) en daarna iedereen de nieuwe.
De "durable use cache" uit 16.5.0 houdt een getagde vermelding dus niet vast na `revalidateTag`.

Wat deze proef niet dekt: de cache van Vercel zelf. Controle 2 op de preview of live blijft daarom staan na de merge
naar `acceptatie`: wijzig in beheer één veld van een plek, open de plekpagina twee keer, en zie de wijziging uiterlijk
bij de tweede keer (binnen een minuut).
