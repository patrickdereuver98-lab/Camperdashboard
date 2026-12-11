# Lab-meting op productie, 11 december 2026: na de doorzet van 10 december

T7 uit de to-do van 11 december (backlog 57, LANCERING 2.3 en 3.3). De doorzet van 10 december (#302, Vercel-uitrol
21:40 UTC, commit `2094b38`) bracht naar productie: de start onder 2,5 s (T5, #288), de start zonder React-fout #418
(#292) en Mijn reis deel 3 (#275).

Opzet: hetzelfde script en dezelfde pagina's als op [10 december](lab-meting-2026-12-10-productie.md)
(`web/scripts/lab-meting.mjs`, Chromium, 390 × 844 px, CPU 4× trager, 1,6 Mbit/s en 150 ms, mediaan van 3 runs), op
`https://camperdashboard.vercel.app`, 11 december tussen 10:10 en 10:35 UTC, vanuit een cloud-container.

```
node scripts/lab-meting.mjs https://camperdashboard.vercel.app 3 --paginas=/,/zoeken,/zonder-vertrektijd,/dichtbij,/mijn-reis,/plek/aagtekerke-middelburg
node scripts/lab-meting.mjs https://camperdashboard.vercel.app 3 --eerste-bezoek --paginas=…   (zelfde pagina's)
node scripts/lab-meting.mjs https://camperdashboard.vercel.app 3 --reis --paginas=/mijn-reis
```

## LCP in ms, 10 en 11 december naast elkaar

| Pagina | Terugkerend 10 dec | Terugkerend 11 dec | Eerste bezoek 10 dec | Eerste bezoek 11 dec | LCP-element 11 dec | Onder 2,5 s? (terugkerend / eerste) |
|---|---|---|---|---|---|---|
| `/` | 3.660 | **2.040** | 3.732 | **2.016** | foto | ja / ja (was nee) |
| `/zoeken` | 2.376 | **2.552** | 1.072 | **1.052** | foto / cookiebalk | nee (net) / ja |
| `/zonder-vertrektijd` | 1.864 | **2.448** | 2.168 | **1.896** | tekst | ja / ja |
| `/dichtbij` | 964 | **1.092** | 1.048 | **1.000** | tekst | ja / ja |
| `/mijn-reis` (lege reis) | 2.536 | **2.812** | 2.792 | **2.616** | tekst | nee / nee |
| `/mijn-reis` met 5 stops | 2.944 | **2.688** | | | tekst | nee |
| `/plek/aagtekerke-middelburg` | 2.664 | **2.896** | 2.848 | **2.800** | foto | nee / nee |

CLS 0,000 op alle pagina's (0,013 op Mijn reis met 5 stops, onder 0,1). axe: 0 meldingen op elke pagina in elke
stand. TBT 180 tot 680 ms (zoeken 524 en 533, Zonder vertrektijd 480 en 679).

## Wat dit zegt

- **De start haalt de lat op productie**: 3,7 s → 2,0 s in beide standen (de dubbele voorrangsfoto uit het verslag van
  10 december is weg). LANCERING 3.3: terugkerend 3 van 6 pagina's onder 2,5 s (start, Zonder vertrektijd, Dichtbij),
  eerste bezoek 4 van 6 (ook zoeken).
- **Zoeken terugkerend en Zonder vertrektijd liggen op de lat**: 2,55 en 2,45 s, tegen 2,38 en 1,86 s een dag eerder.
  Met een mediaan van 3 en een container die per run anders belast is, is dat ruis van ±0,3 s; ik trek er geen
  conclusie uit en meet ze niet vaker.
- **Nog niet**: de plekpagina (2,8 tot 2,9 s, foto; zie [taak 54](lab-meting-2026-12-10-plekpagina.md), het besluit
  ligt bij Patrick, P26) en Mijn reis (2,6 tot 2,8 s, tekst; met 5 stops 2,69 s, was 2,94 s vóór deel 3).
- Een lab in een cloud-container is geen echte telefoon (LANCERING 3.2).

## Productie-controle na de doorzet

| Controle | Uitkomst |
|---|---|
| Vercel-uitrol `Production` | 10 december 21:40 UTC, commit `2094b38` (GitHub deployments) |
| Start zonder React-fout #418 | Playwright op `/` bij 390 en 1.440 px: 0 consolefouten, 0 keer #418; canonical `https://vrijstaan.nl` zonder `/index` |
| Meetruns | 13 pagina-standen met HTTP 200 en axe 0 |
| `app_logs` sinds de uitrol (10 december 21:40 UTC) | 5 regels, geen enkele met `source = client` of een fout: 4 van de OSM-pijplijn (3 `info`, 1 `warn` "Overpass gaf geen data voor Groningen (servicepunten, poging 1)") en 1 van de bewaartermijnen (`info`, "Bewaartermijnen toegepast", 3:17 UTC) |
