# Lab-meting op productie, 10 december 2026: na de doorzet van 9 december

T2 uit de to-do van 10 december (backlog 36, LANCERING 2.3 en 3.3). De doorzet van 9 december (#272, Vercel-uitrol
21:48 UTC, commit `47afe7d`) bracht naar productie: zoeken (taak 8: cookiebalk in de HTML, plekkenlijst in drie pagina's
tegelijk), Mijn reis deel 1 en 2, Next 16.5.0 (T3) en de beheerzones. Mijn reis deel 3 (#275) staat nog niet op
productie: die kwam pas na de doorzet op `acceptatie`.

Opzet: hetzelfde script en dezelfde pagina's als op [9 december](lab-meting-2026-12-09.md) (`web/scripts/lab-meting.mjs`,
Chromium, 390 × 844 px, CPU 4× trager, 1,6 Mbit/s en 150 ms, 4 s na `load`, mediaan van 3 runs), op
`https://camperdashboard.vercel.app`, 10 december tussen 05:05 en 05:12 UTC (klok van de container), vanuit deze cloud-container.

```
node scripts/lab-meting.mjs https://camperdashboard.vercel.app 3 --paginas=/,/zoeken,/zonder-vertrektijd,/dichtbij,/mijn-reis,/plek/aagtekerke-middelburg
node scripts/lab-meting.mjs https://camperdashboard.vercel.app 3 --eerste-bezoek --paginas=…   (zelfde pagina's)
node scripts/lab-meting.mjs https://camperdashboard.vercel.app 3 --reis --paginas=/mijn-reis
```

## Productie, 9 en 10 december naast elkaar (LCP in ms)

| Pagina | Terugkerend 9 dec | Terugkerend 10 dec | Eerste bezoek 9 dec | Eerste bezoek 10 dec | LCP-element 10 dec | Onder 2,5 s? |
|---|---|---|---|---|---|---|
| `/` | 3.872 | **3.660** | 3.788 | **3.732** | foto | nee |
| `/zoeken` | 2.728 | **2.376** | 4.040 (cookiebalk) | **1.072** (cookiebalk) | foto / cookiebalk | **ja** (was nee) |
| `/zonder-vertrektijd` (→ `/uitslapers`) | 2.244 | **1.864** ¹ | 1.908 | **2.168** | tekst | ja |
| `/dichtbij` | 1.064 | **964** | 1.024 | **1.048** | tekst | ja |
| `/mijn-reis` (lege reis) | 3.008 | **2.536** | 2.972 | **2.792** | tekst | nee (net) |
| `/mijn-reis` met 5 stops (`--reis`) | | **2.944** | | | tekst | nee |
| `/plek/aagtekerke-middelburg` | 2.892 | **2.664** | 2.752 | **2.848** | foto | nee |

¹ De eerste run gaf 2.004 ms, maar liep een halve minuut samen met `npm run check` in dezelfde container. Los opnieuw
gemeten: 1.864 ms. Beide onder 2,5 s.

CLS en TBT op 10 december (terugkerend / eerste bezoek):

| Pagina | CLS | TBT (ms) | axe |
|---|---|---|---|
| `/` | 0,000 / 0,000 | 286 / 309 | 0 / 0 |
| `/zoeken` | 0,000 / 0,000 | 540 / 561 | 0 / 0 |
| `/zonder-vertrektijd` | 0,000 / 0,000 | 392 / 498 | 0 / 0 |
| `/dichtbij` | 0,000 / 0,000 | 203 / 216 | 0 / 0 |
| `/mijn-reis` | 0,000 / 0,000 | 182 / 185 | 0 / 0 |
| `/mijn-reis` met 5 stops | 0,013 | 253 | 0 |
| `/plek/aagtekerke-middelburg` | 0,000 / 0,000 | 244 / 291 | 0 / 0 |

axe: 0 meldingen op elke pagina in elke stand (WCAG 2.0 en 2.1, A en AA).

## Wat dit zegt

- **Zoeken haalt de lat op productie**: eerste bezoek 4.040 → 1.072 ms (de cookiebalk verft nu met de HTML),
  terugkerend 2.728 → 2.376 ms. Het verslag van 9 december verwachtte ±0,5 s winst van de drie Supabase-pagina's
  tegelijk; gemeten is het 0,35 s.
- **LANCERING 3.3, LCP onder 2,5 s:** terugkerend 3 van 6 pagina's (zoeken, Zonder vertrektijd, Dichtbij; was 2 van 6),
  eerste bezoek ook 3 van 6 (was 2 van 6). CLS onder 0,1 en axe 0 op alle pagina's: die twee eisen zijn gehaald.
- **Nog niet:** de start (3,7 s, foto), de plekpagina (2,7 tot 2,8 s, foto) en Mijn reis (2,5 tot 2,9 s, tekst).
  - Start: backlog 38 (T5). Wat ik zag: de HTML van `/` is 149 kB (ongecomprimeerd, TTFB 0,43 s) en heeft **twee**
    foto's met `fetchPriority="high"` (Gelderland en Noord-Brabant, elk ±57 kB webp via `wsrv.nl`, 640 px breed). Op
    1,6 Mbit/s delen die twee de lijn: samen ±0,6 s. Geen `<link rel="preload" as="image">` in de kop. Dat is een
    aanwijzing voor T5, geen conclusie.
  - Plekpagina: backlog 39, nu met productiecijfers: 2.664 en 2.848 ms (9 december 2.892 en 2.752). Het verschil met
    lokaal (2,4 s) is kleiner geworden.
  - Mijn reis: deel 3 (#275, lokaal 2.428 tot 2.480 ms met 5 stops) staat nog niet op productie. Na de doorzet van
    vanavond opnieuw meten met `--reis` (deze tabel is de vóór-meting: 2.944 ms met 5 stops).
- Een lab in een cloud-container is geen echte telefoon en de verbinding naar Vercel is hier anders dan in Nederland
  (LANCERING 3.2).

## Productie-controle na de doorzet

| Controle | Uitkomst |
|---|---|
| Vercel-uitrol `Production` | 9 december 21:48 UTC, commit `47afe7d` (GitHub deployments); `main` heeft `next` 16.5.0 |
| Alle gemeten pagina's | HTTP 200, 42 van 42 runs (39 plus de herhaling van Zonder vertrektijd) |
| `app_logs`, fouten van de site (`source = client`) sinds de uitrol | **1** (tot 10 december 05:10 UTC): `[server] Failed to load chunk server/chunks/ssr/_1h07g0_b9eidt._.js` op `/mijn-reis` (render), 9 december 23:11 UTC. In de 23,5 uur vóór de uitrol: 14 (12× "Expected the resume to render" om 12 uur, 2× "Failed to load chunk" om 16 uur). Uitzoeken is T3 (backlog 37) |
| `app_logs`, overig | Alleen de pijplijn: Overpass gaf geen data voor Gelderland (servicepunten, poging 1 tot en met 6); los van de doorzet |
| Plekgegevens op productie gelijk aan de database | 60 gepubliceerde plekken (vaste willekeurige keuze, gesorteerd op de md5 van slug plus `20261210`) via `/api/places?slugs=`: naam, prijs en vertrektijd bij **60 van 60 gelijk** aan `places` |
| `/api/admin/revalidate` (R36) bestaat op 16.5.0 en laat alleen beheer toe | Zonder token 401, met de publieke sleutel 403, met een onzin-token 403 |

### Controle 2 uit het [advies Next 16.5.0](advies-next-16-5-0.md)

**Niet uitgevoerd.** De controle vraagt een wijziging in beheer en daarna de plekpagina twee keer openen. De route
`/api/admin/revalidate` verwerkt alleen het sessietoken van een ingelogde beheerder (`is_admin`). Een beheerder-sessie
namaken of een veld van een gepubliceerde plek tijdelijk op een verzonnen waarde zetten gebeurt niet (nooit data
verzinnen). Wat wel vaststaat: het mechanisme is vóór de merge lokaal op 16.5.0 getest (T3, zelfde gedrag als 16.4.6),
de route staat live en weigert wie geen beheerder is, en wat productie toont is gelijk aan de database (60 van 60).

De controle zelf kost een beheerder één minuut en staat open: in `/admin/plekken` één veld van een plek met een echte
correctie opslaan, de plekpagina twee keer openen, en de nieuwe waarde zien uiterlijk bij de tweede keer.
