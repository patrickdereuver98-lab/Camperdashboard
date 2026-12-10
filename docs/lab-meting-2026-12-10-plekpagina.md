# Plekpagina: waarom productie 2,7 tot 2,9 s haalt en lokaal 2,4 s (10 december 2026)

Backlog 39, na de productiemeting van taak 36 ([verslag](lab-meting-2026-12-10-productie.md)). Meetomgeving en
omstandigheden zijn die van `web/scripts/lab-meting.mjs`: 390 px, CPU 4× trager, 1,6 Mbit/s en 150 ms vertraging, een
terugkerende bezoeker. Het nieuwe script `web/scripts/lab-opbouw.mjs` splitst de LCP in TTFB, HTML, FCP, het moment
waarop de foto gevraagd en binnen is, en toont met `--bronnen` wat er vóór de LCP over de lijn gaat. Mediaan van 3 tot 5 runs.

```
cd web && CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/lab-opbouw.mjs <url> 5 --bronnen
```

## Uitkomst

`/plek/aagtekerke-middelburg`, tijden in ms:

| Waar | TTFB | HTML binnen | FCP | LCP | Foto gevraagd | Foto binnen | Foto (bytes) |
|---|---|---|---|---|---|---|---|
| Productie (`camperdashboard.vercel.app`) | 517 en 527 | 648 en 655 | 1.172 en 1.208 | 2.912 en 2.980 | 591 en 616 | 2.700 en 2.723 | 96.264 |
| Lokaal (offline build, `next start`) | 153 | 282 | 840 | 2.480 | 234 | 2.320 | 96.264 |

- **Het LCP-element is bij beide dezelfde foto**: de eerste galeriefoto via `wsrv.nl`, 960 px breed op de telefoon, 96.264
  bytes. De foto wordt vroeg gevraagd (`fetchPriority="high"`, geen lazy) en is niet het probleem.
- **Het verschil is de TTFB**: 517 tegen 153 ms, ongeveer 370 ms. Productie is een HTTPS-verbinding met opzetten van de
  verbinding (DNS, TCP, TLS) bij 150 ms vertraging per ronde; lokaal is `http://localhost` zonder die rondes. Het LCP-verschil
  (2.912 tegen 2.480, 430 ms) is bijna precies dat. Op de server zelf zit het niet: gemeten met curl (zonder vertraging)
  is de TTFB van de plekpagina 135 tot 405 ms, `x-vercel-cache: STALE` (de pagina wordt op de achtergrond vernieuwd, de
  bezoeker krijgt meteen de oude uit de cache), en de start geeft `HIT` met 103 ms.
- **Waarom de foto pas laat binnen is:** hij loopt parallel met ongeveer 20 scriptbestanden en het lettertype (±275 kB
  lettertype en JavaScript naast de 96 kB foto, samen ±370 kB). Bij 1,6 Mbit/s (±200 kB/s) is dat ruim 1,8 s, en de foto
  deelt de lijn met al die bestanden. Dat geldt lokaal en op productie gelijk.

## Wat dat betekent

- Het verschil tussen lab en productie is verbindingsopbouw in de vertraagde meting (±370 ms) en geen fout in de pagina.
  Op een echte telefoon met een warme verbinding valt een deel daarvan weg; deze meting zegt dat niet.
- Onder 2,5 s komen lukt met alleen de foto niet: de lat van 2,5 s ligt lokaal al op de rand (2.412 tot 2.480 ms), dus
  productie komt er uit zichzelf ±400 ms boven. Het knelpunt is het aantal bytes dat naast de foto binnenkomt, vooral
  scripts. Dat is hetzelfde patroon dat de start (taak 38) en Mijn reis (taak 7) hadden.
- Een kleinere foto (smalle breedte op de telefoon) is geprobeerd, maar de meting liet de foto op 960 staan (96.264 bytes),
  dus dat resultaat is niet bruikbaar en ik doe er geen bewering over.

## Bundel
Gemeten op de build van acceptatie (10 december, 16:09 UTC, `.next/static/chunks`, gzip). Wat er naast de foto binnenkomt, ±370 kB:

| Onderdeel | gz |
|---|---|
| `react-dom` | 74 kB |
| Next-runtime (router, client) | 46 kB |
| Lettertype (woff2) | 29 kB |
| Eigen code, ±17 bestanden | ±125 kB |
| Foto (960 px) | 96 kB |

Het bestand van de plekpagina zelf (`client.tsx`: galerij, review, meldformulier) is 16 kB gz, waarvan de review en het
meldformulier (het enige wat pas bij een tik nodig is) naar schatting de helft, ±8 kB (niet los gemeten). Opsplitsen daarvan spaart ±40 ms bij 1,6 Mbit/s: te weinig
om de lat te halen en het raakt een formulier met account en conceptopslag. Dat is waarom taak 54 eerst kiest.

## Voorstel

Taak 54 in de backlog: alleen scripts later laden als er een bestand van ≥ 20 kB (gz) vóór de LCP blijkt dat niet nodig is,
per bestand met vóór en na (`lab-opbouw.mjs --bronnen`). Vinden we dat niet, dan sluiten we de lat van 2,5 s op productie voor
de plekpagina af als "niet te halen in het lab" met deze cijfers; dat besluit is aan Patrick.

## Taak 54: per bestand (10 december, 20:15 UTC)

Gemeten op de offline build van `acceptatie` (`eeba837`, `next start`), `/plek/aagtekerke-middelburg`, zelfde
omstandigheden, mediaan van 3: TTFB 153, FCP 828, **LCP 2.588 ms**, foto gevraagd op 214 en binnen op 2.375 ms (96.264
bytes). Alle bestanden die vóór de LCP beginnen, gz zoals over de lijn (`encodedBodySize`), met wat erin zit (herkend aan
de teksten in het bestand):

| Bestand | gz | Wat | Nodig vóór de foto? |
|---|---|---|---|
| `058in8z0u3gn9.js` | 73,9 kB | `react-dom` | ja (framework) |
| `1t9gjbyck0ir8.js` | 46,3 kB | Next-runtime (router, client) | ja (framework) |
| lettertype (woff2) | 29,3 kB | Geist | ja (tekst boven de foto) |
| `2pykiq2fkjobc.js` | 16,0 kB | `client.tsx` van de plekpagina: galerij (het LCP-element), review, meldformulier | galerij ja, review en meldformulier nee (±8 kB, niet los te meten) |
| CSS (2 bestanden) | 25,0 kB | Tailwind en de site-stijl | ja |
| `09wn_-4ayi0cb.js` | 12,9 kB | Labels en iconen (vertrektijd, score, voorzieningen) | ja (kop en beslisblok) |
| `41qtxyjo1549q.js` | 10,5 kB | Navigatie en zoekbegrippen; Supabase wordt hier pas bij gebruik geladen (`a.A(9553)`) | ja (kop) |
| `1usfqqg7k5i9a.js` | 10,1 kB | `place-ui`: bewaren, mappen, aan route toevoegen | ja (knoppen boven de vouw) |
| `09an250kre91h.js` | 9,0 kB | Layout: cookiekeuze, licht en donker, menu, service worker | ja (op elke pagina) |
| `2nnrrwk1e4h2u.js` | 8,3 kB | Next (redirect en foutgrenzen) | ja (framework) |
| `1kyxqt6yjh2cm.js` | 7,9 kB | `place-map` (de kaart onder op de pagina; MapLibre zelf laadt pas bij zicht) | nee |
| 7 kleinere bestanden | 18,3 kB | Turbopack-lader en kleine onderdelen, elk onder 5 kB; daarbij het vertrektijd- en meldformulier (`1vz38ky021obd.js`, 4,8 kB) | gemengd |

**Uitkomst: geen enkel bestand van ≥ 20 kB (gz) vóór de LCP is overbodig.** De twee grote bestanden zijn `react-dom` en
de Next-runtime; die zijn nodig. Wat wél pas later nodig is, is klein en verspreid: de kaart (7,9 kB) het review- en
meldformulier (±8 kB) en het vertrektijdformulier (4,8 kB), samen ±21 kB verspreid over drie bestanden. Bij 1,6 Mbit/s (±200 kB/s) is dat hooguit ±100 ms, terwijl de lat 88 ms (lokaal) en
±410 ms (productie, [10 december](lab-meting-2026-12-10-productie.md): 2,7 en 2,8 s) te hoog ligt. De regel van taak 54
("alleen doen als er een bestand van ≥ 20 kB vóór de LCP is dat niet nodig is") is dus niet gehaald; ik heb niets
verbouwd. Lokaal ligt de plekpagina op de rand (2.412 tot 2.588 ms over drie metingen op 10 december), op productie
±400 ms erboven door de verbindingsopbouw in de vertraagde meting.

Besluit voor Patrick (P26 in de [backlog](backlog.md)): de lat van 2,5 s op productie voor de plekpagina afsluiten als
"niet te halen in het lab" met deze cijfers, of toch de drie kleine opsplitsingen laten bouwen (±100 ms, raakt het
reviewformulier met account en conceptopslag).

Opnieuw meten:

```
cd web && VRIJSTAAN_OFFLINE=1 npm run build && npx next start -p 3100 &
CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/lab-opbouw.mjs http://localhost:3100/plek/aagtekerke-middelburg 3 --bronnen
```
