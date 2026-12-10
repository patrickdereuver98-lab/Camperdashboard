# Onderzoek 10 december 2026: waar naartoe met de site

Donderdag-onderwerp uit het [rooster](README.md). Alle bronnen zijn op **10 december 2026** geraadpleegd, tenzij anders vermeld.
Wat ik niet kon controleren, staat onderaan onder "Niet gelukt of onbekend".

## Vraag

Waar kan VrijStaan na de lancering naartoe, met de vaste regels erbij (vertrektijd als kernfeit, geen tracking van derden,
geen advertenties of betaalde plaatsing, nooit data verzinnen)? Vier deelvragen:

1. Welke functies en keuzes van de concurrentie zijn nu de maatstaf?
2. Hoe groeien we zonder tracking van derden, en wat betekent dat voor SEO en AI-zoekresultaten?
3. Met wie kunnen we samenwerken (gemeenten, clubs)?
4. Wat zeggen de feiten over een verdienmodel, zonder iets te beloven?

## Bevindingen

### 1. De markt en de concurrent

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 1.1 | De markt waait niet mee. In het eerste halfjaar van 2026 werden 1.853 nieuwe campers geregistreerd, tegen 1.888 in dezelfde periode van 2025 (eigen berekening: ongeveer 2% minder). Nieuwe caravans: 4.805, 9,8% meer. In maart 2026 alleen waren er 325 nieuwe campers tegen 271 in maart 2025 (+20%). Eén uitschieter zegt dus weinig. | [BOVAG via ANP, 2 juli 2026](https://persportaal.anp.nl/artikel/c5fdc66e-08e7-402f-8cd3-de71650eaa19/caravan-zet-comeback-voort-in-eerste-halfjaar-); [BOVAG, maart 2026](https://mijn.bovag.nl/actueel/nieuws/meer-nieuwe-caravans-en-campers-verkocht-in-maart-2026) | 10 dec 2026 |
| 1.2 | Campercontact PRO+ kost "€ 19,99 per jaar" of "€ 4,99 p/maand" (maand tot maand opzegbaar). NKC-leden (lidmaatschap "€ 60 p/jaar") krijgen PRO+ gratis. In PRO+ zitten: reclamevrij zoeken, reviews en foto's, "meer dan 70 filters", offline in 44 landen, een reisplanner, "direct boeken bij ruim 400 locaties" en partnerkortingen (onder meer Goboony en Indie Campers). De pagina zegt niet precies wat in de gratis versie zit. | [Campercontact PRO+](https://www.campercontact.com/nl/content/pro), [functies](https://www.campercontact.com/nl/content/features-pro) | 10 dec 2026 |
| 1.3 | Eerder vastgelegd in [specs/README.md](../specs/README.md) (1 november 2026): park4night Premium ongeveer € 10 per jaar. Een nieuwe check bij een primaire bron lukte niet; Franse blogs noemen € 9,99 per jaar, maar dat zijn tweedehands bronnen. | [camp-car.fr](https://camp-car.fr/park4night-gratuit/) (tweedehands) | 10 dec 2026 |
| 1.4 | De NKC beveelt gemeenten aan hun camperlocatie te laten vermelden op campercontact.com, in de Campercontact-app, in de ACSI-gidsen, in TomTom en Garmin en "in diverse andere camperplaatsengidsen en apps". VrijStaan staat in zo'n rijtje niet; een gemeente die dit leest, kent ons niet. | [NKC e-book Camperplaatsen, 2026](https://www.nkc.nl/wp-content/uploads/2026/05/NKC-Campertips-Ebook-Camperplaatsen-DS_2026-v5.pdf) (pagina "Hoe weet een campergebruiker een locatie te vinden?") | 10 dec 2026 |

**Lezing:** de concurrent verkoopt dezelfde drie dingen achter een betaalmuur (filters, offline, reviews) en voegt reizen,
boeken en partnerkortingen toe. Het patroon uit de specs klopt nog. Wat ik niet vond: een vertrektijd-veld of een
prijs-met-toeslagen-veld in de beschrijving van PRO+. Dat is "niet genoemd op die pagina", geen bewijs dat het ontbreekt.

### 2. Groei en vindbaarheid zonder tracking van derden

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 2.1 | Google over doorway-pagina's: "Doorway abuse is when sites or pages are created to rank for specific, similar search queries." Eén van de voorbeelden: pagina's of domeinen "targeted at specific regions or cities that funnel users to one page". Scaled content abuse: "many pages are generated for the primary purpose of manipulating search rankings". Locatiepagina's zijn dus niet verboden, maar sjabloonpagina's die alleen de plaatsnaam wisselen en niets eigens bieden wel. | [Google Search Central: spam policies](https://developers.google.com/search/docs/essentials/spam-policies) | 10 dec 2026 |
| 2.2 | Voor AI-antwoorden in Google geldt: een pagina moet "indexed and eligible to be shown in Google Search with a snippet" zijn. Google zegt dat geen speciale markup of AI-bestand nodig is, ook geen llms.txt, en dat gestructureerde data niet vereist is. Advies: oorspronkelijke inhoud, juiste en actuele informatie, crawlbare pagina's, goede paginaervaring. (De pagina toonde geen datum van laatste wijziging.) | [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features) | 10 dec 2026 |
| 2.3 | Onderzoek van Pew (Verenigde Staten, 900 volwassenen, browsegegevens van maart 2025): bij bezoeken met een AI-samenvatting klikte men in 8% van de bezoeken op een gewone zoekresultaatlink, zonder samenvatting in 15%. Dit is Amerikaans en van 2025; hoe het in Nederland zit en of dit nu anders is, weet ik niet. | [Pew Research, 22 juli 2025](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/) | 10 dec 2026 |
| 2.4 | Cookies met weinig gevolgen voor de privacy, waaronder "analytische cookies met weinig gevolgen voor de privacy van bezoekers", vragen geen toestemming. Je moet bezoekers wel vertellen dat je cookies plaatst. Tracking-cookies vragen altijd toestemming. De pagina noemt geen precieze voorwaarden voor "weinig gevolgen". | [Ondernemersplein (RVO): gebruik van cookies](https://ondernemersplein.overheid.nl/gebruik-van-cookies-op-uw-website) | 10 dec 2026 |
| 2.5 | Wat de eigen site al heeft (uit de code, geen webbron): een sitemap met landingspagina's per provincie, per gebied en per vertrektijdsoort, alleen als er genoeg plekken zijn (`indexable()`/`MIN_PLACES`), en grijze plekken op noindex (`web/src/app/sitemap.ts`). Het [marketingplan](../marketing/plan.md) beschrijft Search Console, cookieloze `?bron=`-meting en een dagelijkse historie in `seo_daily`. Dat staat dus al klaar of gepland. | `web/src/app/sitemap.ts`, `docs/marketing/plan.md` | 10 dec 2026 |

**Lezing:** er is geen truc voor AI-zoekresultaten; Google zegt zelf dat gewone kwaliteit volstaat. De echte vraag is of de
landingspagina's elk iets eigens zeggen, anders raken we de doorway-regel. Hoeveel verkeer we nu uit Google halen, weet ik
niet: ik heb geen toegang tot onze Search Console.

### 3. Samenwerking

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 3.1 | Gemeenten missen cijfers. Ommen schrijft in zijn camperbeleid (in werking sinds 23 mei 2022): "ontbreken exacte tellingen van het camperen in Ommen"; het beleid steunt op NKC-cijfers, een inventarisatie van aanbieders en zeven gesprekken, en wil vraag en aanbod "over enkele jaren" opnieuw beoordelen. Dat is één gemeente in 2022, geen landelijk beeld. | [Camperbeleid Ommen (CVDR676953)](https://lokaleregelgeving.overheid.nl/CVDR676953/1) | 10 dec 2026 |
| 3.2 | Gemeenten verwijzen camperaars naar bestaande gidsen. Valkenburg aan de Geul (gemeenteblad 3 juni 2022) schrijft dat camperbezitters een overzicht van overnachtingslocaties kunnen opvragen op de Campercontact-site. | [Gemeenteblad 2022, 252600](https://zoek.officielebekendmakingen.nl/gmb-2022-252600.html) | 10 dec 2026 |
| 3.3 | Het NKC-e-book voor gemeenten bevat een tabel "Uitvoering en voorzieningen per camperlocatie, oktober 2025" met een rij **"Tijdstippen van vertrek en aankomst"** naast onder meer vlakheid, borden en toilet. In de tekstversie van de PDF zijn de vinkjes per categorie (Basic, Standaard, Luxe) niet leesbaar, dus ik kan niet zeggen voor welke categorie het een eis is. Dezelfde tabel noemt als kostenindicatie per overnachting (camper + 2 personen + toeristenbelasting) "Kostprijs" bij openbaar terrein en "Marktconform" bij particulier terrein. | [NKC e-book, 2026](https://www.nkc.nl/wp-content/uploads/2026/05/NKC-Campertips-Ebook-Camperplaatsen-DS_2026-v5.pdf) | 10 dec 2026 |
| 3.4 | Camperpunt, een Nederlandse belangenwebsite, voert campagne tegen onnodige camperverboden in APV's en vraagt gemeenten hun bepalingen te toetsen (persbericht 3 mei 2025). De bijbehorende site campervisie.eu zegt gemeenten en bedrijven te adviseren over camperplaatsen en vraagt zelf om adverteerders. Er staat geen databestand of dataprogramma op. | [Camperpunt-persbericht](https://camperpunt.nl/persbericht-geef-camperaars-de-ruimte-waar-zij-wettelijk-recht-op-hebben/), [campervisie.eu](https://www.campervisie.eu) | 10 dec 2026 |
| 3.5 | De specs hebben al een B2B-richting: eigenarenportaal, gemeentedashboard en VrijStaan Inside (nummer 83 in specs/README.md); de eerste stap is "een gratis pilot met één of twee gemeenten". Van dat plan zie ik geen bewijs dat een gemeente ervoor wil betalen. | [specs/README.md §4C en §6](../specs/README.md) | 10 dec 2026 |

**Lezing:** de NKC ziet vertrek- en aankomsttijden als normaal onderdeel van een goede camperlocatie en gemeenten werken
met ontbrekende tellingen. Dat is een aanleiding om gemeenten over onze controle op vertrektijd te vertellen. Het is geen
bewijs dat ze ons nodig hebben of ervoor betalen.

### 4. Verdienmodel

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 4.1 | Vercel-voorwaarden, sectie 4: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." De voorwaarden definiëren "commercial use" niet en geven geen voorbeelden; of een vrijwillige donatie als commercieel telt, weet ik dus niet. De docs-pagina over het Hobby-plan noemt de beperking niet; de pagina "fair use" is leeg op de voorbeelden. | [Vercel Terms](https://vercel.com/legal/terms), [Hobby plan](https://vercel.com/docs/plans/hobby) | 10 dec 2026 |
| 4.2 | Prijsankers in de markt: Campercontact PRO+ € 19,99 per jaar (zie 1.2); park4night ongeveer € 10 per jaar (zie 1.3). Het "Vriend van VrijStaan"-idee van ongeveer € 15 per jaar (specs) ligt ertussen. Dat zegt niets over de betalingsbereidheid. | zie 1.2 en 1.3 | 10 dec 2026 |
| 4.3 | De concurrent combineert abonnement met partnerkortingen en boeken bij 400+ locaties (1.2). Dat is een inkomstenbron die buiten de gids zelf valt; voor ons raakt dat de regel "volgorde is nooit te koop". | zie 1.2 | 10 dec 2026 |

**Lezing:** het enige harde feit is dat Vercel Hobby voor niet-commercieel gebruik is. Geld ophalen (ook via een
donatieknop) vraagt eerst een besluit over Vercel Pro, KvK en btw, zoals de specs al zeggen. Verder heb ik geen bewijs
over wat camperaars, gemeenten of verhuurders zouden betalen.

## Niet gelukt of onbekend

- Heiloo-raadsstuk "Campertoerisme, kansen en kaders" (5 december 2025) en de AP-pagina over cookies gaven een 403; ik heb niet geprobeerd dat te omzeilen. Wat daarin staat (onder meer een onderzoek onder 1.259 camperaars), heb ik dus niet gelezen.
- Een eerder gevonden totaal van 635.000 caravans en campers in Nederland kwam alleen uit een zoekresultaat en is niet bij de bron gecontroleerd; ik gebruik het niet.
- Het NKC-e-book noemt "210.000 campers" volgens RDW, maar zonder jaartal in de tekst die ik kon lezen. Ik gebruik het niet.
- Onze eigen cijfers (verkeer, klikken uit Google, installaties) heb ik niet; die staan in Search Console en `events`.
- Of Google IndexNow gebruikt: de documentatiepagina noemde dat niet; niet verder uitgezocht.
- Een eigen aanbod van Campercontact voor gemeenten vond ik niet (de pagina `/content/business` gaf een 404); dat betekent niet dat het niet bestaat.

## Wat dit voor ons betekent

Drie voorstellen. De planner kiest; hier is niets besloten of uitgevoerd.

1. **Landingspagina's toetsen aan de doorway-regel, vóór we er meer bij maken (S).**
   Bewijs: 2.1 (Google noemt pagina's gericht op steden of regio's die naar één plek doorverwijzen) en 2.5 (we hebben al
   `MIN_PLACES`). Voorstel: een eenmalige controle van de indexeerbare gebied- en vertrektijdspagina's op eigen inhoud
   per pagina (aantal plekken met bekende vertrektijd, prijsbereik, datum van de laatste controle) en de dunste op
   noindex of samengevoegd. Meten daarna met Search Console (al in het marketingplan). Doen we niet: llms.txt of
   AI-speciale opmaak (2.2).

2. **Een eenvoudige pagina "Voor gemeenten en ondernemers" met onze vertrektijd-controle, zonder prijs (S), en daarna
   een gratis pilot met één of twee gemeenten (M).**
   Bewijs: 3.1 (geen exacte tellingen), 3.3 (NKC vraagt om tijdstippen van vertrek en aankomst), 1.4 (we staan niet in het
   rijtje apps dat de NKC noemt). De pagina legt uit wat we tonen, hoe een gemeente of ondernemer een plek laat
   controleren en dat de volgorde niet te koop is. Eerst kijken of er reactie komt. Een mail aan gemeenten of de NKC is
   uitgaande communicatie: dat beslist Patrick, het staat hier niet als besluit. Onbekend: of gemeenten hier iets mee
   willen, laat staan voor betalen (3.5).

3. **Een besluitregel voor het verdienmodel opschrijven, nog niets bouwen (S).**
   Bewijs: 4.1 (Hobby is voor "personal or non-commercial use", commercieel is niet gedefinieerd) en 4.2 (prijsankers
   € 10 en € 19,99). Voorstel: in de specs één regel vastleggen: pas bij de eerste euro die binnenkomt (ook een
   donatie, tot Vercel anders zegt) eerst KvK, btw, Vercel Pro en juridische teksten regelen, zoals nummer 83 al zegt, en de
   uitgangspunten "volgorde nooit te koop" en "basis nooit premium" laten staan. Een "Vriend van VrijStaan"-prijs bepalen
   we niet op basis van concurrentieprijzen alleen: we hebben geen bewijs over betalingsbereidheid.
