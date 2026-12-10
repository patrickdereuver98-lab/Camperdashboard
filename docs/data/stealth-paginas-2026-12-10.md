# Stealth-lezer: welke pagina's mist hij? (backlog 53, 10 december 2026)

Vervolg op [herlees-portie 2](herlees-portie-2-2026-12-10.md), groep 2: bij drie gepubliceerde plekken staat de
vertrekzin op de site, maar niet in de tekst die de stealth-lezer op 10 december bewaarde (`private.page_texts`,
de regels `### <adres>` per pagina). Parser 50 lost dit niet op ([droge proef](droge-proef-parser-50-2026-12-10.md)):
de zin wordt niet gelezen, dus valt er niets uit te lezen.

## Werkwijze

1. Per plek de gelezen pagina's uit `private.page_texts` (live, 10 december).
2. De startpagina met JavaScript opgehaald (Playwright, zoals Scrapling hem ziet) en `stealthPlan` erop gedraaid: de
   keuze kwam overeen met wat er bewaard is.
3. Met `curl` de hele site (of de sitemap) doorzocht naar de vertrekzin.
4. Na de fix dezelfde naspeling, en de gekozen pagina's door `extract` gehaald.

## Per site

| Plek | Gelezen op 10 december | Vertrekzin staat op | Waarom gemist |
|---|---|---|---|
| Boscamping Appelscha | `/`, `/accommodaties`, `/accommodaties/camping/camperplaats`, `/faciliteiten`, `/laatste-informatie-groepsaccommodatie-…` (+ pdf) | `/camperplaats-appelscha`, `/camping-appelscha`, `/laatste-informatie-boscamping-appelscha` | Het menu (30 links, alleen na JavaScript) heeft geen huisregels, FAQ of aankomst en vertrek, maar wel 5 herkende pagina's; daardoor vroeg de lezer de sitemap niet op. De pagina's met de zin staan alleen in de sitemap. De gewone scraper zag geen menu (JavaScript), las de sitemap en vond de zin wél |
| Mini-Camping Victoria (Middelburg) | `/`, `/camping-tarieven/`, `/camping/`, `/stalling/`, `/de/` | `/algemene-voorwaarden/` (artikel 3, "Aankomst en Vertrek") | Kleine site (8 links): na de ene herkende pagina komen de eigen pagina's in menuvolgorde, en de lezer leest er 5. De voorwaarden waren de zesde. De gewone scraper leest tot 10 pagina's en had hem wel |
| Minicamping De Stamhoeve (Haaren) | `/`, `/faciliteiten/` | `/veelgestelde-vragen/` | Te weinig herkende links, dus de sitemap werd wel gevraagd. Maar `robots.txt` noemt `sitemap_index.xml` (Yoast) en de lezer haalde alleen die index op, niet `page-sitemap.xml` eronder: een index levert zelf geen pagina's |

## Fix

- **Lezer** (`tools/stealth-lezer/lezer.py`, `fetch_sitemaps`): bij een sitemap-index ook de onderliggende sitemaps,
  die met pagina's eerst, hoogstens 4 verzoeken per site (zoals `sitemapPages` in de gewone scraper). `/sitemap.xml`
  alleen als `robots.txt` niets bruikbaars gaf: meestal is het dezelfde index, en elk verzoek kost 5 seconden
  wachttijd.
- **Pipeline** (`stealth.ts`, `stealthPlan`): de sitemap ook vragen als er geen sterke pagina tussen de keuze zit
  (aankomst en vertrek, huisregels, reglement, FAQ; bij focus ook voorwaarden). Dan rankt hij menu en sitemap samen,
  zoals de gewone scraper doet als hij de sitemap gebruikt.
- **Pipeline** (`stealth.ts`): bij de eigen pagina's van een kleine site gaan algemene voorwaarden voor de rest.
- `pages.ts` (de gewone scraper): alleen `safePath`. Een link met een kapotte %-reeks ("/vertrek%zz") liet `rankLinks`
  en `deeperLinks` een fout gooien en daarmee de hele plek mislukken; nu telt het ruwe pad (gevonden in de review).
  De keuze van pagina's van de gewone scraper verandert verder niet.
- Lezer: sitemaps uit een index alleen van dezelfde site (geen CDN, geen `ftp:`), elke sitemap hoogstens 1 MB naar
  de pipeline.

## Uitkomst van de naspeling

Startpagina's met JavaScript, sitemaps via `fetch_sitemaps`, daarna `extract` op de gekozen pagina's:

| Plek | Nieuwe keuze (eerste laag) | `extract` | Live (`checkout_until`, `checkin_from`) |
|---|---|---|---|
| Boscamping Appelscha | `/campers-inchecken`, `/accommodaties`, `/zoek-en-boek/boeken`, `/zoek-en-boek/boeken/algemene-voorwaarden`, `/camperplaats-appelscha` | vertrek vast, tot 11:30 ("verlaten de plek om 11:30 uur") | 11:30, leeg |
| Mini-Camping Victoria | `/camping-tarieven/`, `/de/campingpreise/`, `/algemene-voorwaarden/`, `/camping/`, `/stalling/` | vertrek vast, tot 11:00, inchecken vanaf 14:00 | 11:00, leeg |
| De Stamhoeve | `/veelgestelde-vragen/`, `/tarieven/`, `/faciliteiten/`, `/contact/` | vertrek vast, tot 12:00, aankomst vanaf 13:00 | 12:00, leeg |

De vertrektijd is bij alle drie gelijk aan de live waarde: na de volgende stealth-lezing maakt de pipeline hier geen
wis-voorstel meer. De aankomsttijd (De Stamhoeve 13:00, Victoria 14:00) staat live nog leeg en komt er dan bij.

## Wat kost het?

Van de 1.817 stealth-lezingen in `private.page_texts` hebben er **1.488** (82%) geen sterke pagina tussen de gelezen
adressen. Die vragen voortaan ook de sitemap op, voor zover ze dat nog niet deden (bij te weinig herkende links deden
ze het al). Steekproef van 30 daarvan (gepubliceerd, vaste volgorde op `md5(id)`), alleen de sitemaps opgehaald:

- 21 van 30 hebben een sitemap met pagina's; gemiddeld **2,1 sitemap-verzoeken** per site (62 in totaal).
- **3 van 30 (10%)** hebben in de sitemap een sterke pagina die de lezer niet las: hartjegroen.com
  (`/veelgestelde-vragen/`), heerlijkplekkie.nl (`/huisregels`) en gorishoeksehoeve.nl (`/veelgestelde-vragen/`).

Met 5 seconden wachttijd per verzoek per host is dat gemiddeld zo'n 10 seconden extra per site zonder sterke pagina.
Tegenover: naar schatting 1 op de 10 van die sites krijgt de pagina waar de vertrektijd meestal staat erbij.

## Risico's

- Andere pagina's lezen kan een veld laten verdwijnen dat op een niet meer gekozen pagina stond. Prijs, seizoen,
  "open hele jaar" en de vertrekregel worden sinds 3 december nooit stil gewist (migratie
  `20261203100000_kernfeit_niet_stil_wissen`): dat wordt een voorstel in de Triage Inbox. Daardoor valt geen plek
  van gepubliceerd naar concept door deze wijziging (trigger `places_before_write`).
- Bij het samen ranken van menu en sitemap wint binnen een soort het kortste adres; een oude pagina in de sitemap
  ("/tarieven-2024") kan dan een menupagina verdringen. Dat doet de gewone scraper al zo bij een site zonder menu.
- Een droge proef over alle 1.817 sites kan niet zonder de browser-lezer: de eerste stealth-runs na de uitrol zijn
  de meting (aantal wis-voorstellen en nieuwe vertrekregels in de inbox, `health()`).

## Volgorde live

1. `pipeline` uitrollen (orchestrator, `web/scripts/deploy-pipeline.sh`): `stealthPlan` vraagt vaker om de sitemap.
   Met de oude lezer haalt die dan alleen de index op (geen schade, alleen minder winst).
2. De lezer draait vanaf `main` (workflow `stealth-lezer.yml`): na de doorzet van `acceptatie` naar `main` volgt hij
   ook de onderliggende sitemaps. Beide kanten werken los van elkaar; de volgorde maakt niet uit.
