# Backlog voor de autopilot

> Onderhouden door de planner (dagelijks) en bijgewerkt door de bouwer en bewaker. Bron: [`LANCERING.md`](LANCERING.md),
> [sprintplan](plan-lancering-sprint.md), [review 16 november](review-2026-11-16.md), [`admin-redesign.md`](admin-redesign.md).
> Eerste versie 8 december 2026; **bijgewerkt door de planner op 9 december 2026 (05:43)**.
> Basisbranch voor alle taken: `acceptatie` (loopt op 9 december 7 commits voor op `main`, zie P21). Omvang: S tot een
> uur, M een paar uur, L meer. Volgorde van voorrang: eerst de livegang op 1 januari 2027, dan het beheerdashboard
> (admin-redesign), dan de rest. De bouwer pakt de eerste taak van boven die niet "in uitvoering" is, geen besluit van
> Patrick nodig heeft en niet in dezelfde bestanden werkt als een open PR (nooit twee workers in dezelfde bestanden:
> taken 17, 18, 24, 25 en 26 raken allemaal `web/src/app/admin/page.tsx`, dus één tegelijk, in die volgorde).
> De bewaker merget alleen PR's die geen auth, RLS, beveiligingsfuncties, workflows of instellingen raken.
> **Stand 9 december, 05:43:** 23 dagen tot de livegang, 10 dagen tot de bevriezing (zaterdag 19 december).
> **Lanceerzone (A6):** de beheer-startpagina toont de tabel "Wacht op Patrick" hieronder (kolommen #, vraag, waarom,
> voor) en de regel "Heb je maar vijf minuten: **P…**", plus de tekens ✅, 🔄 en ⬜ per fase uit `LANCERING.md`. De build
> maakt daar `web/src/data/lancering.json` van (niet in git). Houd die vormen aan; `npm test` meldt een rij die niet te
> lezen is.

## Wacht op Patrick

Heb je maar vijf minuten: **P1, P2, P3, P16 en P21**. Die houden de livegang of het werk van de autopilot op.

| # | Vraag (concreet) | Waarom het blokkeert | Voor |
|---|---|---|---|
| P1 | Is `vrijstaan.nl` van jou, en wijs je de DNS naar Vercel (en zet je daarna `NEXT_PUBLIC_SITE_URL`)? Op 9 december geeft `vrijstaan.nl` een 301 naar `www.vrijstaan.nl`, en die toont "Website niet bereikbaar \| JouwWeb" (403) | Canonicals, sitemap, mail, Search Console, inlogmail (LANCERING blokkade 1) | 19 dec |
| P2 | Zet je in GitHub (Settings → Secrets and variables → Actions) de geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE`? De wekelijkse `backup`-run faalde op 22 en 29 november en 6 december | Er is nog nooit een back-up gemaakt (blokkade 3); hersteloefening 3.4 hangt eraan | 19 dec |
| P3 | Welke bedrijfsnaam, welk adres, KvK en btw komen in `lib/company.ts`? (hobby zonder KvK mag, zeg dat dan) | Juridische pagina's tonen "[nog invullen]" (blokkade 4) | 19 dec |
| P4 | Zet je Dependabot-meldingen aan? De API antwoordt op 9 december: "Dependabot alerts are disabled for this repository". Zet aan onder Settings → Advanced Security → Dependabot alerts en Dependabot security updates. De wekelijkse versie-updates draaien al (#226, #227) | Het draaiboek belooft directe beveiligingsupdates (R91) | 19 dec |
| P5 | De stealth-lezer omzeilt weringen van websites. Houden we dat, of beperken we het tot sites zonder `robots.txt`-verbod? Pas dan kan er een eerlijke `/bot`-pagina komen en kloppen de voorwaarden | R90: voorwaarden verbieden automatisch uitlezen, de lezer doet het zelf | 19 dec |
| P6 | Welke bronnen noemen we op de privacypagina met licentie (OSM, PDOK, Archies)? Archies staat op `toegestaan` in `geo_bronnen`; mag dat? | R90: de pagina noemt nu alleen OSM en de eigen website (taak 3) | 19 dec |
| P7 | Rol support: wat mag support wel en niet (README #1)? | Beheer-redesign fase 7 (taak 29) | na 19 dec |
| P8 | R16 (uitvoering meer vertrektijden) en de 90%-eis voor prijzen (besluit 4): wat is het besluit? Stand 9 december: 1.717 van 2.500 met vertrekregel (68,7%), 1.491 met prijs (59,6%) | LANCERING 1.1 en 1.2 | 19 dec |
| P9 | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) in Supabase Auth | Inloggen en wachtwoord-reset (LANCERING 1.6) | 19 dec |
| P10 | Test jij 3.2 op een echte iPhone en Android op `camperdashboard.vercel.app`? | Testplan PRD, niet door een agent te doen | 28 dec |
| P12 | Zet je in Supabase de controle op gelekte wachtwoorden aan? Dashboard → Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords" (HaveIBeenPwned), en daar ook minimaal 10 tekens. Alleen in het dashboard te zetten; volgens Supabase vanaf het Pro-abonnement | `get_advisors` (security) meldt `auth_leaked_password_protection`; LANCERING B4 | 19 dec |
| P13 | Mogen `backup.yml` en de deploy (Vercel of een CI-stap) zich melden in `admin_logs` (kind `backup` en `deploy`, één `insert` met `psql`)? Raakt `.github/workflows` | De statusbalk (A2) toont back-up en deploy grijs "Geen gegevens" tot er een melding is; nooit een verzonnen datum | 19 dec |
| P14 | `web/src/data/snapshot.json` in de **openbare** repo bevatte tot 9 december 1.945 e-mailadressen en 1.903 telefoonnummers; taak 21 haalt ze uit de huidige versie, maar de git-geschiedenis houdt ze. Wil je de geschiedenis laten schonen (herschrijven, vraagt een force-push op alle takken), de repo privé zetten, of laten staan omdat de gegevens op elke plekpagina openbaar staan? | R75: de kolommen zijn voor `anon` dicht, maar de repo is een tweede kanaal | 19 dec |
| P15 | Vier oude draft-PR's wijzen naar `main` en lopen achter op `acceptatie`: **#225** (alleen docs, de stealth-enqueue staat al aan: sluiten?), **#223** (45 plekken uit bekendmakingen, scripts en verslag, +1.034 regels: hertarget naar `acceptatie` en mergen?), **#212** (bewegend logo, grotere plekfoto) en **#213** (routepagina als reisplanner, 26 bestanden). Mergen vóór de bevriezing van 19 december of sluiten? En wil je Dependabot voortaan naar `acceptatie` laten wijzen (`.github/dependabot.yml`, raakt instellingen)? | De bouwer kan ze niet zelf beoordelen op wat jij wilt; #223 hoort bij taak B3 (nieuwe plekken) | 14 dec |
| P16 | **#191** (open redirect dicht en tweestapsverificatie voor beheer, audit 24 november) staat sinds 24 november open en is niet gemerged; de migratie `20261124100000_beheer_alleen_met_tweestap` staat daarom niet live. Nakijken en mergen, en mag de migratie live? Raakt auth, dus de bewaker merget niet | Het beheer (met contactgegevens en moderatie) heeft nu alleen een wachtwoord; de herbouwtest in #253 heeft een blok dat dit nodig heeft | 14 dec |
| P17 | Welke reactietermijn geldt voor support-tickets, reviews en inzendingen? De PRD noemt alleen "binnen 5 werkdagen" voor verwijderverzoeken van eigenaren. Zonder antwoord markeert het dashboard (taak 18) alleen dat verzoek als te laat en toont voor de rest de oudste | Dashboard A4: nooit een verzonnen termijn | 14 dec |
| P18 | Mag er een alleen-lezen GitHub-token (fine-grained, alleen Pull requests, Actions en Dependabot lezen op deze repo) als geheim in een Edge Function, zodat het dashboard PR's, deploys en pakketupdates live toont? Zonder: alleen de momentopname via `autopilot-log` | Dashboard A5 (Updates-zone) | 18 dec |
| P19 | Het Google-quotum: `google-cijfers` kreeg op 6, 7 en 8 december alleen "Google Places 429". Verhoog je het quotum van de sleutel in Google Cloud, of zet ik de dagelijkse run uit tot er budget is? En: budget voor de AI-lezer (Gemini, cron `ai-lezer` staat uit): ja of nee, en hoeveel per dag? | Sprintplan B2; Google-cijfers voor de plekpagina | 14 dec |
| P21 | Mag er wekelijks een release-PR `acceptatie` → `main` komen (jij merget, zoals #229 en #247)? Nu loopt `acceptatie` 7 commits en 47 bestanden voor (o.a. de nieuwe beheer-startpagina A1 en A2 en de lezer parser 48 en 49); de live site ziet ze pas na een release | Beheerders zien de nieuwe pagina pas live na de release; elke dag uitstel is een dag minder echte gebruikservaring | 14 dec |
| P22 | De Triage Inbox heeft sinds 3 december 380 wachtende voorstellen (352 van de lezer, 28 van de AI-lezer; geen ouder dan 7 dagen). Meest: `price_eur` (51 nieuwe waarden en 36 wissen), `capacity` 37, `dogs` 35, `water` 34, `power` 33. Wil je een regel (bijvoorbeeld: een nieuwe waarde zonder oude waarde mag automatisch door als er een letterlijk citaat bij staat; wissen en prijzen altijd met de hand), of loop je ze zelf door in beheer? | Zonder beleid groeit de inbox tot de livegang; de bewaker mag niets goedkeuren dat de data raakt | 19 dec |

## De volgende 15 taken voor de bouwer

Elke taak: bewijs in de PR-beschrijving, tests, docs bijgewerkt in dezelfde commit, `cd web && npm run check && VRIJSTAAN_OFFLINE=1 npm run build` groen vóór de push.

### Livegang (voorrang 1)

| # | Taak | Waarom (bewijs) | Bestanden | Klaar als | Omvang | Afhankelijk van |
|---|---|---|---|---|---|---|
| 16 | **Steekproef 3 en de vier live waarden na parser 49.** Pipeline v82 (parser 49) staat live sinds 9 december 03:34. Draai `web/scripts/steekproef.mjs` met nieuw zaad en sluit de slugs van [8 december](data/steekproef-2026-12-08.md) en [9 december](data/steekproef-2026-12-09/) uit. Handel de vier waarden uit het [droge-proefverslag](data/droge-proef-parser-2026-12-09.md) af (Ardoer Duinoord, Groot Besselink, Mounewetter, Weilust): per plek de bron lezen, corrigeren met letterlijk citaat of leegmaken, met back-up | LANCERING D.1: de lat van 90% is op 8 december net niet aangetoond (89%, 17 van 19) | `web/scripts/steekproef.mjs`, nieuw verslag in `docs/data/`, `docs/LANCERING.md` D.1, back-up in `private.*` | Verslag van 30 plekken met interval; vaste vertrektijd ≥ 90% juist of eerlijk "niet aangetoond"; Zonder vertrektijd 0 fout; de vier waarden afgehandeld met back-up | M | niets |
| 19 | ✅ **Gedaan 9 december (PR #256): gerichte herlees-portie (B1).** 345 plekken in de stealth-wachtrij (200 gepubliceerd), back-up `private.herlees_20261209`, telling met `web/scripts/herlees-telling.mjs`. Na 270 gelezen: 11 plekken met een nieuw kernfeit (4 vertrekregels, 9 prijzen), 4 met een gewist kernfeit (1,5%, allemaal voorstel in de inbox), 0 uit de publicatie. [Verslag](data/herlees-portie-2026-12-09.md). Eindstand van de laatste 75: hetzelfde commando na de volgende stealth-run | — | — | — | — | — |
| 35 | ✅ **Gedaan 9 december (bouwer 11:00, draft-PR naar `acceptatie`): toeslagen na herlezing nagekeken.** 18 plekken in de bron gelezen (de 12 uit de herlees-portie plus 6 uit het veldlog), bij 9 toeslagen en zo nodig de prijs live rechtgezet met citaat, back-up `private.toeslagen_20261209`, 0 uit de publicatie ([verslag](data/toeslagen-2026-12-09.md)). Migratie `20261209110000_toeslagen_niet_stil_wissen`: alle toeslagen wissen bij een blijvende prijs wordt een voorstel in de inbox (herbouwtest 14). **Na merge live zetten:** `web/scripts/sql.sh -f web/supabase/migrations/20261209110000_toeslagen_niet_stil_wissen.sql`, registreren in `supabase_migrations.schema_migrations` | — | — | — | — | — | — |
| 21 | ✅ **Klaar 9 december (bouwer 08:00, draft-PR naar `acceptatie`).** `e2e/outbound.spec.ts` kiest een plek met alleen een website; `snapshot.json` direct zonder `email`, `phone` en `sources` (3.848 velden weg, 1.945 e-mailadressen en 1.903 telefoonnummers); nieuwe test in `tests/contactvelden.test.ts` bewaakt de snapshot. De offline terugval toont op de plekpagina alleen nog website en route, geen telefoon of e-mail. De git-geschiedenis houdt de oude waarden: P14 | — | — | — | — | S | — |
| 22 | ✅ **Klaar 9 december (bouwer 09:00, draft-PR naar `acceptatie`).** `exit_code` in `lezer.py` geeft pas 1 bij "alles faalde" als het om minstens vijf plekken gaat (`MIN_PLEKKEN_VOOR_ROOD`); fouten die niet vast te leggen zijn blijven altijd rood. Twee nieuwe tests (o.a. `main()` met twee onbereikbare sites, zoals run 48157988877), die op de oude code falen. De workflow is niet aangeraakt | — | — | — | — | S | — |
| 23 | ✅ **Klaar 9 december (bouwer 10:00, draft-PR naar `acceptatie`).** Een 429 stopt `google-ratings.mjs` en `google-discover.mjs` na één aanroep, met één regel in de samenvatting ("Google-quotum op (429): gestopt, niets geschreven") en een waarschuwing in de run; exitcode 0. 401 en 403 stoppen meteen en zijn rood; andere fouten na drie achter elkaar rood, zoals voorheen. `lib/google-stop.ts` en `tests/google-stop.test.ts` (12 tests, waarvan 8 echte scriptruns met nagebootste fetch; de drie eerste scriptruns falen op de oude code). De workflow zelf is ongemoeid; het quotum blijft P19 | — | — | — | — | S | — |
| 27 | ✅ **Gedaan 9 december (bouwer 12:00, draft-PR naar `acceptatie`): Dependabot #227 beoordeeld.** Advies: mergen vóór 19 december, via `acceptatie`, met één controle op `revalidateTag` na een beheerwijziging. Lab vóór en na (twee rondes per versie, zelfde machine): geen consistent verschil; check, 796 unit-tests, build en een schone sweep groen op 16.5.0. [Advies](advies-next-16-5-0.md) | — | — | — | — | S | — |
| 8 | ✅ **Gebouwd 9 december (bouwer 14:00, draft-PR naar `acceptatie`): zoeken LCP.** De 4,0 s was de cookiebalk (meetscript zette versie 1 in plaats van 2026-10, de balk verscheen pas na de hydratatie). Balk nu in de HTML met een script in `<head>` dat hem verbergt voor wie al koos; plekkenlijst in drie pagina's tegelijk van Supabase (op Vercel bewaart `use cache` niets tussen verzoeken). Lab lokaal zoeken eerste bezoek 3.296 → 796 ms, terugkerend 1.076 ms; productie terugkerend nog 2.728 ms, opnieuw meten na de release ([verslag](lab-meting-2026-12-09.md)) | — | — | — | — | — |
| 7 | **C.1 (R65): Mijn reis sneller.** 🔄 **Deel 1 gebouwd 9 december (bouwer 16:00, draft-PR naar `acceptatie`):** Mijn reis haalt alleen de eigen plekken op (`/api/places?slugs=`), al vanuit de HTML; de hele lijst pas bij Langs de route of een te lange dag. Lab lokaal met 5 stops LCP 4.896 → 2.664 ms, TBT 376 → 216 ms; lege reis 2.652 → 2.584 ms, geen 308 kB meer ([verslag](lab-meting-2026-12-09-mijn-reis.md)). 🔄 **Deel 2 gebouwd 9 december (bouwer 18:00, draft-PR naar `acceptatie`):** `motion` (50 kB gz) pas na `load` op een rustig moment of bij aanraken van een greep; tot dan een gewone `<ol>` met werkende pijltjes, CLS gelijk. Lab lokaal met 5 stops LCP 2.888 → 2.520 tot 2.600 ms ([verslag](lab-meting-2026-12-09-mijn-reis.md#deel-2-9-december-avond-slepen-pas-na-het-laden)). ✅ **Deel 3 gebouwd 9 december (bouwer 23:00, draft-PR naar `acceptatie`):** tabs Kaart, Kosten en Uitgaven en het punt kiezen apart geladen (na `load` alvast opgehaald), de maplibre-CSS niet meer vóór de eerste weergave. Lab lokaal met 5 stops LCP 2.548–2.584 → 2.428–2.480 ms over drie rondes, lege reis 2.420 → 2.276 ms ([verslag](lab-meting-2026-12-09-mijn-reis.md#deel-3-9-december-nacht-de-tabs-kaart-kosten-en-uitgaven-apart)). **Rest:** opnieuw meten op productie na de release (P21) | LCP nog 2,5 tot 2,6 s; vóór `load` nog ±216 kB gz, waarvan de app van Mijn reis ±26 kB | `web/src/app/(site)/mijn-reis/stop-list.tsx`, `trip-app.tsx` | LCP onder 2,5 s in hetzelfde lab (`lab-meting.mjs --paginas=/mijn-reis --reis`), slepen werkt (e2e `route-planner` "slepen verandert de volgorde") | M | niets |

### Beheerdashboard (voorrang 2, [`admin-redesign.md`](admin-redesign.md))

| # | Taak | Waarom (bewijs) | Bestanden | Klaar als | Omvang | Afhankelijk van |
|---|---|---|---|---|---|---|
| 17 | ✅ **Gebouwd 9 december (bouwer 17:00, draft-PR naar `acceptatie`): A3 deel 2, Plekken-zone.** Zes tegels met getal, lijn van 14 dagen (gat bij een dag zonder meting) en een zin als "+12 sinds 8 december" of "Nog geen trend: eerste meting 9 december"; nieuw vandaag en deze week met staafjes per dag; elke tegel opent `/admin/plekken` met het filter uit de link (nieuw: `status`, `vertrek`, `prijs`, `weergave`) of `/admin/dubbelen`. Eén aanroep per paginalading; bij een fout de oude kerncijfers met melding. Geen migratie. [Schermafbeeldingen](review/a3/) | — | — | — | — | — |
| 18 | ✅ **Gebouwd 9 december (bouwer 21:00, draft-PR naar `acceptatie`, T4).** `support-zone.tsx`: vijf soorten met aantal en oudste uit `admin_dashboard()`, klik naar de lijst; "te laat" voor meldingen via Meld inhoud zonder antwoord na 5 werkdagen (`admin-termijn.ts`, keuze in specs/README #162). Geen migratie. [Schermafbeeldingen](review/a4/). Oorspronkelijk: **A4: Support- en inboxzone.** Per soort (tickets, reviews, foto's, inzendingen met claims, voorstellen) het aantal en de oudste met leeftijd, klik naar de lijst; "te laat" alleen voor het verwijderverzoek (5 werkdagen, PRD regel 215) tot P17 beantwoord is | De zone toont nu alleen de laatst binnengekomen items; `admin_dashboard()` geeft per wachtrij al `count` en `oldest` (`type Queue` in `page.tsx`), dus waarschijnlijk geen migratie | `web/src/app/admin/page.tsx` (of `support-zone.tsx`), nieuw `web/src/lib/admin-termijn.ts` met test, `docs/specs/03-app-flow.md` | Elke soort met aantal en oudste; geen termijn die niet in `docs/specs` staat; schermafbeeldingen, axe 0 | M | 17 gemerged (zelfde bestand); P17 voor termijnen voor de rest |
| 24 | ✅ **Gemerged 9 december (#271, T5): A8, één aanroep van `admin_dashboard()` per paginawissel.** `DashboardProvider` in de shell (`ui.tsx`); startpagina, menutellers en de tellers op Reviews en Inzendingen lezen daaruit. Lab op 390 px: 2 naar 1 aanroep op `/admin` en `/admin/reviews`, LCP en TBT gelijk ([meting](lab-meting-2026-12-09-beheer.md)); e2e `admin-een-aanroep.spec.ts` telt de aanroepen. Geen migratie | — | — | — | — | — |
| 25 | ✅ **Gebouwd 9 december (bouwer 22:00, draft-PR naar `acceptatie`): A6, Lanceerzone uit één bron.** `web/scripts/lancering-json.mjs` (`npm run lancering`) leest de tekens ✅, 🔄 (en 🟡) en ⬜ per fase uit `LANCERING.md` en de rijen P<n> uit "Wacht op Patrick" hieronder, en schrijft `web/src/data/lancering.json` (6 fasen: 25 klaar, 18 bezig, 8 open; 20 besluiten). De JSON staat niet in git: `predev`, `prebuild` en `typecheck` maken hem, dus hij past altijd bij de docs van die versie (na code-review: een gecommitte JSON liet elke bouwer die de backlog wijzigt vastlopen en gaf merge-conflicten). `admin/lancering.tsx` toont dagen tot 1 januari, per fase een balk met de aantallen en de vijf besluiten die deze backlog vooraan zet; lege staat met reden als een bron ontbreekt of niet te lezen is. `tests/lancering-json.test.ts` leest de echte docs streng en faalt op een rij zonder teken of als de P-tabel of de regel "Heb je maar vijf minuten" verdwijnt. Geen migratie. [Schermafbeeldingen](review/a6/) | — | — | — | — | — |
| 26 | ✅ **Gebouwd 10 december (bouwer 03:00, draft-PR naar `acceptatie`): A7, Groei-zone.** `groei-zone.tsx` met vijf tegels (bezoeken, paginaweergaven, zoekopdrachten, doorkliks, route geopend) over 7 of 30 dagen met de vorige periode ernaast, uit nieuwe RPC `admin_groei(p_days)` (alleen `events` en `consent_log`, dezelfde regels als `admin_stats`); "Geen vergelijking: gemeten sinds …" als de vorige periode niet helemaal gemeten is. Migratie `20261210030000_admin_groei.sql` (herbouwtest 15), **na merge live zetten:** `web/scripts/sql.sh -f web/supabase/migrations/20261210030000_admin_groei.sql` en registreren in `supabase_migrations.schema_migrations`. [Schermafbeeldingen](review/a7/). Oorspronkelijk: **A7: Groei-zone met alleen echte bronnen.** Toon wat de Statistieken-pagina al uit de database haalt (verwerkte bezoekers sinds R77, doorkliks sinds R45, zoekopdrachten als die bestaan), met de vorige periode ernaast. Zonder data een eerlijke lege staat met uitleg; Search Console pas met P1 | Zone Groei bestaat alleen uit twee links; `lib/admin-stats.ts` met test levert de reeksen al | `web/src/app/admin/page.tsx` of `groei-zone.tsx`, `web/src/lib/admin-stats.ts` | Elk getal heeft een bron (RPC of tabel) in de code genoemd; geen nieuwe tracking, geen derden; schermafbeeldingen, axe 0 | M | 25 gemerged |
| 14 | **3.1 (vanaf 19 december): alleen fixes.** Draai de volledige e2e (33 spec-bestanden) en `sweep` op `main` en herstel wat rood is | Bevriezing voor de livegang | `web/e2e/` | Alles groen op de publieke site, twee dagen achter elkaar | M | start op 19 december |

Als 16 tot en met 14 geblokkeerd zijn (zie hierboven): taak **15**, zoek zelf de kleinste zinvolle verbetering (snelheid, toegankelijkheid, SEO, UX, tests) met bewijs uit de code of een meting (S, bewijs in de PR-beschrijving).

## Daarna (nog niet in de top 15)

| # | Taak | Waarom of bewijs | Wacht op |
|---|---|---|---|
| 3 | R90: privacyverklaring noemt alle bronnen met licentie (PDOK, Archies, foto's van websites met naamsvermelding); daarna de `/bot`-pagina | Verklaring noemt alleen OSM en de eigen website | P5, P6 |
| 28 | A5: Updates-zone met PR-stand, deploys en Dependabot uit GitHub (alleen lezen) | Zone toont nu de autopilot-log (A10, 57 meldingen) en `dependency_updates`, geen GitHub | P18 |
| 29 | Beheer-redesign fase 7 (rollen) en A9: Support, Instellingen, Logs en Mission Control in dezelfde bouwstenen | `admin-redesign.md` fase 5 rest en 7 | P7 |
| 30 | Beheerschermen opsplitsen: `admin/plekken/page.tsx` (531 regels) en `admin/mission-control/page.tsx` (513 regels) in laden, tonen en acties | `admin-redesign.md` probleem 5; gedrag blijft gelijk, tests groen | niets, wel pas na 26 |
| 31 | B3: nieuwe plekken ontdekken (`plan-camperplaatsen-2026-12.md`): 134 concept-camperplaatsen, 472 OSM-objecten buiten de query, gemeenten als bron | Draft-PR #223 heeft de scripts en het verslag | P15 |
| 32 | ✅ **Gebouwd 10 december (bouwer 05:00, draft-PR naar `acceptatie`): R75(d), bewaartermijnen.** `audit_log` 24 maanden; `verwijderde_plekken` na 6 maanden (einde blokkade) `gegevens` zonder e-mail, telefoon, adres, beheerder, foto's en bronnen, na 24 maanden weg; `admin_logs` had al een termijn in `ops_probe` (ok 30 dagen, rest 180), nu in de spec. Uitbreiding van `private.apply_retention()`, migratie `20261210050000_bewaartermijnen_beheer` (herbouwtest 16). **Na merge live zetten:** `web/scripts/sql.sh -f web/supabase/migrations/20261210050000_bewaartermijnen_beheer.sql` en registreren in `supabase_migrations.schema_migrations`. Termijnen gekozen naar `place_history` (24 maanden) en de blokkade van R68 (6 maanden); Patrick kan ze in de PR bijstellen | Review R75 | — |
| 33 | C7: zachte 404 op onbekende slugs (HTTP 200 met `noindex` door Partial Prerendering) | README 49; gaat pas zinvol zodra het domein er is | P1 |
| 34 | C2 en C3: elke publieke pagina nalopen met `vrijstaan-stijl` en de stijlgids (teksten, lege staten, 404, offline, donker) en de handmatige a11y-lijst van de vijf persona-reizen | Sprintplan C2 en C3; `site-sweep.spec.ts` en `a11y.spec.ts` dekken de machinecontrole al | start vóór 19 december |
| 6 | 3.3 herhalen op een vaste machine (CI-runner) naast een oudere versie | Eerste meting van 8 december wijkt af door de meetomgeving ([verslag](lab-meting-2026-12-08.md)); raakt workflows | Patrick |
| 2 | R76 rest: met een vervalste `x-forwarded-for` controleren dat de hash niet verandert | `rate_counter` krijgt wel `:ip:`-emmers (21 `track:ip:` naast 60 globale, gecontroleerd 8 december) | niets (S) |
| D3 | Hersteloefening van de back-up in een tweede gratis project (3.4) | Er is nog geen back-up | P2 |

## Opgemerkt (nog niet ingepland)

- Gedaan op 10 december (bouwer 04:00, draft-PR naar `acceptatie`): **D2 (sprintplan), stil leeskanaal binnen uren
  zien.** Gekozen omdat T3 tot en met T5 gemerged zijn, A7 (taak 26) in uitvoering is (#276) en de rest van de top 15
  wacht op Patrick of op 19 december; D2 is livegang (LANCERING 1.4). Bevinding op live: `web_last` en `stealth_last`
  gaven dezelfde microseconde, want `apply_stealth` vinkt via `apply_scrape` ook `scrape_queue` af; de gewone lezer las
  zelf voor het laatst op 8 december 09:37 (geen werk: 0 klaar, 1 vastgelopen rij). Migratie
  `20261210040000_leeskanalen` (live na merge). **Rest van D2:** `monitor.yml` draait door GitHub ±2 keer per dag
  (16 runs van 3 tot en met 9 december); een tweede bewaker vanuit pg_cron of een externe uptime-check, en mail
  zonder mislukte workflow, zijn een volgende taak. De vastgelopen rij in `scrape_queue` (attempts 3, zonder fout)
  staat nog: de bewaking waarschuwt er nu voor.

- Gedaan op 9 december (bouwer 22:00): **taak 25, A6 Lanceerzone uit één bron** ([schermafbeeldingen](review/a6/)).
  Gekozen boven taak 7 deel 3 (Mijn reis onder 2,5 s): die rij zegt zelf "nieuwe taak voor de planner" en hoort bij
  werkstroom C (polish), die na het beheerdashboard komt. De zone toont de stand van de docs in de gebouwde versie,
  niet live: op productie pas na de release naar `main` (P21).
- Gedaan op 9 december (bouwer 21:00): **T5, A8 (taak 24): één aanroep van `admin_dashboard()` per paginawissel.**
  `DashboardProvider` in de shell; startpagina, menu en tabbladtellers lezen daaruit. Lab-meting op 390 px: 2 naar 1
  aanroep op `/admin` en `/admin/reviews`, LCP en TBT gelijk ([meting](lab-meting-2026-12-09-beheer.md)). Gebouwd terwijl
  taak 18 (T4, #269) nog open stond, hoewel de volgorde hierboven "één tegelijk in `page.tsx`" vraagt: de to-do van
  vandaag zet T5 bij de bouwer, en de wijziging in `page.tsx` is twee regels (import en de aanroep) buiten de stukken
  die #269 verandert; rij 24 hierboven en `docs/specs/README.md` waren bewust niet aangepast, omdat #269 de regels
  ernaast wijzigt (merge-conflict). Beide zijn gemerged (#269, #271); rij 24 staat sinds de bouwer-run van 22:00 op ✅.
- Gedaan op 9 december (bouwer 20:00): **T3, Next 16.5.0 via `acceptatie`** (Dependabot #227 overgenomen). Check,
  845 unit-tests en build groen; lokale proef: `revalidateTag` ververst een `'use cache'`-plekpagina op 16.5.0 net als
  op 16.4.6 ([advies, uitvoering](advies-next-16-5-0.md)). Na de merge: controle 2 op de preview (beheerwijziging,
  plekpagina twee keer openen) en #227 sluiten zodra het op `main` staat.

- Gedaan op 9 december (bouwer 12:00): taak 27, [advies Next 16.5.0](advies-next-16-5-0.md). Les: na een lab-meting
  met live data eerst `rm -rf .next` vóór de e2e, anders levert de ververste sitemap slugs die de offline server niet
  kent (sweep: "0 keer <h1>").

- Gedaan op 9 december (bouwer 09:00): taak 22. Werkt pas in de geplande runs zodra de PR op `main` staat (de workflow
  draait `lezer.py` van `main`, zie P21).

- **Triage Inbox:** 380 wachtende voorstellen, zie P22. De herlees-portie van 9 december zette er 21 bij; het voorstel
  "vast, 10:30" voor `camping-bruinsbergen-escharen` hoort afgewezen te worden (steekproef 3, #255: geldt voor stacaravans). Het getal komt uit `public.updates_queue` (live, 9 december 05:00 UTC).
- Gedaan op 9 december (bouwer 11:00): taak 35, **toeslagen na herlezing** ([verslag](data/toeslagen-2026-12-09.md)). Prijzen rechtgezet onderweg: Slagershof € 8 → € 31, Bijsterveld € 21 → € 24 (ledenprijs in de notitie), Hoeve Konstance € 19 → € 20, Hof van Moeder Aarde leeg → € 10. Open: het inboxvoorstel Keijser € 31 → € 50 ("Losse camper voor één nacht € 50,00", lijkt juist; P22) en een goudtest voor de lezer met de pagina's van Keijser ("Kind 6") en De Horizon ("Hond 10"): gedeeltelijke misreadings van toeslagen gaan niet via een voorstel.

- Gedaan op 9 december (bouwer 07:00): taak 20, **verdachte prijzen naar nul** ([verslag](data/verdachte-prijzen-2026-12-09.md),
  draft-PR naar `acceptatie`). 70 plekken in de bron nagelopen: 46 bevestigd, 10 gecorrigeerd, 14 geleegd, live met
  back-up `private.b6_prijzen_20261209`; Boerderij camping Kaag viel daardoor naar concept. Na merge live zetten:
  migratie `20261209080000_verdachte_prijs_nagekeken` (`web/scripts/sql.sh -f`, registreren in `schema_migrations`),
  daarna eenmalig `select private.plekken_dagstand_meten();`, zodat de dagstand ook 0 open telt. Back-up mag weg na 9 maart 2027. Vervolg voor B6: 45 gepubliceerde prijzen gelijk aan een toeslag (32 vastgezet).
- Gedaan op 9 december (bouwer 08:00): taak 21. De oude spec faalt op de nieuwe snapshot (`Cannot read properties of
  undefined (reading 'slug')`), de nieuwe is groen op mobiel en desktop. `snapshot.json` heeft nu 0 plekken met e-mail of
  telefoon (was 1.945 en 1.903); de run van 14 december verandert daar niets meer aan. P14 blijft: alleen de
  geschiedenis.

- Gedaan op 9 december (bouwer 05:00): taak 16 rest, **steekproef 3** ([verslag](data/steekproef-2026-12-09.md),
  draft-PR naar `acceptatie`). Vast 17 van 17, Zonder vertrektijd 9 van 9; rondes 2 en 3 samen vast 94% (82 tot 98%).
  Drie live waarden rechtgezet met back-up `private.d1_steekproef_20261209` (Bruinsbergen vertrek leeg, Molecaten
  Kuierpad en Halfweg aankomst). De vier waarden uit de droge proef waren al afgehandeld (pipeline v82). Volgende
  ronde na de herlees-portie (taak 19), met de telling over meerdere trekkingen.

- **Triage Inbox:** 380 wachtende voorstellen, zie P22. Het getal komt uit `public.updates_queue` (live, 9 december 05:00 UTC).
- **Statusbalk:** back-up en deploy blijven grijs "Geen gegevens" tot P13 (nooit een verzonnen datum). De migratie
  `20261208230000_statusbalk` staat sinds 9 december live.
- **Crons:** 27 taken, 25 aan; uit zijn `ai-lezer` en `review-lezer` (bewust, zie P19). `plekken-dagstand` komt erbij met
  PR #253.
- **Samenhang:** houd `acceptatie` en `main` gelijk door na elke release `main` terug te mergen in `acceptatie` (8
  december: `acceptatie` liep 68 commits achter). Nu loopt `acceptatie` 7 commits voor, zie P21.
- **Geplande taken die als verse sessie starten kunnen niet pushen (403):** de repo is geen bron van die sessies. Ze draaien
  daarom in de hoofdsessie. Duurzaam: de repo toevoegen aan de bronnen van de geplande taken (claude.ai, Routines).
- **R75 rest** (uit de bouwer-run van 8 december): (b) wie de site-sleutel heeft kan per plek `place_contact`
  aanroepen (bulk kost nu 2.500 aanroepen in plaats van één; de gegevens staan sowieso openbaar op elke plekpagina);
  (c) `snapshot.json` en de git-geschiedenis, zie P14 en taak 21; (d) bewaartermijnen, gebouwd in taak 32 (10 december). Advisor-melding
  `security_definer_view` op `places_beheer` is bewust (de voorwaarde `is_admin()` staat in de view).
- **Eerder afgerond en uit deze lijst gehaald (9 december):** R75 (#241, beide migraties live, `anon` kan `email` en
  `phone` niet selecteren), R76 (#239, migratie live), R84 stockfoto's, R39 (SEO), fase 6 van het beheer, C.2 crons,
  A1 (#252), A2 (#249), A10 (autopilot live), taak 16 deel 1 (parser 48 en 49, #250 en #251, pipeline v82 uitgerold) en
  D.1 ronde 2 (#248).
