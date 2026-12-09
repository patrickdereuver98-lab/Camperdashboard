# Lab-meting van 9 december 2026: de cookiebalk was de LCP van zoeken

Taak 8 uit de [backlog](backlog.md) (LANCERING 2.3 en 3.3): zoeken haalt LCP onder 2,5 s. Script:
`web/scripts/lab-meting.mjs`, zelfde opzet als [8 december](lab-meting-2026-12-08.md) (Chromium, 390 × 844 px, CPU 4×
trager, 1,6 Mbit/s en 150 ms, 4 s na `load`, mediaan van 3 runs), met twee verbeteringen.

## Wat er mis was met de meting

Het script zette de cookiekeuze vooraf met `version: 1`. De site verwacht `"2026-10"` (`CONSENT_VERSION`), dus de
cookiebalk stond in elke meting, ook al zei het verslag van 8 december "geen balk". Op zoeken was die balk het
grootste element: de 4,0 s van 8 december is de tijd waarop de balk na de hydratatie verscheen, niet de foto.

Het script leest de versie nu uit de broncode (`src/lib/cookie-keuze.ts`; de test faalt als die twee uit elkaar
lopen), toont per pagina welk element de LCP was, en meet met `--eerste-bezoek` ook een nieuwe bezoeker zonder keuze.

## Productie (`main`, zonder deze wijziging), 9 december 14:40

| Pagina | Terugkerend LCP (ms) | LCP-element | Eerste bezoek LCP (ms) | LCP-element |
|---|---|---|---|---|
| `/` | 3.872 | foto | 3.788 | foto |
| `/zoeken` | 2.728 | foto | **4.040** | **cookiebalk** |
| `/zonder-vertrektijd` (→ `/uitslapers`) | 2.244 | tekst | 1.908 | tekst |
| `/dichtbij` | 1.064 | tekst | 1.024 | tekst |
| `/mijn-reis` | 3.008 | tekst | 2.972 | tekst |
| `/plek/aagtekerke-middelburg` | 2.892 | foto | 2.752 | foto |

CLS 0,000 en axe 0 meldingen op alle pagina's, in beide standen.

## Wat de wijziging doet

1. **Cookiebalk in de HTML.** De balk kwam pas na de hydratatie (op 4G ±3,3 s lokaal, 4,0 s op productie). Nu staat
   hij in de HTML en verft hij met de eerste weergave. Een klein script in `<head>` (`COOKIE_BANNER_SCRIPT`) verbergt
   hem vóór die weergave voor wie al koos, in beheer en op de start zolang de welkomstuitleg nog komt; daarna beslist
   `CookieBanner` zoals altijd. Script en component volgen één regel (`bannerHidden`, 15 tests). Zonder JavaScript
   telt de site niets, dus dan geen vraag (`<noscript>`).
2. **Plekkenlijst sneller van Supabase.** Volgens de Next-documentatie (`use-cache.md`, "Serverless") blijft de
   in-memory `use cache` op Vercel niet tussen verzoeken bewaard. Elke dynamische zoekpagina haalt de ±2.500 plekken
   dus opnieuw op, in drie pagina's van 1.000 na elkaar. Gemeten op productie: `/api/places?slugs=…` (roept
   `getSummaries` aan, niet uit de CDN) 0,94 tot 1,32 s, dezelfde route zonder `getSummaries` 0,22 s; in de HTML van
   `/zoeken` komen de eerste plekken pas na 0,98 tot 1,26 s, de rest van de pagina na 0,13 tot 0,48 s. Nu gaan de
   drie pagina's tegelijk (`lib/paging.ts`). Vanuit deze container: na elkaar 1.649 tot 3.013 ms, tegelijk 711 tot
   985 ms voor dezelfde 2.502 rijen.

## Lokaal (offline build, zelfde machine, vóór → na)

| Pagina | Eerste bezoek vóór | na | Terugkerend vóór | na |
|---|---|---|---|---|
| `/` | 3.420 (foto) | 3.432 (foto) | 3.452 (foto) | 3.480 (foto) |
| `/zoeken` | **3.296 (cookiebalk)** | **796 (cookiebalk)** | 1.000 (foto) | 1.076 (foto) |
| `/zonder-vertrektijd` | 980 | 952 | 940 | 960 |
| `/dichtbij` | 668 | 692 | 700 | 704 |
| `/mijn-reis` | 2.604 | 2.588 | 2.612 | 2.556 |
| `/plek/aagtekerke-middelburg` | 2.424 | 2.428 | 2.440 | 2.448 |

CLS 0,000 en axe 0 meldingen vóór en na. De offline build leest de snapshot, dus punt 2 is lokaal niet te zien; de
verschillen op de andere pagina's vallen binnen de ruis van drie runs.

## Wat dit wel en niet zegt

- **Zoeken haalt LCP < 2,5 s in het lab**, voor een nieuwe bezoeker (796 ms, nu de balk) en een terugkerende
  (1.076 ms, de foto). Op productie is de terugkerende bezoeker nog 2.728 ms: de server doet ±1 s over de eerste
  plekken. Punt 2 haalt daar naar verwachting ±0,5 s af (drie rondgangen naar Supabase worden er één); dat is pas te
  meten als de wijziging op `main` staat. Daarna opnieuw: `node web/scripts/lab-meting.mjs` en met `--eerste-bezoek`.
- **Niet opgelost:** de start (foto, 3,4 tot 3,9 s), Mijn reis (2,6 tot 3,0 s, backlog 7) en de plekpagina op
  productie (2,8 tot 2,9 s). Die zijn niet door de balk veroorzaakt.
- Een lab in een cloud-container is geen echte telefoon (LANCERING 3.2) en de verbinding naar Vercel is hier anders
  dan in Nederland.
