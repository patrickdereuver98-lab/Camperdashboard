# R39 vindbaarheid: controle per punt (8 december 2026)

R39 uit [review november](../review-2026-11.md) noemt vijf punten (de bron "SEO-06 tot en met 15" staat niet in de
repo; de vijf clausules van R39 zijn de maatstaf). Elk punt is nagelopen in de code en, waar het kon, op een
offline build (`VRIJSTAAN_OFFLINE=1 npm run build`, `next start`).

| Punt | Uitkomst | Bewijs |
|---|---|---|
| Onbekende slug zonder expliciete `noindex` | Af | Plek, provincie en plaats geven `robots: { index: false }` in `generateMetadata` (`plek/[slug]/page.tsx:49`, `camperplaatsen/[provincie]/page.tsx:36`, `[plaats]/page.tsx:64`). Gemeten: `/plek/bestaat-niet-xyz` heeft `<meta name="robots" content="noindex">` en titel "Plek niet gevonden". De HTTP-status blijft 200 door streaming (zachte 404, [README 49](../specs/README.md)); met `noindex` geen probleem, status 404 vergt een eigen besluit |
| `lastmod` = leesdatum | Af | `sitemap.ts` gebruikt `getLastUpdate()` voor lijsten en `lastModifiedOf(p)` per plek (jongste van wijziging, websitecontrole, vertrekcontrole); tekstpagina's hebben geen `lastmod`. Gemeten: `lastmod` 2026-10-31 in `/sitemap.xml`, niet de datum van vandaag. Test `lastModifiedOf` in `tests/seo-vindbaarheid.test.ts` |
| Titels te lang, zonder vertrektijd | Af | `placeTitle` en `fitTitle` houden de titel binnen `TITLE_MAX` (60) met merknaam, zetten het vertrekfeit erin bij "zonder vertrektijd" en de prijs alleen als die past (`seo-pages.ts:252-295`). Tests `fitTitle` en `placeTitle` |
| Geen `WebSite`-schema | Af | `siteLd` (`seo-pages.ts:207`) staat via `(site)/layout.tsx` op elke publieke pagina. Gemeten op `/`: `"@type":"WebSite"` met `publisher` naar de Organization. Test `siteLd` |
| Foto's van derden in JSON-LD | Af | `ldImages` (`seo-pages.ts:304`) laat alleen eigen uploads en foto's met toestemming door, anders de deelafbeelding; gebruikt op `plek/[slug]/page.tsx:122`. Test `ldImages` |

Open, geen taak voor de bouwer: de zachte 404 (README 49) en de datum in de sitemap die pas klopt als de pipeline
`verified_at` en `departure_checked_at` vult.
