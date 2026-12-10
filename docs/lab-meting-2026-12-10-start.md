# Lab-meting van 10 december 2026: de start, LCP onder 2,5 s

T5 uit de to-do van 10 december (backlog 38, LANCERING 2.3 en 3.3). De start was de traagste pagina op productie:
3,7 tot 3,9 s, LCP-element de foto van de eerste bestemmingstegel (Gelderland).

Opzet: `web/scripts/lab-meting.mjs` zoals op [9 december](lab-meting-2026-12-09.md) en
[10 december](lab-meting-2026-12-10-productie.md): Chromium, 390 × 844 px, CPU 4× trager, 1,6 Mbit/s en 150 ms, 4 s na
`load`, mediaan van **5** runs (was 3; de spreiding op de start is groot). Lokaal is een offline build met
`next start` in deze cloud-container; de foto's komen in beide gevallen van `wsrv.nl`.

## Wat de foto ophield

Netwerkverloop van `/` op productie, zelfde rem (per verzoek begin en einde in ms, CDP `Network.*`), twee runs:

| Verzoek | Run 1 | Run 2 |
|---|---|---|
| HTML (20 kB) | 0 tot 595 | 0 tot 577 |
| Gelderland, eerste tegel, `fetchPriority="high"` (57 kB) | 552 tot **3.699** | 553 tot **3.838** |
| Noord-Brabant, tweede tegel, `fetchPriority="high"` (57 kB) | 553 tot 3.727 | 554 tot 3.846 |
| 8 foto's met `loading="lazy"` (4 kleine tegels, 4 uitgelichte kaarten; samen ±330 kB) | vanaf 1.172, klaar 3.263 tot 3.843 | vanaf 1.049, klaar 3.202 tot 3.867 |
| LCP (foto Gelderland) | 3.720 | 3.856 |

1. **De 8 lazy-foto's laden toch meteen.** Chrome haalt `loading="lazy"`-foto's op die tot ±1.250 px onder het scherm
   staan. De kleine tegels staan op 949 px, de uitgelichte kaarten op 1.431 px (scherm 844 px hoog). Ze beginnen zodra
   de opmaak er is (±1,1 s) en delen vanaf dan de lijn.
2. **Voorrang helpt hier niet.** De foto met `fetchPriority="high"` is pas klaar als de lazy-foto's ook klaar zijn: op
   1,6 Mbit/s deelt alles wat tegelijk loopt de lijn.
3. **De tweede tegel staat op de telefoon grotendeels onder de vouw** (795 tot 937 px, 49 px in beeld), maar had ook
   voorrang en kostte nog eens 57 kB.
4. **De foto is groter dan het vak.** De tegel is op de telefoon 356 × 142 px; `wsrv.nl` leverde 640 × 416 px, waarvan
   object-cover twee derde wegsnijdt.

## Wat de wijziging doet

1. **Eén foto met voorrang.** Alleen de eerste bestemmingstegel heeft `eager` en `fetchPriority="high"` (was de eerste
   twee).
2. **De rest wacht tot de pagina staat** (`DeferPhotos`, `web/src/lib/photo-gate.ts`). Foto's binnen `DeferPhotos`
   tekenen eerst een rustig leeg vlak en laden na `load` (dan is de foto met voorrang binnen) en een rustig moment,
   hoogstens 5 s (`lib/after-load.ts`, dezelfde regel als de sleepcode van Mijn reis). Op de start: de tegels 2 tot en
   met 6 en de uitgelichte kaarten. Een foto met `eager` wacht nooit.
3. **Uitsnede op maat voor de telefoon.** De twee grote tegels vragen op de telefoon 720 × 288 px aan (`&h=288`,
   `photoProxy` in `lib/photos.ts`): 36 kB in plaats van 57 kB voor Gelderland, en breder dan voorheen.
4. **Veilige terugval.** Een nieuwe URL staat nog niet in de cache van `wsrv.nl`. Bij Overijssel bleek de bron-site niet
   meer te antwoorden: de uitsnede gaf 404 ("The requested URL timed out"), terwijl de oude 640-versie uit de cache wel
   kwam. `PlacePhoto` valt nu bij een mislukte telefoonversie eerst terug op de gewone versie en pas daarna op het
   origineel. Dat geldt ook voor de bestaande telefoonversies in de zoeklijst en de galerij.

## Lokaal (offline build, deze container), vóór → na, mediaan van 5

| Stand | Vóór (ms) | Alleen 1 en 2 (ms) | Na, met uitsnede (ms) | LCP-element | CLS | axe |
|---|---|---|---|---|---|---|
| Terugkerend | 2.096 | 1.888 | **1.464** | foto | 0,000 | 0 |
| Eerste bezoek | 2.280 | 1.880 | **1.412** | foto | 0,000 | 0 |

TBT vóór 283 en 276 ms, na 264 en 265 ms. De "vóór"-kolom is lager dan op 9 december (3.452 en 3.420 ms): tussendoor ging
het blok "Hoe wil je staan?" van de start (#283) en kwam Next 16.5.0, en het lokale netwerkverloop wijkt af van
productie (de lazy-foto's kwamen hier later binnen). Daarom staat hierboven ook het verloop op productie.

Productie, vóór de wijziging, 10 december ±10:20 UTC, 5 runs: terugkerend 3.916 ms, eerste bezoek 3.892 ms (foto).

## Wat dit wel en niet zegt

- **Lokaal haalt de start de lat** (1,4 tot 1,5 s), met CLS 0 en axe 0 in beide standen.
- **Productie is pas na de doorzet te meten.** Op productie ging de foto ±3,1 s over 57 kB omdat de lazy-foto's
   meeliepen; die lopen nu pas na `load`. Verwachting: onder 2,5 s, maar dat is een verwachting. Meten na de doorzet:
   `node web/scripts/lab-meting.mjs https://camperdashboard.vercel.app 5 --paginas=/` en met `--eerste-bezoek`.
- **Gevolg voor de bezoeker.** Op een trage verbinding komen de tegels 2 tot en met 6 en de uitgelichte foto's iets
   later (na de eerste foto in plaats van tegelijk). Zonder JavaScript blijven die vlakken leeg; de tegels en kaarten
   zelf (naam, aantal, link) staan wel in de HTML.
- De eerste bezoeker na de uitrol laat `wsrv.nl` de uitsnede maken; daarna staat hij in de cache.
- React-fout #418 op de start (backlog 50) is niet aangeraakt.
