# Serverfouten van 9 en 10 december: waar ze vandaan kwamen

**Datum:** 10 december 2026 · **Taak:** T3 (backlog 37) · **Uitkomst:** geen fout van de site op productie; de
meldingen kwamen van lab-metingen op een lokale server die in de log van de echte site schreef. Dat is nu dicht.

## Wat er in `app_logs` stond

Query (live, 10 december 06:04 UTC):

```sql
select ts, message, context from app_logs
where level = 'error' and source = 'client' and message like '[server]%' and ts > '2026-12-07'
order by ts;
```

| Tijd (UTC) | Aantal | Melding | Route |
|---|---|---|---|
| 9 dec 12:27:52 tot 12:30:24 | 11 | Expected the resume to render `<sc>` in this slot but instead it rendered `<sl>` | `/zoeken` 6, `/uitslapers` 5 |
| 9 dec 12:33:48 | 1 | Expected the resume to render `<sl>` … rendered `<sc>` | `/plek/[slug]` |
| 9 dec 16:12:24 en 16:13:01 | 2 | Failed to load chunk `server/chunks/ssr/node_modules_maplibre-gl_…js` | `/mijn-reis` |
| 9 dec 23:11:07 | 1 | Failed to load chunk `server/chunks/ssr/_1h07g0_b9eidt._.js` | `/mijn-reis` |

De resume-meldingen kwamen om de 5 à 6 seconden, steeds vijf per pagina na elkaar: het ritme van een meetscript met
5 runs per pagina, niet van bezoekers.

## Waarom het niet de site op productie was

1. **Geen uitrol op die tijden.** Productie-uitrollen waren op 8 december 22:17 UTC en 9 december 21:48 UTC
   (`gh api repos/…/deployments`). De meldingen vallen daar niet op.
2. **Elke melding valt samen met een bouwer die lokaal mat met live data:**
   - 12:27 tot 12:33 UTC: het advies over Next 16.5.0 (taak 27, #262, geopend 13:24 UTC). Dat verslag zegt zelf: lab
     "zelfde container, twee rondes per versie, mediaan van 5 runs", "de meetserver draaide met live data", en "De
     servermelding 'Expected the resume to render' … staat ook 11 keer in de serverlog van 16.4.6"
     ([advies](advies-next-16-5-0.md), regels 80 tot 84). Elf meldingen op zoeken en uitslapers: hetzelfde getal.
   - 16:12 UTC: Mijn reis deel 1 (taak 7, #264, laatste commit 16:31 UTC), "lab lokaal".
   - 23:11 UTC: Mijn reis deel 3 (#275, laatste commit 23:46 UTC), "oud en nieuw om en om": twee builds afwisselend
     in dezelfde map. Een server die nog draait en zijn chunk niet meer vindt, geeft precies "Failed to load chunk
     server/chunks/ssr/…".
3. **Waarom die meldingen in de echte log kwamen.** `onRequestError` (`web/src/instrumentation.ts`) stuurde elke
   serverfout naar `report_client_error` op de live database, tenzij `VRIJSTAAN_OFFLINE=1` ook bij het *starten*
   gezet was. Een lokale `next start` zonder die variabele (meting met live data) schreef dus in dezelfde `app_logs`
   als de site. Hetzelfde gold voor fouten uit de browser (`reportError` in `app/error.tsx`) bij e2e-runs en metingen
   op `localhost`.
4. **Waarschijnlijk mechanisme van de resume-melding** (niet los nagespeeld): een build met de snapshot (offline)
   en een server met live data maken een statische schil en een dynamisch deel die niet bij elkaar horen. React ziet
   dan op de plek van een Suspense-grens (`<sl>`) een ander element (`<sc>`) en rendert dat stuk opnieuw in de
   browser. Op Vercel bouwen en draaien schil en server altijd met dezelfde data.
5. **Productie zelf is schoon.** Op 10 december 06:05 UTC 24 verzoeken met curl en 14 volledige bezoeken met
   Playwright (start, zoeken, uitslapers, Mijn reis, Dichtbij, twee plekpagina's) op productie: alle 200, daarna 0
   nieuwe regels in `app_logs`.

## Na de doorzet van 9 december (21:48 UTC)

Zelfde query, `ts > '2026-12-09 21:48'`: **1 melding**, de chunkfout van 23:11 UTC hierboven (lokale meting van
Mijn reis deel 3). Geen enkele resume-melding sinds 9 december 12:33 UTC.

## Wat er veranderd is

- `web/src/lib/foutmelding.ts`: `serverOmgeving()` geeft `production` of `preview` alleen op een uitrol van Vercel
  (`VERCEL_ENV`) en nooit met `VRIJSTAAN_OFFLINE=1`; `isLokaleHost()` herkent localhost, 127.x, `::1` en 0.0.0.0.
- `onRequestError` meldt alleen nog met een omgeving, en zet `omgeving` in de context. Zo is een fout op een preview
  (acceptatie) van een fout op productie te onderscheiden: `context->>'omgeving'`.
- `reportError` (browser) meldt niets vanaf een lokaal adres.
- Test: `web/tests/foutmelding.test.ts`.

Gevolg: een lokale meting of e2e-run komt niet meer in `app_logs`. Fouten daar staan in de serverlog van die sessie,
zoals bij het advies over Next 16.5.0. Oude regels zonder `omgeving` zijn van vóór 10 december.

## Wat nog open is (apart van deze taak)

Bij de controle op productie gaf de **startpagina** bij elk bezoek in de browser React-fout #418 (hydratie: "server
rendered HTML didn't match the client"), op 390 en 1.440 px, met en zonder cookiekeuze, en ook op `/?x=1`. Zoeken,
uitslapers, Mijn reis, Dichtbij en de plekpagina's niet. Lokaal (offline build met `next start`, en `next dev` met
live data) komt hij niet voor. Die fout komt niet in `app_logs` (React herstelt hem zelf; `error.tsx` vangt hem niet)
en kan de LCP van de start raken, omdat React dan een deel opnieuw tekent. Nieuw in de backlog als taak 50.

## Oorzaak van #418 op de start (backlog 50, 10 december 2026)

Gevonden op productie, niet lokaal: met het Chrome-debugprotocol pauzeren op de uitzondering die React bij een
hydratiefout gooit (#519) en dan de fiber uitlezen. De fout zat in de tabbalk onderaan: de browser wilde bij de link
"Start" het actieve streepje (`span.bg-forest` in `nav` > `li[/]`) tekenen, de HTML van de server had het niet. In die
HTML heeft geen enkele link `aria-current="page"`, en de canonical van de start is `https://vrijstaan.nl/index`.

Verklaring: Vercel ververst de prerender van de start op de achtergrond onder de naam `/index`. `usePathname()` geeft
dan op de server `/index` en in de browser `/`. Lokaal (`next start`) heet de start gewoon `/`, daarom zag geen lokale
meting het. De preview van `acceptatie` had hetzelfde (canonical `/index`, #418 op 1.440 px). `/index` antwoordt op
productie ook met 200, dus Google kreeg via de canonical een tweede adres voor de start.

Fix: `sitePath()` (`web/src/lib/site-path.ts`) leest `/index` en `/index/` als `/` in de kop en de tabbalk, en de start
heeft een vaste canonical `/` in plaats van `./` uit de layout. Test: `web/tests/site-path.test.ts`. De voettekst en
de toast hangen niet van `/` af en zijn ongewijzigd. Controle na de doorzet: Playwright op `/` (390 en 1.440 px), 0 keer
#418, en de canonical zonder `/index`.

