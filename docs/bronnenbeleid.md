# Bronnenbeleid: hoe VrijStaan gegevens verzamelt

> Vastgesteld 18 oktober 2026 (dataplan Fase 0, taak W0.2), bijgewerkt 25 oktober 2026 (stealth-lezer, §3a: beveiliging omzeilen mag) en 21 november 2026 (§3c: Google-reviews via de Places API). Geldt voor elke sessie, agent en workflow die gegevens
> over plekken ophaalt. Bij twijfel: niet doen en het op het [samenwerkingsbord](samenwerking.md) zetten.

We verzamelen **feiten** uit openbare bronnen en bewaren bij elk feit de bron, de datum en een letterlijk citaat.
We slaan geen teksten, databanken of persoonsgegevens van anderen op. De vaste regel van het project blijft leidend:
nooit data verzinnen, onbekend blijft leeg.

## 1. Wat wel en wat niet

| Onderwerp | Wel | Niet |
|---|---|---|
| Feiten (vertrekregel, tijden, prijs, voorzieningen, coördinaten) | Overnemen als claim met bron, datum en letterlijk citaat | Hele pagina's, beschrijvingen of foto's kopiëren |
| Directories (Campercontact, park4night, ACSI, ANWB e.d.) | Losse pagina's lezen als aanwijzing en tweede mening | Lijsten in bulk overnemen (Databankenwet); hun teksten of foto's gebruiken |
| Fora en reviews | Openbare pagina's lezen; het feit met datum en een postnummer of review-id als `mention_ref` | Reviewteksten (buiten het korte citaat), gebruikersnamen of profielen opslaan |
| Google | Openbare Google Maps-pagina's lezen met de stealth-lezer (§3a) voor feiten; de reviews die de Places API teruggeeft, intern (§3c); de Places API (sleutel `GOOGLE_PLACES_API_KEY` als GitHub-secret, W4.4) alleen voor `place_id` (onbeperkt bewaard), cijfer, aantal en bedrijfsstatus in `place_google`, met datum van de check en na 30 dagen vernieuwd of niet meer getoond (README 141) | Namen of profielen van reviewers opslaan; Google-reviews op de site tonen; het cijfer met ons eigen cijfer mengen |
| Facebook, Instagram en andere pagina's achter een inlog | Openbare pagina's die zonder inlog te zien zijn (stealth-lezer); groepen alleen met toestemming van de beheerders | Inloggen, accounts aanmaken of inlogmuren omzeilen; groepen leegtrekken |
| Beveiliging van sites | De stealth-lezer (§3a) mag alle botbeveiliging omzeilen: Cloudflare, captcha's, 403, `robots.txt`, browser-vermomming en wisselende proxy's | Inlog- en betaalmuren omzeilen; een site overbelasten; doorgaan als de eigenaar vraagt te stoppen |
| Eigenaren | Bevestiging via de site (link op de plekpagina, Doe mee). Sinds 2 november 2026 ook een automatische mail vanuit VrijStaan naar het openbare adres van de plek, met afmeldlink (README 135) | Bellen. Mailen aan privéadressen (gmail e.d.), twee keer dezelfde eigenaar mailen, doorgaan na afmelden, een bounce of een klacht |

## 2. Tiers en wanneer een feit telt

Elke bron heeft een tier in `bron.sources`. De beslisregel (`bron.decisions`) gebruikt alleen vermeldingen van de
laatste 24 maanden.

| Tier | Bron | Wanneer telt een feit |
|---|---|---|
| 1 | Open data en overheid (OSM, PDOK, gemeente- en provinciesites) | Eén bron is genoeg |
| 2 | Eigen website van de plek (domein gelijk aan `places.website`) en de eigenaar zelf | Eén bron is genoeg |
| 3 | Directories | Twee losse vermeldingen met dezelfde waarde |
| 4 | Fora en openbare community | Twee losse vermeldingen met dezelfde waarde |
| 5 | Reviews | Twee losse vermeldingen met dezelfde waarde |

- **Twee losse vermeldingen** (besluit 18 oktober 2026): twee verschillende reviews, posts of sites, elk met een
  eigen citaat. Twee reviews op één pagina tellen als twee als ze elk een eigen `mention_ref` én een ander citaat
  hebben; dezelfde pagina onder een ander adres telt één keer.
- **Het citaat onderbouwt de waarde:** minstens 15 tekens, en bij tijden, bedragen en aantallen staat het getal in
  het citaat zelf.
- **Datum verplicht bij fora en reviews:** zonder `observed_on` (of een datum van de pagina) wordt de claim geweigerd,
  zodat een oude post niet als nieuw telt.
- **De eigen site van plek A zegt niets over plek B:** claims uit een eigen-site-document gelden alleen voor die plek.
- **Tegenspraak:** zegt een nieuwere vermelding iets anders, dan wordt het een conflict en beslist een mens.
- **Controle:** steunt een besluit alleen op tekst die een sessie zelf instuurde (`tekst_insturen`), dan kijkt een mens
  mee. Pagina's die de server zelf ophaalt, zijn tegen de echte pagina gecontroleerd.
- **Een sessie kan zichzelf geen tier 1 of 2 geven.** Een onbekend domein krijgt de tier van het soort dat de sessie
  opgeeft (3, 4 of 5). Ook een domein met "gemeente" in de naam wordt niet automatisch tier 1, want iedereen kan zo'n
  domein registreren; de server zet er een notitie bij en een mens zet echte overheidsdomeinen in `bron.sources` op
  `kind = 'overheid'`, tier 1. Tier 2 krijgt alleen het domein (bij Facebook, Wix en dergelijke: het pad) uit
  `places.website` van de opgegeven plek.
- **De vertrekregel blijft het kernfeit.** De bevestiging op de site (`departure_check`) blijft bij beheer en de
  eigenaar; claims maken kandidaten, geen bevestiging.

## 3. Tempo en techniek

- User-agent: `VrijStaanBot/1.0 (+https://vrijstaan.nl/bot; camperplaatsengids)`, dezelfde als de pipeline.
- Wachttijd per host uit `bron.sources.min_delay_s`: 5 s voor eigen sites, 15 s voor directories, 20 s voor fora.
  De MCP-server dwingt dit af (`bron_fetch_slot`).
- `robots.txt` volgens RFC 9309: de groep voor VrijStaanBot gaat voor, anders `*`. Is robots.txt onbereikbaar (5xx),
  dan wachten we. Sluit een site alle bots uit, dan gaat de bron op geblokkeerd (bij een subdomein
  alleen dat subdomein).
- Alleen openbare http(s)-adressen; geen IP-adressen of interne namen, en de hostnaam moet via DNS naar een openbaar
  adres wijzen. Een doorverwijzing naar een andere site volgt de server niet: die site heeft een eigen bron, tier,
  `robots.txt` en wachttijd.
- Dit hoofdstuk geldt voor de gewone lezer (pipeline, `bronnen-mcp`). Bij 403 of een captcha stopt die en zet de
  pagina klaar voor de stealth-lezer (§3a), die zijn eigen regels heeft. Bij 429 of een inlogmuur: stoppen en de bron melden met `bron_blokkeren`. Openzetten doet een mens.
- Opgehaalde tekst blijft 30 dagen staan; daarna bewaren we alleen de citaten (`bron.prune`, cron `bron-opschonen`).

## 3a. Stealth-lezer (besluit eigenaar, 25 oktober 2026)

De eigenaar heeft besloten dat we [Scrapling](https://github.com/D4Vinci/Scrapling) gebruiken waar het sterk in is:
beveiliging omzeilen en zoveel mogelijk openbare bronnen lezen. De stealth-lezer mag:

- **Alle botbeveiliging omzeilen:** Cloudflare en vergelijkbare diensten, captcha's, een 403, en zich met een echte
  browser als gewone bezoeker voordoen (browser-user-agent en vingerafdruk).
- **`robots.txt` negeren.** We lezen het wel en leggen vast wat erin staat, zodat we later kunnen zien welke sites
  ons niet wilden.
- **Wisselende proxy's gebruiken** als een site ons IP blokkeert.
- **Alles zoeken wat openbaar is:** eigen sites, gemeenten, directories, fora, reviewsites, openbare Google
  Maps-pagina's en openbare Facebook- en Instagram-pagina's die zonder inlog te zien zijn.
- **Als eerste lezer werken** waar de gewone lezer weinig oplevert, niet alleen als tweede poging.

Wat blijft, omdat het een wettelijke grens is of andere sites schaadt (niet aan de eigenaar om weg te strepen):

- **Geen inlog- of betaalmuren omzeilen**, geen accounts aanmaken, geen wachtwoorden of sessies van anderen. Een
  afgeschermd systeem binnendringen is computervredebreuk (art. 138ab Sr).
- **Geen databank in bulk overnemen** (Databankenwet): van een directory lezen we losse pagina's voor losse feiten,
  we kopiëren hun lijst niet. Teksten en foto's van anderen nemen we niet over.
- **Geen persoonsgegevens opslaan** (AVG): geen namen, profielen of reviewteksten buiten het korte citaat. Uitzondering: Google-reviews via de Places API (§3c).
- **Niemand overbelasten:** hoogstens één verzoek per 5 seconden per host en 7 pagina's per site per ronde. Bij 429
  of een trage site gaan we langzamer, niet sneller.
- **Stoppen als een eigenaar of site daarom vraagt** (mail, klacht, juridische brief): de bron gaat op geblokkeerd
  voor elke lezer en de coördinator legt het voor aan de eigenaar.
- **Wat we bewaren verandert niet:** feiten met bron, datum en letterlijk citaat; 30 dagen bewaartermijn.
- **Herkenbaar in de gegevens:** wat de stealth-lezer op de eigen site van een plek vond, staat in
  `places.sources.stealth`, zodat we het kunnen terugvinden en wissen. Voor de bronnenlaag (andere bronnen dan de
  eigen site) volgt `fetched_by = 'stealth'` op de documenten.

Risico, bewust geaccepteerd door de eigenaar: sites kunnen ons blokkeren, een klacht of sommatie sturen, en de
voorwaarden van sites (Google, Meta, directories) verbieden dit vaak, wat tot een claim kan leiden. VrijStaan
verschijnt dan als bron van het verkeer, ook al gebruikt de lezer een browser-user-agent.

## 3b. AI-lezer (besluit Patrick, 20 november 2026, README 140)

Een taalmodel (Gemini) leest dezelfde tekst als de lezer een tweede keer. Het is geen nieuwe bron: het leest alleen wat
de pipeline of de stealth-lezer van de eigen site al ophaalde, en de regels van §1 en §3a gelden ongewijzigd.

- Naar het model gaat alleen de ingekorte tekst van de site (regels over vertrek, aankomst, prijs, maten, verblijf),
  zonder persoonsgegevens van bezoekers.
- Het model schrijft niets. Elk feit heeft een letterlijk citaat van minstens 15 tekens op één regel, met het getal of
  de tijd erin; `pipeline/ai.ts` controleert dat, en ook het onderwerp (geen verhuur, receptie of toeslag). Wat
  overblijft, is een voorstel in de Triage Inbox. Beheer beslist.
- Per 24 uur telt alleen als de eigen extractor het in dezelfde zin ook leest; vrij vertrek zonder die bevestiging
  alleen bij een letterlijke zin als "geen vaste vertrektijd".
- Een door een mens bevestigde vertrekregel krijgt geen AI-voorstel; een afgewezen voorstel komt niet terug.
- **Ronde 26 november 2026:** vrij vertrek telt ook bij "geen aankomst- of vertrektijden" en varianten met
  "verplichte", "precieze", "strakke" of "speciale"; niet bij "soepel", "in overleg" of "flexibel". Een vaste tijd wordt
  alleen afgewezen als verhuur wanneer het zinsdeel met die tijd over verhuur gaat ("Vertrek vóór 11.30 uur, de chalets
  voor 10.00 uur" geeft 11:30). "11 a.m." telt als 11:00. Opgeslagen lezingen zijn met `scripts/ai-recheck.ts` opnieuw
  beoordeeld, zonder nieuwe modelaanroep.

## 3c. Google-reviews via de Places API (besluit Patrick, 21 november 2026, README 141)

De eigenaar heeft besloten dat we de reviews die de Places API per plek teruggeeft (hoogstens vijf) ophalen en bewaren,
om onze eigen gegevens ermee te scannen en te vergelijken (vertrektijd, prijs, gesloten of verhuisd).

- **Wat we bewaren:** de review-verwijzing van Google, het cijfer van 1 tot 5, de tekst, de taal en de datum, in
  `private.place_google_reviews`. De job `scripts/google-ratings.mjs` (workflow `google-cijfers`) schrijft.
- **Wat we niet bewaren:** de naam of het profiel van de schrijver. We vragen die velden niet op (veldmasker zonder
  `authorAttribution`).
- **Alleen intern:** de tabel staat in het private schema, zonder leesrechten voor bezoekers en ingelogde gebruikers.
  De reviewteksten komen nooit op de site. Een feit dat eruit voortkomt, volgt de gewone regels van §2: tier 5, twee
  losse vermeldingen met een eigen citaat en datum, en beheer beslist (Triage Inbox).
- **Analyse (review-lezer, `pipeline/review-lezer.ts`):** Gemini leest elke review die over vertrek, prijs, maten of
  sluiting gaat apart en levert per feit een letterlijk citaat van minstens 15 tekens. Dezelfde controles als de
  AI-lezer (§3b) gelden: citaat letterlijk in de review, getal of tijd in het citaat, onderwerp camperplaats. Daarna
  geldt tier 5 (§2): alleen als minstens twee verschillende reviews dezelfde waarde onderbouwen komt er een voorstel in
  de Triage Inbox (bron `google-review`); zegt een andere review iets anders over hetzelfde veld, dan geen voorstel.
  Een door een mens bevestigde vertrekregel krijgt geen voorstel, een afgewezen voorstel komt niet terug. Beheer beslist.
  Het model schrijft nooit zelf in `places`. Reviews worden niet herschreven of op de site getoond.
- **Alle velden (besluit Patrick, 22 november 2026):** naast cijfer en reviews halen we alle velden op die de Places API
  geeft (adres, website, telefoon, openingstijden, type, bedrijfsstatus, voorzieningen zoals honden, toilet, betaalopties en
  parkeren), alleen intern in `private.place_google_details`, zonder foto's, zonder namen van schrijvers en zonder de
  samenvattingen die Google zelf met een model schrijft. Op de site komen alleen cijfer, aantal en een voorbehoud
  (`lib/google-quality.ts`). Wat Google zegt over een plek is een aanwijzing voor Beheer en een vergelijking met onze
  gegevens, geen feit: het gaat nooit zonder controle in `places`.
- **Kwaliteit van het cijfer (`lib/google-quality.ts`):** het cijfer staat alleen op de site als Google de plek als
  kampeerplek ziet (type `campground` of `rv_park`) en niet vooral als hotel, manege of restaurant, bij minstens 3 reviews
  en een nieuwste review van minder dan 2 jaar oud. Weinig reviews of vooral oudere reviews krijgen een voorbehoud onder het
  cijfer. Reviews voor de review-lezer tellen alleen als ze van de laatste 24 maanden zijn (§2).
- **Ontdekken (`scripts/google-discover.mjs`):** zoeken op "camperplaats" en "camping" per cel van ongeveer 13 bij 14 km en
  vergelijken met al onze plekken (ook concepten en verborgen plekken; binnen 250 m, of binnen 1 km met dezelfde
  eigennaam). Wat Google kent en wij niet staat in `private.google_found` als aanwijzing voor Beheer. Het wordt geen plek
  zonder controle op de eigen website of een andere bron van tier 1 of 2. Een straat of gebied bij Google (type `route`,
  `locality`) telt nooit.
- **Aanvullen en kandidaten (besluit Patrick, 22 november 2026):** wat Google weet gaat als voorstel naar de Triage Inbox
  (bron `google-api`, `public.google_aanvullen()`): website, telefoon en toilet alleen als wij het niet weten, honden ook als
  Google iets anders zegt. Plekken die Google kent en wij niet (kampeertype, in bedrijf) worden kandidaten voor Beheer
  (`discovery_candidates`, bron `google`, `public.google_kandidaten()`), met de website als die er is, zodat de scraper en de
  AI-lezer ze kunnen lezen. Een plek alleen bij Google wordt geen plek: §2 vraagt een tweede bron, bijvoorbeeld de eigen
  website van de plek. Beheer beslist.
- **Kandidaten tot concept (`public.google_kandidaten_naar_plekken()`, 22 november 2026):** alleen kandidaten met een
  Nederlands adres (postcode met twee letters) en een eigen website: niet van een directory, netwerk of sociaal netwerk,
  niet dezelfde website als een bestaande plek, niet binnen 6 maanden eerder opgeruimd, geen wildkamperen. Het concept krijgt
  `status = 'draft'` en `status_locked`, met `sources.google` voor de herkomst. De website van de plek is de tweede bron voor
  bestaan; publiceren doet Beheer.
- **Op verzoek wissen:** vraagt Google, een schrijver of een eigenaar om verwijdering, dan verwijdert beheer de rij(en)
  uit `private.place_google_reviews`.
- **Voorwaarden gelezen (11 december 2026):** per soort veld in [google-voorwaarden-2026-12-11.md](google-voorwaarden-2026-12-11.md): `place_id` mag onbeperkt, coördinaten hoogstens 30 aaneengesloten dagen; voor cijfer, aantal, reviewtekst en overige velden vond ik geen uitzondering. Het besluit hieronder blijft zoals het was.
- **Risico, bewust geaccepteerd door de eigenaar:** de voorwaarden van Google Maps Platform noemen een bewaartermijn van
  30 dagen voor inhoud (alleen de `place_id` is uitgezonderd) en verbieden afgeleide inhoud. Google kan de sleutel
  intrekken of een claim sturen. Reviewteksten kunnen persoonsgegevens bevatten (AVG). Het cijfer en het aantal
  (`public.place_google`) tonen we alleen als de check jonger is dan 30 dagen.

## 4. Werken als sessie

Gebruik de MCP-server **vrijstaan-bronnen** (edge function `bronnen-mcp`) of, zonder MCP, dezelfde functies via de
Supabase-MCP (`select public.bron_…`). De volgorde:

1. Werk pakken met `volgend_werk` (lease van een uur), of een plek kiezen met `plekken_zoeken`.
2. Pagina laten ophalen met `pagina_ophalen`; alleen als de server een openbare pagina niet kan lezen `tekst_insturen`.
3. Feiten leveren met `claims_insturen`. Elk citaat moet letterlijk in het document staan, anders weigert de database.
4. Nieuwe plekken leveren met `kandidaten_insturen`; de server koppelt ze aan bestaande plekken.
5. Afronden met `werk_afronden` en wat je vond in de notitie.

Velden die een claim mag hebben: `departure` (`vrij`, `per24`, `vast`), `checkout_until`, `checkin_from` (`uu:mm`),
`access_hours` (`uu:mm–uu:mm`), `max_stay_nights`, `capacity`, `price_eur`, `max_length_m`, `power`, `water`,
`dump_station`, `toilet`, `shower`, `wifi`, `dogs`, `open_all_year`, `reservation`, `access_24h`,
`tourist_tax_included`, `season`, `phone`, `website` en `gesloten`.

## 5. Bronnenregister

Het register staat in `bron.sources`. Startstand (18 oktober 2026):

| Bron | Tier | Status | Opmerking |
|---|---|---|---|
| OpenStreetMap, PDOK | 1 | toegestaan | Open data |
| Gemeenten (APV, eigen pagina's over camperplaatsen) | 1 | toegestaan | Bevestigd door de eigenaar op 20 november 2026 (dataplan november, spoor 3.2): de maximale verblijfsduur uit een APV of gemeentepagina telt als feit, met letterlijk citaat |
| Officiële bekendmakingen (repository.overheid.nl, SRU) | 1 | toegestaan | Sinds 20 november 2026 (README 140): titel, adres, coördinaten, datum en link van gemeentelijke publicaties over camperplaatsen, als kandidaat voor Beheer (`discovery_candidates`); een aanvraag is nog geen plek |
| Verordeningen toeristenbelasting (Gemeenteblad, CVDR) | 1 | toegestaan | Sinds 12 december 2026 (taak 64): het tarief per persoon per nacht uit het artikel "Belastingtarief" van de vastgestelde, bekendgemaakte verordening, met citaat, URL en datum van raadplegen. Een raadsvoorstel, krant of blog is geen bron. Een tarief geldt pas vanaf de datum van inwerkingtreding (meestal 1 januari) en vervangt alleen een bedrag dat gelijk is aan het tarief van het jaar ervoor; een ander bedrag van de eigen site blijft staan tot een mens het nakijkt |
| Archie's Campings | 3 | geblokkeerd | Geblokkeerd op 20 november 2026 (R81): geen schriftelijke toestemming. Bestand uit de repository, `geo_bronnen` op geblokkeerd |
| Eigen site van de plek, eigenaar | 2 | toegestaan | Eigen site alleen als het domein klopt |
| Campercontact, park4night, ACSI/Eurocampings, ANWB, Camping.info | 3 | toegestaan | `robots.txt` wordt bij het eerste gebruik gecontroleerd en vastgelegd |
| Reddit | 4 | toegestaan | Geen gebruikersnamen |
| Zoover | 5 | toegestaan | Alleen afgeleide feiten |
| Facebook, Instagram | 4 | alleen openbaar, stealth | Alleen pagina's zonder inlog; groepen alleen met toestemming van de beheerders |
| Google Maps | 5 | alleen openbaar, stealth | Feiten van openbare pagina's; geen reviewteksten of namen. Places API: sinds 21 november 2026 (README 141) het cijfer en het aantal reviews, opgehaald door een dagelijkse job (`scripts/google-ratings.mjs`, workflow `google-cijfers`), bewaard in `place_google` met datum en na 30 dagen vernieuwd; alleen een plek binnen 250 m met dezelfde eigennaam; met link naar Google Maps |

Nieuwe domeinen registreert de server automatisch bij het eerste gebruik (`auto_registered`); de coördinator loopt
die wekelijks na.
