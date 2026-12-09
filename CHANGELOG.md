# Versies

Elke versie is een stand van `main` met een tag (bijvoorbeeld `v0.9.1`). Wat live in Supabase staat, staat erbij.

## Volgende versie (in de maak)

**Next.js 16.5.0** (9 december 2026, T3, Dependabot #227 via `acceptatie`)
- `next` en `eslint-config-next` 16.4.6 → 16.5.0, `@playwright/test` 1.65.1 → 1.65.2. Geen zichtbare wijziging; lab,
  tests en sweep zonder verschil ([advies](docs/advies-next-16-5-0.md)).

**Overpass-servers** (3 december 2026, README 160)
- OSM-ophalen per provincie wisselt tussen overpass-api.de en maps.mail.ru; twee andere servers gaven alleen nog een
  foutpagina. Geen zichtbare wijziging op de site.

**Opruimronde** (3 december 2026)
- Ongebruikte functies en CSS weg, één escape-functie in plaats van drie, `playwright` vastgelegd als devDependency.
- Oude reviews, de audit van oktober en vervangen plannen staan in `docs/archief/`.
- Geen zichtbare wijziging op de site.
- Na de code-review: notities bij een stop gaan niet meer verloren als je op twee toestellen bent ingelogd; `/admin` vraagt
  alleen beheerders om een authenticator-app; een plek waar je tot na middernacht kunt aankomen verdwijnt 's avonds niet
  meer uit Dichtbij.

**Beveiliging** (audit 24 november 2026)
- Redirect-allowlist van Supabase Auth zonder wildcard (H1, live); minimale wachtwoordlengte 12 (live).
- Beheer vraagt een code uit een authenticator-app (TOTP). De database geeft beheerrechten pas bij aal2 met migratie
  `20261124100000_beheer_alleen_met_tweestap` (nog niet live: eerst app koppelen).
- Open redirect na het inloggen via `/%09/…` dicht (M1).

**Feedback mobiel** (1 december 2026, README 152 tot en met 155)
- Zonder vertrektijd is opgegaan in Uitslapers: één groep, één chip **Uitslapen**; oude adressen sturen door.
- Kop op de telefoon: geen menu ⋯ meer buiten de plekpagina, maar losse knoppen voor Hulp, licht/donker, Bewaard en
  account; op de plekpagina staat Bewaard in het menu. De themaknop zegt "Lichte modus" als het donker is.
- Foto's op een aanraakscherm: tikken opent niets meer, vegen wel; een knop Vergroten rechtsboven.
- Laden: Bewaard haalt alleen de bewaarde plekken op (4,7 → 2,5 s op trage 4G); skeletons in plaats van "Laden…"
  op Bewaard, Route en Doe mee.
- Inlogmail: eigen Nederlands sjabloon met de code; wacht op Resend als mailserver in Supabase.
- Bewaking: een bewuste pauze van de scraper door de herlees-rem geeft een waarschuwing in plaats van elk uur een
  foutmail; CI bewaart de testbrowser en probeert de installatie drie keer (README 155).
- Logo: kop en voet tonen het liggende logo uit de set (beeldmerk met den en klokzon plus woordmerk) in plaats van
  het kleine app-icoon (README 154).

**Ontwerpaudit, Bewaard en snel zoeken** (1 december 2026, README 147)
- Bewaren en de route zijn twee dingen: het hartje bewaart ("vind ik leuk"), **Aan route toevoegen** zet een plek in de
  route. Eén tab **Bewaard** met een schakelaar **Bewaard | Route**; nieuwe pagina `/bewaard`. Wat al in een reis
  stond, staat ook in Bewaard.
- Zoeken: een filter aan- of uitzetten gaat niet meer langs de server (alleen het adres verandert, de browser filtert
  zelf). Eerst rekende de server bij elke klik de hele pagina opnieuw uit.
- Lege route: de naam met het menu Reizen staat bovenaan in plaats van los onder de lege staat.
- Route (Mijn reis) met tabs Stops, Kaart, Kosten en Uitgaven (README 148): reisopties als zichtbare knoppen, een × per
  stop om hem snel weg te halen, en niet meer twee keer de eerste stop bovenaan.
- 320 px: "Kaart (2186)" breekt niet meer op in stukjes, vertrekbadges worden niet meer afgekapt, kortere tekst in het
  zoekvak.
- Zonder vertrektijd, Uitslapers en Overige: niets verspringt meer tijdens het laden (CLS was 0,2 tot 0,37 op tablet).

**Poetsronde vóór de livegang** ([plan](plan.md), 1 december 2026, README 146)
- Account verwijderen werkt weer: de functie `delete_my_account` stond niet live (migratie
  `20261201100000_account_verwijderen`, live toegepast). Je e-mailadres bij reviews en inzendingen gaat nu ook weg.
- Privacy en juridisch: Google-reviews als bron (art. 14 AVG) met een bewaartermijn van 24 maanden (migratie
  `20261201100100`, live), Gemini en Resend met doorgifte, minimumleeftijd 16 jaar (voorwaarden, privacy, inloggen),
  moderatiehulpmiddelen in de voorwaarden (DSA art. 14), cookiebeleid met alle 24 opslagsleutels (stond er 8),
  ranking met de factor "bevestigd zonder vertrektijd" (Omnibus), disclaimer over routes met de maten van je camper,
  toegankelijkheidsverklaring met grondslag, Over ons met de publicatieregel van 20 november.
- FAQ: 8 antwoorden naar de huidige site, nieuwe vraag over account verwijderen (migratie `20261201100200`, live).
- Tests: `e2e/site-sweep.spec.ts` controleert elke pagina uit de sitemap en elke interne link, plus per soort pagina
  consolefouten, overflow, huisstijl, cookiekeuze en axe; `tests/opslag-sleutels.test.ts` houdt het cookiebeleid gelijk
  met de code.
- Handleiding: AI-lezer, publicatieregel, beheerpagina's, cron, outreach-variabelen en testen bijgewerkt.

**UX-audit "volwassen maken"** ([plan](plan.md), README 145; geen migraties)
- Plekpagina: eerst de vertrektijd (groot), dan de prijs, dan aankomst, open en reserveren. Eén hoofdknop Route
  openen; geen rij met vier knoppen en geen springlinks meer. Op een computer staat de vertrektijd zonder scrollen in
  beeld.
- Eén knop onderaan om gegevens te corrigeren of aan te vullen (eerst kiezen wat), een eigen blok voor eigenaren, en
  "mogelijk verouderd" niet meer in rood.
- Dichtbij helpt verder met hoogstens twee voorstellen; zonder locatie meteen zoeken op een plaats. Kaartpaneel en
  Mijn reis: Route openen.

**Herlezing** (dataplan november, spoor 1.4)
- Een vertrekregel verdwijnt nooit stil: zegt een lezing niets over het vertrek, dan blijven regel, tijd en bronzin
  staan en wordt het wissen een voorstel in de Triage Inbox (migratie `20261120500000_vertrek_niet_stil_wissen` (voorheen `20261120400000`)). In de
  tweede herlezingsportie wiste parser 47 25 regels op 391 plekken (twee tijden, of een subpagina die niet gelezen
  werd); die zijn uit het veldlog teruggezet (back-up `private.herstel_p47_20261120`).

**Data** (README 140, PR #176)
- AI-lezer (README 140): Gemini leest de ingekorte websitetekst een tweede keer; elk feit moet een letterlijk citaat
  hebben en gaat als voorstel (met citaat en bronpagina) naar de Triage Inbox. Nooit rechtstreeks in de plek.
- Kandidaten uit officiële bekendmakingen: vergunningen en besluiten van gemeenten over camperplaatsen, met afstand
  tot de dichtstbijzijnde bekende plek, in Mission Control → Kandidaten.
- Herlees-rem: de scrape-taken gaan uit als de nieuwste parser bij meer dan 5% van de gelezen plekken een kernfeit wist.

## 0.9.3 (20 november 2026)

Dataplan november ([dataplan](docs/dataplan-2026-11.md)), PR #170 en #172.

**Data en dataketen** ([dataplan](docs/dataplan-2026-11.md))
- Gouden set: 23 echte pagina's als regressietest voor de lezer (R69).
- Parser 46: vaste etiketten voor toeslagen (Extra persoon, Bezoek; logé en wat inbegrepen is tellen niet), tijden
  met context (onderwerp, verbod, doelgroep, verhuurpagina's, twee tijden blijven leeg), check in/out met spatie,
  per 24 uur met kloktijd, maximaal aantal nachten; citaatcontrole op de hele zin (R56, R57, R60, R63).
- OSM: ruwe tags bewaard, hoogte, gewicht, betaalwijze en controledatum, los- en waterpunten als eigen laag.
- Constraints op het kernfeit (R79); `health()` telt wachtende voorstellen.
- Mail aan eigenaren: camperplaatsen zonder vertrekregel eerst (verzenden blijft uit).
- Live gedaan zonder code: Archies geblokkeerd, voorstellenwachtrij leeg, Zonder vertrektijd volledig nagekeken.
- Publiceren op regels: contact plus 2 van 4 kernfeiten (vertrekregel dubbel); de score telt alleen nog voor de
  volgorde (+46 plekken, 14 met vertrekregel). Grijze plekpagina's `noindex, follow` en niet in de sitemap (README 139).

- Parser 47 (na de eerste herlezingsportie van 20 november): later vertrekken tegen betaling botst niet meer met de
  vertrektijd, "uw plaats" telt als kampeerplek, bij tegenspraak tussen pagina's wint de pagina over kampeerplekken.
  In de eerste portie van 117 plekken wiste parser 46 9 vertrekregels; 6 daarvan onterecht, die zijn hiermee terug.

**Migraties** (live gezet op 20 november 2026, in deze volgorde): `20261120100000_dataplan_osm_en_kernfeit`,
`20261120200000_publicatie_op_regels`, daarna de regels opnieuw toegepast (2.169 naar 2.214 gepubliceerd).
**Edge functions**: `pipeline` versie 69 (parser 47, stub op `89fbb17`); versie 68 (parser 46) was kort live.

## 0.9.2 (19 november 2026)

Wat na 0.9.1 af kwam, dezelfde dag.

**Voor bezoekers**
- Websiteknop op de plekpagina: het domein staat klein in de knop "Reserveren via de website", geen losse grijze
  regel meer, en alleen het domein (PR #164). Drie kapotte websiteadressen live hersteld.
- Routeplanner (PR #166): overnachtingen voorstellen bij een te lange dag (hoogstens 3, zonder vaste vertrektijd eerst,
  alleen voorstellen), eigen punten (adres of kaart) en meerdere reizen op het toestel (opslag versie 4), notities
  standaard privé met "Delen met reisgenoten".

**Achter de schermen**
- Mail naar eigenaren (PR #165, vervangt #141): code en migratie `20261119200000_outreach.sql` (live gezet 19 november). Verzenden staat UIT;
  aanzetten is een besluit van Patrick (LANCERING besluit 4, README 136). Review vóór livegang verwerkt: afmelden lukt
  altijd, een klacht blijft meetellen voor de noodrem.

## 0.9.1 (19 november 2026)

Eerste genummerde versie. Alles wat op 19 november af was, uit veertien losse branches samengevoegd via `acceptatie`.

**Voor bezoekers**
- Plekpagina en kaartpaneel zoals een kaart-app, in eigen kleuren: actierij onder de naam, springlinks die blijven
  plakken, één brede routeknop, vegen op het kaartpaneel (PR #157).
- UX-audit november: terug sluit de sheet, tik op het actieve tabblad brengt je naar boven of in het zoekvak, "Toon
  meer" wordt onthouden, slimmere zoekbalk (PR #152).
- Eerlijke beloftes op start en FAQ, en geen standaardvertrektijd meer in formulieren (R66, R83; PR #153).
- Dieper bosgroen voor knoppen en links (PR #146).

**Rest van de UX-audit** ([rapport](docs/audit-ux-2026-11.md), PR #152; geen migraties)
- Zoekvak onthoudt wat je zocht en bekeek (alleen op je toestel), begrijpt filters in gewone taal ("gratis texel met
  stroom") en is overzichtelijker: kopjes, vet, tikfouten bij plekken, `/` op een computer.
- Tabblad Zoeken brengt je terug naar je laatste zoekopdracht met filters; Dichtbij onthoudt zijn keuzes.
- Zoeken: wegschuivende zoekbalk, vanzelf meer laden, zoeken in de lijst, "Ververs" bij gegevens uit de cache.
- Kaart: naar mijn locatie, zoek in dit gebied, opzij vegen naar de vorige of volgende plek.
- Plek: foto's schermvullend, vorige en volgende uit je zoekresultaten, "nog x uur om vandaag aan te komen", delen met
  vertrekregel en prijs, adres kopiëren; snelmenu met lang indrukken op een plek in de lijst.
- Mijn reis: ongedaan maken na weghalen, slepen, als tekst delen, in je agenda zetten, reisdag bovenaan, aantal stops
  op het app-icoon.
- Delen vanuit Google Maps naar VrijStaan (Android), een eenmalige tip voor het beginscherm op de iPhone, duidelijkere
  offlinebalk.

**Routeplanner in Mijn reis** (PR #162; geen migraties, opslag van Mijn reis versie 3)
- Per etappe vertrek en aankomst: vertrek volgens de vertrektijd van de plek of je eigen tijd, pauzes, en een
  waarschuwing bij te laat, te vroeg, te lang rijden op één dag of per 24 uur later weg dan je kwam.
- Begin- en eindpunt (je locatie of een adres, ook terug naar het begin), tussenstop zonder overnachting, notitie per
  stop, omdraaien en ongedaan maken.
- Camper telt mee (hoogte, gewicht, lengte, breedte) en tol, veerponten of snelwegen mijden, via OpenRouteService.
- Slimste volgorde op echte rijtijden; plekken langs de route met toevoegen op de juiste plaats; GPX-bestand.
- Google Maps opent de reis in delen van 10 punten (eerder vielen stops weg); routes werken in heel Europa.

**Data en dataketen**
- Correcties van beheer overleven de volgende lezing (R61; PR #151).
- Veldlog voor kernfeiten en bewaking per kanaal in `health()` (R62, R64; PR #155).
- Geschiedenis per plek: oud, nieuw en bron per veld, met terugzetten door beheer (PR #159).
- De keten gooit geen plekken of gegevens meer stil weg (R68, R71, R73; PR #156).
- Stealth-lezer start weer en stopt na drie mislukte runs (R58, R72; PR #150).
- OSM per deel en na elkaar ophalen (PR #158; pipeline 66 live, docs in PR #161).

**Techniek**
- Next.js 16.4.6 tegen twee cachelekken (PR #154) en negen kleine pakketupdates (PR #148).
- Review 16 november (data en scraping, steekproef van 60 plekken) en het statusbord bijgewerkt (PR #149).
- Orchestratie: model en effort per agent vastgelegd (PR #160), de installatie van 16 november daarmee gelijkgetrokken.

**Migraties** (live gezet op 19 november 2026, in deze volgorde; versies gelijk aan de bestanden)
`20261118100000_beheerslot`, `20261118120000_osm_ophalen_per_deel` (stond al live), `20261118200000_wislog_en_kanalen`,
`20261118300000_niets_weggooien`, `20261118400000_plekgeschiedenis` (hernummerd: botste met `beheerslot`).
`20261108100000_bronnen_en_claims` blijft bewust uit (R41).

**Edge functions**: `pipeline` versie 67 en `discover` versie 2, beide vastgezet op `17a6030`.

**Niet in deze versie**
- PR #141 (mail naar eigenaren): wacht op het besluit over mailen en een juridische toets (LANCERING besluit 4) en
  botst inmiddels met `owner-inbox.ts`.
