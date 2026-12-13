# Sweep en e2e tegen de publieke site (13 december 2026)

> Bouwer 08:00, taak T2 (backlog 83, vervolg van 65; LANCERING 3.1 "alles groen op de publieke site, twee dagen achter
> elkaar"). Rustige instelling: twee workers, elke run één keer, alleen de specs die niet schrijven of inloggen. Alleen
> lezen op productie. Vorige keer: [12 december](sweep-productie-2026-12-12.md).

## Toegang

Vercel liet het testadres door: vóór de start gaven `/`, `/zoeken` en `/api/places` 200 met een browser-agent, en in geen
enkele run kwam `x-vercel-mitigated` terug. Er was dus geen 403 en niets voor P30 om nu op te lossen; de vraag blijft wel
open voor de dagelijkse runs vanaf 19 december.

## Runs

| Run (UTC) | Wat | Workers | Uitkomst |
|---|---|---|---|
| 08:05 tot 08:09 | alle specs behalve `@sweep` | 2 | 140 groen, 425 overgeslagen (sessiespecs en telefoon/computer), **9 rood in 5 bestanden**: dezelfde 9 als op 12 december |
| 08:12 | de 5 bestanden met de fixes hieronder | 2 | 31 groen, 1 overgeslagen, 2 rood (`bbox` op telefoon en computer: de echte fout, zie onder) |
| 08:15 tot 08:35 | `@sweep` (HTTP-sweep, canonical, juridisch, browser en axe per soort pagina) | 2 | 127 groen, 6 overgeslagen (HTML-tests alleen op de computer), 1 rood: de HTTP-sweep, 2.010 pagina's, waarvan 8 plekpagina's met 404 (zie onder). Door die rode regel draaide de linkcheck erna niet |

Lokaal (offline build, zoals CI) zijn de 5 aangepaste bestanden groen: 33 groen, 1 overgeslagen.

## De 9 rode regels, per oorzaak

Op 12 december leek de blokkade van Vercel de oorzaak. Dat was het niet: zonder blokkade kwamen precies dezelfde 9 terug.

| Bestand (regels) | Oorzaak | Soort | Wat er nu gebeurt |
|---|---|---|---|
| `home.spec.ts` (2), `bbox.spec.ts` (2, deels) | De test zocht `s-maxage=` in de header. Vercel gebruikt `s-maxage` zelf en haalt het weg; live staat er `public, max-age=300`, met `x-vercel-cache: HIT` en `age: 219`. De CDN-cache werkt dus | testfout | Nieuwe hulp `expectEdgeCache` in `e2e/fixtures.ts`: lokaal `s-maxage=`, tegen een echte site moet een tweede aanvraag uit de edge-cache komen (HIT of STALE) |
| `bbox.spec.ts` (2) | Na de header-fix bleef `bbox` rood: `/api/places?bbox=4.75,51.75,5.75,52.5` gaf 238 plekken, de volledige lijst en de database 275. Het antwoord was precies de momentopname van 9 december (0 verschil). De RPC `places_in_bbox` gaf als anon **code 57014 (statement timeout)**: `(jsonb_populate_record(...)).*` bouwt de rij één keer per kolom op (67 kolommen), gemeten 4.510 ms tegen een limiet van 3 s voor anon. Zo sinds R75 (8 december). De site zelf roept de bbox-variant niet aan; alleen de openbare API gaf oude plekken | **echte fout** | Migratie `20261213090000_bbox_een_keer_per_rij.sql` (een lus in plpgsql die elke rij één keer leest, op advies van de database-review; de eerste opzet met `cross join lateral` haalde 124 ms voor het vak) en herbouwtest `23_bbox_een_keer_per_rij`. Droog op live in een teruggedraaide transactie, als anon met de limiet van 3 s: testvak 275 plekken, heel Nederland 2.494 in 106 ms, 0 contactvelden. Live na de merge |
| `outbound.spec.ts` (2) | Live staat bij het Google-cijfer ook de link "Bekijk op Google Maps"; de test klikte die (achter het routevenster) in plaats van "Google Maps" in het venster. De fix van 12 december (eigen site niet blokkeren) was nodig, maar niet genoeg | testfout | De link wordt gezocht in het venster "Route openen", met exacte naam |
| `nearby.spec.ts` (2) | De test rekende op City Camping Utrecht (2,3 km van het testpunt, zonder stroom) uit de momentopname. Live staat die plek niet meer gepubliceerd, en is de dichtste plek (4,0 km) er een met stroom. Dan is er niets dichterbij om voor te stellen: het gedrag klopt | testfout (data) | De test kiest zelf een startpunt uit `/api/places`: een plek zonder stroom met de dichtste plek mét stroom op 1 tot 20 km |
| `ux-audit.spec.ts` (1, alleen telefoon) | `/zoeken?gratis=1&provincie=Zeeland` gaf live "0 plekken in Zeeland": er staat geen enkele gratis plek meer in Zeeland (momentopname: 1, Camperparkeerplaats Hansweert). Het lege scherm met een voorstel werkt | testfout (data) | Filter Stroom in plaats van gratis (live 260 in Zeeland, momentopname 233) |

## De rode regel uit de sweep

8 plekpagina's uit de sitemap gaven 404: `camping-vis-west-terschelling`, `campland-arcen-arcen`, `de-pindabult-nijverdal`,
`schreiershoek-dokkum`, `waterpark-langelille-langelille` en `-2` (67d, vannacht 02:08 UTC naar concept) en
`de-akker-ommeren` en `de-roerdomp-oost-west-en-middelbeers` (67e, 04:05 UTC, met slot). Een concept geeft terecht 404.
De sitemap die de sweep om 08:16 kreeg was nog die van vóór 02:08: Vercel gaf hem met `x-vercel-cache: STALE` en
vernieuwde hem pas na die aanvraag (om 08:35 stond `de-akker-ommeren` er niet meer in, `age` 1165 s). Dat is
stale-while-revalidate: de eerste bezoeker na een stille periode krijgt de vorige versie. **Testkwestie, geen fout op
de site.** Fix: tegen een echte site haalt de sweep een STALE-sitemap tot vijf keer opnieuw op, met 5 s pauze.

Niet herhaald (geen herhaling binnen een uur): de linkcheck en de 8 pagina's met de verse sitemap komen in de volgende
run, uiterlijk bij taak 14 op 19 december.

## Opgemerkt, niet opgelost

- **Een storing van de databron is onzichtbaar voor beheer.** `withFallbackSource` schrijft bij een 5xx alleen naar de
  console van Vercel; in `app_logs` stond niets over de bbox-time-outs van vijf dagen. Voorstel voor de backlog: een
  terugval op de momentopname ook in `app_logs` zetten (met een rem, zodat een storing de tabel niet vult).
- **Camperparkeerplaats Hansweert:** in de momentopname gratis (`priceEur` 0, bijgewerkt 26 oktober), live onbekend,
  zonder regel in `place_history` voor `price_eur`. Op de pagina van de gemeente gaf zoeken op gratis, kosten, tarief en €
  niets. Niet aangepast (geen bron);
  wel opvallend: `power` en `dump_station` wisselen sinds 19 november om en om tussen de website (ja) en OSM (nee).
- Alleen 4 gepubliceerde plekken in heel Nederland zijn gratis (`priceEur` 0): Noord-Brabant 1, Zuid-Holland 1,
  Overijssel 2. Filters en landingspagina's voor gratis plekken tonen dus bijna niets; dat is een data- en geen
  testvraag.
