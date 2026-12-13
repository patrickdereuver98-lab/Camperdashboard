# Pagina-ronde 34b: juridische en infopagina's, 404 en offline (10 december 2026)

Backlog 34b, sprintplan C2 en C3 deel 2. Nagelopen met `vrijstaan-stijl` en de [stijlgids](../../stijlgids.md): privacy,
voorwaarden, cookies, over ons, contact, veelgestelde vragen, toegankelijkheid, doe mee, reviews en ranking,
disclaimer, melden, plek aanmelden, inloggen, account, de 404-pagina en de offline-pagina van de service worker. Op 390
en 1440 px, licht en donker. `/samen` zelf bestaat niet (alleen `/samen/[code]`, een uitnodiging met code); die pagina
hoort bij Samen plannen en is niet in deze ronde meegenomen.

**Hoe gemeten.** Zoals [34a](../34a/README.md): offline build met `next start -p 3100`, daarna
`node scripts/pagina-ronde.mjs --uit=../docs/review/34b --paginas=/privacy,...,/bestaat-niet`. Nieuw in het script:

- `--offline`: de start installeert eerst de service worker, daarna gaat de verbinding uit en opent het script de
  pagina. Voor een pagina die nog niet op het toestel staat (hier `/voorwaarden`) is dat de offline-pagina uit
  `public/sw.js`; de start komt dan uit de bewaarde versie.
- Een veld in een `<label>` telt met het vlak van het label (zo tik je een vinkje ook aan). Zonder die regel meldde
  het script het vinkje op `/melden` als 20 × 20 px.

Daarnaast met de hand: alle zichtbare tekst van elke pagina gelezen (ook de 27 antwoorden in de veelgestelde vragen,
die uit de tabel `faq` komen) en de beweringen naast de code gelegd (zie "Teksten tegen de code").

De ruwe cijfers per stand (`ronde.json` en `ronde-offline.json`) staan niet in git: het script schrijft ze naar
`<tmp>/pagina-ronde/34b/` en drukt per pagina een tabelregel af; die staat hieronder (taak T1 van 11 december, PR
kleiner gemaakt).

Schermafbeeldingen: per pagina 390 licht (hele pagina), 390 donker (de eerste drie schermen bij lange pagina's) en
1440 licht (verkleind naar 720 px breed). 1440 donker is gemeten maar niet bewaard, om de repo klein te houden.

## Uitkomst van de meting (na de fixes)

| Pagina | Standen | Zijwaarts | Tekst < 14 px | Tikvlak < 44 px | Stijltekens | JS-fouten | axe |
|---|---|---|---|---|---|---|---|
| `/privacy` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/voorwaarden` | 4 | 0 | 0 | 0 (was 1) | 0 | 0 | 0 |
| `/cookies` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/over-ons` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/contact` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/veelgestelde-vragen` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/toegankelijkheid` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/doe-mee` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/reviews-en-ranking` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/disclaimer` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/melden` | 4 | 0 | 0 | 0 (was 1) | 0 | 0 | 0 |
| `/plek-aanmelden` (stap 1) | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/inloggen` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/account` (niet ingelogd) | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| 404 (`/bestaat-niet`) | 4 | 0 | 0 | 0 | 0 | 0 (1 bronfout: de 404 zelf) | 0 |
| offline-pagina (`/voorwaarden` zonder verbinding) | 4 | 0 | 0 | 0 | 0 | 0 (bronfout: de 503 zelf) | 0 |

Bij de eerste meting na een nieuwe build gaven `/doe-mee` en `/melden` één keer een `ChunkLoadError`: Next leverde de
eerste keer de bewaarde HTML van de vorige build (met oude bestandsnamen) en verving hem daarna. Een tweede meting was
schoon; de cijfers hierboven zijn die tweede meting. Dit is de lokale cache in `.next`, zie ook de les uit taak 27 in
de backlog (eerst `rm -rf .next`).

## Per pagina

### Privacy
- [x] Tabel als kaartjes op 390 px, als tabel vanaf 640 px; licht en donker
- [x] Bewaartermijnen naast `private.apply_retention()` (live, 10 december) en de crons gelegd: statistieken 13
  maanden, cookiekeuze 24, afgewezen reviews 3, support en meldingen 12 maanden na sluiten, drukte 30 dagen, mail van
  eigenaren 12 maanden, verwijderde plekken 6 en 24 maanden, logboek van beheerders 24. Alles klopt.
- [x] **Hersteld:** bij "Plek aanmelden, correcties en verzoeken van eigenaren" stond alleen "zolang nodig", terwijl de
  database naam en e-mailadres 12 maanden na een afgehandelde inzending wist. Nu staat die termijn erbij.
- [x] **Hersteld:** bij "Moderatie en beveiliging" stond "zolang nodig voor dat doel". De code heeft vaste termijnen:
  foutmeldingen 12 maanden (`report_client_error` schrijft op niveau `error`), andere technische meldingen 90 dagen,
  tellers tegen misbruik (`rate_counter`) 2 dagen. Die staan er nu.

### Gebruiksvoorwaarden
- [x] Twaalf artikelen, "[nog invullen]" niet zichtbaar: zonder bedrijfsgegevens staat de zin over het hobbyproject
  (`CompanyIdentity`, wacht op P3)
- [x] **Hersteld:** de mailregel in "Wie wij zijn" was een link van 21 px hoog in een lijst (stijlgids: tikvlak 44 px;
  de toegankelijkheidsverklaring belooft dat ook). Nu `min-h-11`.

### Cookiebeleid
- [x] Tabel naast de code gelegd: alle 26 sleutels in `localStorage` en `sessionStorage` die de code gebruikt, staan
  erin, en er staat niets in wat de code niet gebruikt (`vrijstaan:bewaard` en `vrijstaan:cookie-instellingen` zijn
  gebeurtenissen, geen opslag)

### Over ons
- [x] Getal met punt (2.186), lege velden "laten we leeg", bronnen OpenStreetMap, website, meldingen
- [x] "staat de plek er grijs bij" klopt: de badge "Vertrektijd onbekend" is `bg-sunken text-muted`

### Contact
- [x] Formulier met labels, één primaire knop, belofte "meestal binnen twee werkdagen" gelijk aan de rest

### Veelgestelde vragen
- [x] 27 vragen in 6 groepen; antwoorden gelezen in de tabel `faq` (live, 10 december)
- [x] "Hoe werkt de volgorde Aanbevolen?" klopt met `lib/search.ts` (10, 2, 1, 0,3, 0,3 en 0,15 punten)
- [x] "Wat betekenen de icoontjes?": rode streep klopt (`Sign`, `--alert`)
- [x] **Hersteld (backlog 92, 13 december):** de FAQ noemde het icoon voor onbekend "lichtgrijs", de legenda in de app
  "Zandkleur". Nu "Een icoontje in zandkleur betekent dat we het nog niet weten" (migratie
  `20261213140000_faq_icoon_zandkleur`).

### Toegankelijkheid
- [x] Beloftes (14 px, 44 px, 320 px zonder zijwaarts schuiven) gelden ook op deze pagina's na de twee fixes hieronder
- [x] **Hersteld:** "Deze verklaring zegt eerlijk wat we doen" (woordenlijst: "eerlijk" als verkooppraatje). Nu "zegt
  wat we doen".

### Doe mee
- [x] Eén primaire actie (Plek zoeken), Plek aanmelden als tweede, eigenaren onderaan
- [x] **Hersteld:** de knop bij elke plek heette "Ik weet het" (woordenboek: "Vertrektijd doorgeven", niet "Weet jij
  het?"). Nu staat er "Doorgeven" en de knop heet voor een schermlezer "Vertrektijd doorgeven voor <naam>", zodat de
  naam van de plek erbij is. "Vertrektijd doorgeven" voluit past op 390 px niet naast een lange plaatsnaam.
- [x] **Hersteld:** de deeltitel en beschrijving (Open Graph en zoekmachine) waren vragen ("Weet jij hoe laat je hier
  weg moet?"). Nu: "Vertrektijd doorgeven of een plek aanmelden".
- [ ] Opgemerkt, niet aangepast: de kop en twee tussenkoppen zijn vragen ("Ken je een plek ...?", "Weet je een
  vertrektijd?"). Zoals in 34a: koppen, geen retorische vragen in lopende tekst. De e2e controleert de kop.

### Reviews en ranking
- [x] Puntentabel gelijk aan de code; "Binnenkort: foto's bij je review" is nog waar (een foto toevoegen kan alleen los op de plekpagina, `photo-upload.tsx`, niet in het reviewformulier)

### Disclaimer
- [x] Gelijk aan voorwaarden en privacy (bronnen, foto's via Meld inhoud)

### Melden
- [x] Wettelijke tekst (art. 16 DSA), labels en foutmeldingen bij het veld
- [x] **Hersteld:** het vinkje "Ik verklaar te goeder trouw" stond in een label van één regel (24 px) op 1440 px. Het
  label is nu minstens 44 px hoog.
- [x] **Hersteld (backlog 92, 13 december):** "Laatste update" stond hier onderaan, op de andere juridische pagina's
  bovenaan. Nu bovenaan, onder de inleiding (zoals `components/prose.tsx`).

### Plek aanmelden (stap 1), Inloggen, Account
- [x] Stap 1 van 4 met één primaire knop; verplichte velden met `*` en uitleg
- [x] **Hersteld:** inloggen beloofde "Bewaar je reis en plekken op al je apparaten". Bewaarde plekken (de hartjes)
  blijven op het toestel (privacy, `store.ts`); naar het account gaan de reis, de camper en de uitgaven. Nu: "Je reis,
  camper en uitgaven op al je apparaten."
- [x] Account zonder inlog: uitleg en één knop Inloggen

### 404
- [x] Kop, uitleg, één primaire knop (Naar zoeken) en Naar start als tekstlink; tabbalk blijft
- [x] **Hersteld (backlog 92, 13 december):** "Deze pagina bestaat niet meer" ging uit van een oude plekpagina. Nu
  "Deze pagina bestaat niet", en de uitleg noemt ook een verkeerd getypt adres.

### Offline-pagina (service worker)
- [x] Licht en donker (eigen kleuren in `sw.js`), knoppen 48 px, axe 0
- [x] **Hersteld:** "de plekken in Mijn reis" en de knop "Naar Mijn reis". Het woordenboek noemt die pagina Route
  (zo heet hij ook in Bewaard en op Mijn account: "Je route"). Nu "de plekken in je route" en "Naar je route"; de
  unittest in `tests/sw.test.ts` controleert het. De schermafbeelding is van vóór deze tekstwijziging.
- [ ] Opgemerkt: de pagina gebruikt de systeemletter, niet Geist. Bewust: de pagina heeft een strikte CSP zonder
  externe bronnen en moet zonder verbinding werken.

## Niet gedaan in deze ronde

- Productie: alles hier is de offline build met snapshot-data. Teksten en opmaak zijn dezelfde.
- Schermlezer en toetsenbord met de hand (C3): niet in deze ronde. axe en de e2e (`a11y`, `small-screens`,
  `site-sweep`) zijn groen.
- Bronnen met licentie in de privacyverklaring (PDOK, Archies, foto's): taak 3 (R90), wacht op P5 en P6.
- Plek aanmelden stap 2 tot en met 4 en de bevestiging: gedekt door `e2e/plek-aanmelden.spec.ts`, niet opnieuw
  gefotografeerd.
