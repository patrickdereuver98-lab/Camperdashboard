# Sprintplan tot de livegang (9 december 2026 tot en met 1 januari 2027)

> Opgesteld 8 december 2026 met Patrick. Doel: **launch ready, volledig gepolijst, de beste versie, alles erin**, met een beheer-startpagina die een echt dashboard is.
> Dit plan stuurt de bouwer (elk uur één taak, sub-sessie), de planner (dagelijks, houdt [`backlog.md`](backlog.md) bij) en de kwaliteitscontrole.
> Bronnen: [`LANCERING.md`](LANCERING.md), [`admin-redesign.md`](admin-redesign.md), [`plan-camperplaatsen-2026-12.md`](plan-camperplaatsen-2026-12.md),
> [`dataplan-2026-11.md`](dataplan-2026-11.md), [`bronnenbeleid.md`](bronnenbeleid.md). Vaste regels blijven: nooit data verzinnen, vertrektijd is het kernfeit,
> prijzen met alle toeslagen, mobiel eerst, Nederlands eerst, geen tracking van derden.

## Waar we staan (live, 8 december 2026, 19:30 UTC)

| Meting | Nu | Doel voor 1 januari |
|---|---|---|
| Gepubliceerde plekken | 2.500 | meer, maar alleen met bewezen kernfeiten |
| Met vertrekregel | 1.717 (68,7%) | ≥ 80%, en elke regel met bron en datum |
| Zonder vertrekregel | 783 | tonen als Zonder vertrektijd, nooit gokken |
| Zonder prijs | 1.009 (40%) | ≤ 25%; waar een website bestaat uitlezen |
| Website bekend, prijs ontbreekt | 975 | gericht herlezen |
| Zonder website | 42 | zoeken via bronnen, of eerlijk leeg |
| Concept (niet online) | 1.076 | nakijken op publicatieregel |
| Lab: LCP onder 2,5 s | 2 van 6 pagina's | alle zes |
| Lab: CLS en axe | 0 meldingen op 6 pagina's | blijft zo |
| Crons | alle aan, behalve `ai-lezer` en `review-lezer` (bewust uit) | besluit over AI-budget |

Open PR's die op Patrick wachten: #239 (R76) en #241 (R75). Daarna ligt de lijst met besluiten in `backlog.md` (P1 tot en met P12).

## Tijdlijn

| Periode | Dagen | Wat |
|---|---|---|
| **Sprint 1** 9 tot en met 13 december | 5 | Beheer-startpagina als echt dashboard; data-ronde 1; snelheid |
| **Sprint 2** 14 tot en met 18 december | 5 | Data-ronde 2; polish alle schermen; onderzoek bronnen; tweede steekproef |
| **Bevriezing** 19 tot en met 31 december | 13 | Alleen fixes (LANCERING 3.1), e2e-sweep, lab-meting op vaste machine, hersteloefening |
| **Livegang** 1 januari | | Drie lanceervoorwaarden afvinken (LANCERING 3.6) |

Een bouwer-run levert één PR per uur: ruim 200 runs tot 19 december. Dat is genoeg voor alles hieronder, mits er geen run verloren gaat aan blokkades
van Patrick (zie "Besluiten"). Taken met RLS of beveiligingsfuncties worden gebouwd maar wachten op jouw merge.

## Werkstroom A: beheer-startpagina als echt dashboard (prioriteit 1, Sprint 1)

**Uitgangspunt:** er bestaat al een dashboard (`web/src/app/admin/page.tsx`, RPC `admin_dashboard()`): kernaantallen, wachtrijen, binnenkomend, API's, cron-taken,
fouten, activiteit en updates. Het wordt niet vervangen maar tot een volwaardig dashboard uitgebouwd en visueel gecontroleerd (screenshots op 390 en 1440 px).

| # | Taak | Klaar als |
|---|---|---|
| A1 | ✅ **Gebouwd 9 december (bouwer 03:00, PR naar `acceptatie`, geen migratie).** **Ontwerp en kop**: indeling in zones (Vandaag te doen, Gezondheid, Plekken, Support, Groei, Updates, Lancering) volgens `admin-redesign.md`; één kop met begroeting, datum, "alles in orde" of het aantal problemen | Schermafbeeldingen in de PR, axe 0 |
| A2 | 🟡 **Gebouwd 8 december (bouwer 23:00, PR naar `acceptatie`; back-up en deploy grijs tot P13).** **Statusbalk bovenin**: site bereikbaar, laatste scrape, laatste back-up, laatste deploy, aantal open fouten (24 uur), groen/oranje/rood met reden. Geen verouderde redenen (`JOB_OFF_REASON` in `page.tsx` noemt nog de pauze van 20 november) | Elke kleur heeft een bron in de database |
| A3 | 🟡 **Deel 1 gemerged (#253) en live sinds 9 december: dagstand, cron en RPC `admin_plekken_zone()`. Deel 2 gebouwd 9 december (bouwer 17:00, draft-PR naar `acceptatie`): zes tegels met trend van 14 dagen, nieuw per dag, klik naar de gefilterde lijst.** **Plekken-zone**: gepubliceerd, concept, met vertrekregel, zonder prijs, verdachte prijzen, dubbelen, nieuw vandaag en deze week; trend (14 dagen) per getal; klik gaat naar de gefilterde lijst | Trend uit echte historie (`stats`/`field_log`); ontbreekt data, dan leeg met uitleg |
| A4 | **Support- en inboxzone**: open tickets met oudste, reviews, foto's, inzendingen, claims, voorstellen; "te laat" markeren volgens een vaste termijn | Termijnen in `docs/specs`, geen verzonnen SLA |
| A5 | **Updates-zone**: Dependabot en afhankelijkheden, deploys, nieuwe versies, wat de autopilot vandaag gemerged heeft (uit GitHub, alleen lezen) | Geen secrets in de browser; via een Edge Function of een opgeslagen momentopname |
| A6 | 🟡 **Gebouwd 9 december (bouwer 22:00, draft-PR naar `acceptatie`): de build maakt `web/src/data/lancering.json` uit `LANCERING.md` en de backlog; een test leest die streng.** **Lanceerzone**: voortgang van `LANCERING.md` (afgevinkt/open per fase), dagen tot 1 januari, openstaande besluiten voor Patrick | Bron is één JSON/tabel, niet handgetypt in de UI |
| A7 | **Groei-zone**: bezoek (alleen met toestemming), zoekopdrachten, Search Console (zodra het domein er is), campagnes | Zonder data een eerlijke lege staat, geen nepcijfers |
| A8 | ✅ **Gemerged 9 december (#271): één aanroep van `admin_dashboard()` per paginawissel, meting op 390 px in [`lab-meting-2026-12-09-beheer.md`](lab-meting-2026-12-09-beheer.md).** **Snel en mobiel**: één RPC, skeletten, geen waterval van aanroepen, werkt op 390 px zonder zijwaarts scrollen | LCP/TBT-meting van het beheer vastgelegd |
| A9 | **Overige beheerschermen** gelijktrekken: Support (rol, README 1), Instellingen, Logs, Mission Control in dezelfde bouwstenen | Geen (fase 7 vervalt tot na 1 januari, besluit 11 december); in PR sinds 11 december 16:00 |
| A10 | **Autopilot live in het dashboard** (verzoek Patrick 8 december): zone "Wat doen de bouwers" met per bouwer/bewaker/planner: wat hij nu doet, sinds wanneer, welke branch en PR, laatste stap, uitkomst en wat er nog openstaat. Bron: tabel `private.autopilot_log` (start, mijlpaal, klaar, vastgelopen) die elke sub-sessie zelf vult via `web/scripts/sql.sh`, plus GitHub voor de PR-stand; alleen lezen voor beheerders via een RPC. Geen persoonsgegevens, geen geheimen | Een bouwer-run is binnen 1 minuut zichtbaar en blijft met uitkomst in de lijst; herbouwtest en rechten (alleen beheerders) |

## Werkstroom B: data zoeken, websites aflezen, data verbeteren (doorlopend, Sprint 1 en 2)

Principe: een feit komt alleen online met bron, datum en letterlijk citaat. Wat we niet vinden blijft leeg. Elke ronde wordt gemeten vóór en na en in `docs/data/` vastgelegd.

| # | Taak | Klaar als |
|---|---|---|
| B1 | **Websites aflezen, gericht**: de 975 plekken met website maar zonder prijs en de 783 zonder vertrekregel in portie van 200 door scraper en stealth-lezer met voorrang; herlees-rem blijft aan | Vóór/na-telling, gewiste kernfeiten onder 3%, afwijkingen in de Triage Inbox |
| B2 | **AI-lezer**: besluit over budget op de Gemini-sleutel (`ai-lezer` staat uit). Met een klein dagbudget alleen proefdraaien op 200 plekken en de uitkomst naast de parser leggen | Nauwkeurigheid gemeten op de steekproef; pas daarna aan |
| B3 | **Nieuwe plekken ontdekken**: `plan-camperplaatsen-2026-12.md` uitvoeren (134 concept-camperplaatsen, 472 OSM-objecten buiten de query, gemeenten als bron, jachthavens, boeren) | 20 tot 70 echte camperplaatsen erbij, elke met 2 van 4 kernfeiten |
| B4 | **Bronnenonderzoek**: per onderwerp (vertrektijden, prijzen, toeslagen, stroom, openingstijden, gesloten plekken) lijst van openbare bronnen met licentie, kosten en dekking: gemeenten en APV's, RDW, CBS/PDOK, OSM, provincies, ANWB/ACSI (alleen als aanwijzing), fora, Google Places API. Per bron: wel/niet volgens `bronnenbeleid.md` | `docs/onderzoek/bronnen-2026-12.md` met aanbeveling en bewijs; geen cijfers verzinnen |
| B5 | **Gesloten en verdwenen plekken**: Google-status en dode websites; de 72 verwijderde plekken alleen terug met tweede bron | Lijst met uitkomst per plek |
| B6 | 🟡 **Prijsdeel 9 december (bouwer, backlog 20): 70 verdachte prijzen nagelopen, 0 open; prijs gelijk aan een toeslag op 12 december nagelopen (backlog 46: 39 plekken, 30 gecorrigeerd, 9 bevestigd); vertrektijden naast de bronzin nagelopen op 12 december (46b: 57 afwijkend, 3 gecorrigeerd, 3 geleegd, 1 open: Otterberg).** **Verdachte data**: prijzen onder € 8, prijs gelijk aan toeslag, vertrektijd uit aankomst- of huurzinnen (LANCERING 1.2); regels uitbreiden met tests | Telling op live gelijk aan 0 verdachte |
| B7 | **Foto's**: 13 stockfoto's (R84, PR #243), foto's van eigen sites met naamsvermelding, geen bulk-kopie | Elke foto heeft bron en recht |
| B8 | **Tweede steekproef van 30 plekken** (D.1): vertrekregel ≥ 90% juist, Zonder vertrektijd 100%. **Gedaan 8 december** ([verslag](data/steekproef-2026-12-08.md)): 89% en 0 fout met 4 twijfel; herhalen na de lezerfix (backlog 16) | Verslag per plek in `docs/data/` |
| B9 | **Doe mee en eigenaren**: oproep "Vertrektijd doorgeven" en eigenaarsmail (wacht op domein, Resend en `outreach_key`) | Bevestigingen verwerkt, afmeldlink werkt |

Workflows die hiervoor aan moeten (besluit Patrick): `data_pipeline`, `stealth-lezer`, later `owner-outreach`. `marketing` en `backup` pas na de geheimen en het domein.

## Werkstroom C: de app zelf, polijsten en afmaken (Sprint 1 en 2)

| # | Taak | Klaar als |
|---|---|---|
| C1 | **Snelheid**: Mijn reis (TBT 1.268 ms naar < 600), Zoeken (LCP 4,0 s naar < 2,5 s), start en plekpagina (LCP 3,2 s en 2,9 s). Meting op een vaste machine (CI-runner) naast de vorige versie | Zes pagina's onder LCP 2,5 s, CLS < 0,1 |
| C2 | **Elke publieke pagina nalopen** met `vrijstaan-stijl` en de stijlgids: teksten, lege staten, foutmeldingen, 404, offline, laden, donker, 390 en 1440 px | Per pagina een afgevinkte lijst en screenshots in de PR |
| C3 | **Toegankelijkheid**: axe 0 op alle routes, toetsenbord, focus, contrast, schermlezer-pad voor de vijf persona-reizen | Sweep groen, handmatige lijst afgevinkt |
| C4 | **Mijn reis en Dichtbij**: offline gedrag, lege staten, import/export, locatiefouten | e2e voor alle paden |
| C5 | **Zoeken en kaart**: filters, sortering, vertrekregel op de stip, nul resultaten, grote lijsten | e2e, geen trage interacties (INP < 200 ms) |
| C6 | **Plekpagina**: vertrektijd als groot antwoord, prijzen met alle toeslagen, bron per feit, "Klopt dit niet?", delen, route | Lab en e2e groen |
| C7 | **Vindbaarheid**: zachte 404 op onbekende pagina's, structured data, sitemap en robots (wacht op domein), landingspagina's per provincie en gemeente met echte inhoud | SEO-controle van 8 december herhaald |
| C8 | **Inloggen en mail**: wachtwoord-reset, bevestiging, accountverwijdering; wacht op SMTP en OAuth (P9) | Alle mails getest |
| C9 | **Privacy en veiligheid**: R75 (contactvelden), R76 (limieten), R90 (bronnen noemen, `/bot`-pagina), cookietabel, bewaartermijnen | Security- en databasereview per PR; Patrick merget |
| C10 | **Installeerbaar en PWA**: icoon, naam, offline, update-melding | Lighthouse PWA zonder meldingen |
| C11 | **Handleiding, FAQ, juridisch**: bijwerken met de nieuwe functies; bedrijfsgegevens zodra P3 er is | Gelijk aan de code |

## Werkstroom D: betrouwbaar en herstelbaar (Sprint 2 en bevriezing)

| # | Taak | Klaar als |
|---|---|---|
| D1 | Back-up (geheimen P2), hersteloefening in een tweede gratis project | Herstel in minder dan een uur, in het draaiboek |
| D2 | 🟡 **Dashboarddeel gebouwd 10 december (bouwer 04:00, draft-PR naar `acceptatie`):** per leeskanaal het werk dat klaarstaat (`private.leeskanalen()` in `health()` en `admin_dashboard()`); de bewaking faalt na 3 uur (gewone lezer) of 24 uur (stealth-lezer) en het lampje Laatste lezing kleurt mee. Open: `monitor.yml` draait door GitHub maar ±2 keer per dag, en mail alleen via de mislukte workflow. **Uptime- en gezondheidscontrole die ook een stil kanaal binnen een dag ziet** (nu na dagen). **12 december (taak 48, in PR):** alarm per mail via Resend vanuit de bewaker-run, elk uur; wacht op het adres (P24) | Alarm in het dashboard en per mail |
| D3 | Dependabot aan (P4), beveiligingsupdates binnen 24 uur | Meldingen in het dashboard |
| D4 | Volledige e2e-sweep op de publieke site na elke fix tijdens de bevriezing | Altijd groen |
| D5 | Lab-meting op een vaste machine herhalen | LANCERING 3.3 op ✅ |

## Hoe de bouwers dit oppakken

1. De **planner** (05:43) zet dit plan elke dag om in de eerste 15 taken van `backlog.md`, in deze volgorde: A (dashboard) tot de eerste versie staat, dan B1 en B3 naast C1, C2, C3, daarna de rest. Wat klaar is, gaat eruit.
2. De **bouwer** pakt per uur één taak met tests en docs, opent een draft-PR en noteert bewijs (cijfers, screenshots).
3. De **bewaker** merget wat groen en laag-risico is. Wat RLS, auth, beveiligingsfuncties, workflows of instellingen raakt, blijft staan voor Patrick (nu #239 en #241).
4. De **kwaliteitscontrole** (21:29) kijkt elke dag naar regressies, aantallen die dalen en de dagelijkse meting uit het blok "Waar we staan"; dalen aantallen, dan een fixbranch.
5. De **briefing** (07:41) meldt gisteren, vandaag en wat Patrick moet beslissen.
6. Onderzoek en dataronden leveren een verslag in `docs/` (met bronnen) en pas daarna een wijziging in de data of code.

## Besluiten die het plan vooruit helpen

| # | Besluit | Gevolg |
|---|---|---|
| 1 | #241 en #239 nakijken en mergen | R75 en R76 zijn lanceervoorwaarden; zonder merge geen data- en privacyslot |
| 2 | Workflows `data_pipeline` en `stealth-lezer` mogen draaien | Werkstroom B kan beginnen |
| 3 | Budget voor de AI-lezer (Gemini): ja/nee en hoeveel per dag | B2 |
| 4 | Domein, bedrijfsgegevens, SMTP (P1, P3, P9) | Canonicals, mail, juridisch, Search Console |
| 5 | Twee bouwers parallel (ene lijn app/dashboard, andere lijn data/onderzoek)? Dit verdubbelt de snelheid en de kosten; nooit twee in dezelfde bestanden | Meer doorvoer in Sprint 1 |
| 6 | Mag de AI-lezer en het onderzoek ook externe bronnen met kosten gebruiken (bijvoorbeeld Google Places API)? | B4 en B5 |
