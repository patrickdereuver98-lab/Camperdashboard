# Lancering 1 januari 2027: statusbord

> Het enige statusbord tot de livegang (besluit R42, 8 november 2026). Wat hier staat, gaat voor statussen elders;
> het [implementatieplan](specs/06-implementatieplan.md) en de [open punten](specs/README.md) blijven het archief.
> Bron van de werkpakketten: [review november](review-2026-11.md) §4 en [review 16 november](review-2026-11-16.md) §6.
> Bijgewerkt: 17 december 2026, 20:00 UTC (backlog 71: stand, blokkades en lanceervoorwaarden opnieuw nagemeten met `health()`, SQL op live, `gh api`, curl en `npm test`); daarvoor 10 december, 3 december (opruimronde) en 1 december (poetsronde, [`plan.md`](../plan.md)). Volgende stand: 18 december, de laatste vóór de bevriezing.
> Dataplan van 20 november 2026 (stand van de data en vijf sporen tot de livegang): [`dataplan-2026-11.md`](dataplan-2026-11.md).

Tekens: ✅ klaar in code (zie kolom Live), 🔄 bezig of deels, ⬜ nog niet begonnen.
Eigenaar: **Agent** bouwt, **Patrick** beslist of zet instellingen.

## Stand 17 december 2026: klaar voor beta testing?

Nagemeten op 17 december 19:57 UTC (live database via `health()` en SQL, GitHub Actions via `gh api`, de site met curl).
Nog niet: drie van de vier blokkades staan nog open en wachten alle drie op Patrick, net als op 10 december. De scraper
(2) draait. Een beta met een paar bekende testers op `camperdashboard.vercel.app` kan technisch al; publiek lanceren niet.

| # | Blokkade | Stand 17 december | Wie |
|---|---|---|---|
| 1 | **Domein** | Ongewijzigd sinds 10 december (curl, 17 december): `vrijstaan.nl` geeft een 301 naar `www.vrijstaan.nl`, dat een 403 geeft (JouwWeb, "Website niet bereikbaar"). De site zelf staat publiek op `camperdashboard.vercel.app` (200) | Patrick: DNS naar Vercel, daarna `NEXT_PUBLIC_SITE_URL` (backlog P1) |
| 2 | **Data ververst niet** | ✅ Opgelost 3 december. 17 december (`health()`): laatste scrape 17:18 UTC, laatste lezing van de gewone lezer 16:07 UTC, 0 vast (`web_stuck`), 0 kernfeiten gewist in 24 uur; crons `scrape`, `scrape-refresh`, `scrape-enqueue` en `stealth-enqueue` staan aan (`cron.job`). Wel: de bewaking faalde op 17 december 09:58 UTC met "Laatste scrape is 52 uur oud": tussen 15 december 06:07 en 17 december is er niets gescrapet, terwijl de cron `scrape` gewoon liep (`cron.job_run_details`: alle runs geslaagd); er stond toen geen werk klaar. Oorzaak niet verder onderzocht | Agent |
| 3 | **Geen back-up** | Ongewijzigd: `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` ontbreken. De wekelijkse run faalt sinds 15 november op de stap "Geheimen aanwezig?" (ook op 6 en 13 december; `gh api`, 17 december). Er is nog nooit een back-up gemaakt | Patrick: twee geheimen zetten (backlog P2) |
| 4 | **Juridisch** | Ongewijzigd (17 december): in `web/src/lib/company.ts` zijn naam, adres, KvK en btw nog `null`; de pagina's tonen "[nog invullen]" | Patrick: gegevens aanleveren (backlog P3) |

Wel in orde op 17 december: `npm test` telt 1.063 tests, alle groen (was 874 op 10 december). CI was groen op de laatste
doorzet naar `main` (#381, 13 december 21:41 UTC) en op de laatste code-merge in `acceptatie` (#378). `health()` om
19:57 UTC: 2.495 gepubliceerd, 1.709 met vertrekregel (68,5%), 1.545 met prijs (61,9%), 0 gewiste kernfeiten in 24 uur,
8 appfouten in 24 uur (was 18). Live staan 146 migraties; `migraties-vergelijk.sh` geeft 0 afwijkingen, hoogste versie
`20261213200000`.

Wat sinds 10 december slechter of groter werd: de Triage Inbox telt 653 open voorstellen (`updates_pending`, was 409),
waarvan 432 ouder dan 7 dagen; besluit P22 in de backlog. Het aantal met vertrekregel daalde van 1.722 naar 1.709, vooral
doordat tijden zonder bron geleegd zijn en plekken zonder kampeerplaats naar concept gingen (backlog 46b, 67d, 67e).

Ook open, niet blokkerend voor een kleine beta: eigen SMTP (inlogmail, P9), het Google-quotum (P19), de 90%-eis (P8).
Crons `ai-lezer` en `review-lezer` staan nog uit (`cron.job`, 17 december); de AI-lezer wacht op het budgetbesluit (P19).

## Besluiten die op Patrick wachten

De volledige, actuele lijst staat in de [backlog](backlog.md) onder "Wacht op Patrick" (P-nummers); de lanceerzone van
het beheer leest die lijst. Hieronder alleen wat de livegang tegenhoudt, nagelopen op 17 december.

| # | Besluit | Stand 17 december | Punten |
|---|---|---|---|
| 1 | **Domein**: is `vrijstaan.nl` van jou en wijst de DNS naar Vercel? | Open: `www.vrijstaan.nl` geeft nog 403 (JouwWeb) | P1, R2 |
| 2 | **Vercel Authentication uit** voor Production | ✅ Gedaan: `camperdashboard.vercel.app` geeft 200 (curl, 17 december) | R1 |
| 3 | **Eigen SMTP** (EU, met SPF/DKIM) en OAuth-sleutels | Open | P9, R10 |
| 0 | **Back-up: geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` zetten** | Open: de run van 13 december faalde weer | P2, R59 |
| 4 | **90%-eis en meer vertrektijden** (mailen naar eigenaren is besloten ja op 20 november, wacht op `outreach_key`, het Resend-domein en een publieke afmeldlink) | Open: 68,5% met vertrekregel, 61,9% met prijs | P8, R16 |
| 5 | **Adres voor de alarmmail** | Open: `private.alarm_run` telt 47 runs, er staat geen adres in `private.alarm_instelling`, dus er ging nog geen mail uit | P24 |

Nieuw uit de review van 16 november (§7 daar, met advies): beschrijving van de website op de plekpagina (R80), foto's van
websites (R90), Archies blokkeren en uit de openbare repo (R81), weringen omzeilen in het bronnenbeleid, Dependabot-meldingen
aan en PR #141 (R91).

Ook alleen Patrick, geen besluit maar wel nodig: naam en contactadres (of postbus) voor `lib/company.ts` (P3), Google-account
beveiligen en wachtwoord minimaal 10 tekens in Supabase (B2, B4, P12), Dependabot-meldingen aanzetten (P4: de API zegt op
17 december nog "Dependabot alerts are disabled for this repository").

Al besloten op 8 november 2026 (agent, op verzoek van Patrick; zie [review november](review-2026-11.md) §6):
prijsbelofte (R22), bevriezen (R41), sturing (R42), README 109, 113, 114 en 115.

## Lanceervoorwaarden (PRD)

| Voorwaarde | Stand | Wat ontbreekt |
|---|---|---|
| 1. Juridisch en beheer | 🔄 Teksten klaar (1 december) | **17 december: nog open zijn de bedrijfsgegevens (`null` in `lib/company.ts`, P3), het domein (P1), de back-up (nooit gemaakt, P2) en R90 (bronnen op de privacypagina, P5 en P6). Wel live op 17 december: tweestap voor beheer (`is_admin()` vraagt aal2, migratie `20261124100000` staat in `schema_migrations`; op 13 december stond die nog bewust uit, P16) en de contactvelden zijn dicht voor `anon` (0 kolomrechten op `email` en `phone`, migratie `20261208170100`).** Eerder: juridische pagina's en FAQ naast de code gelegd en bijgewerkt, account verwijderen werkt weer, bewaartermijn Google-reviews (README 146). Nog open: bedrijfsgegevens leeg in `lib/company.ts` (Patrick), domein en contactadres. Vercel-login is uit (3 december: `camperdashboard.vercel.app` geeft 200). B1 dicht. Bewaartermijnen draaien. Nieuw: geen enkele back-up (R59), privacyverklaring noemt niet alle bronnen (R90) |
| 2. Kernbelofte | 🔄 Deels | **17 december (`health()`, 19:57 UTC): 2.495 gepubliceerd, 1.709 met vertrekregel (68,5%), 1.545 met prijs (61,9%); 1.079 concept (`private.plekken_dagstand`, 16 december).** Wat mist: de lat van 80% met vertrekregel (sprintplan) en het besluit over de 90%-eis (P8); volgens de dekking van 13 december ([verslag](data/dekking-2026-12-13.md)) komt er met de regels van nu vóór 1 januari hooguit ±70%. Steekproef D.1: vast 97% juist (rondes 2 tot en met 6). 10 december: 2.502 gepubliceerd, 1.722 met vertrekregel (68,8%), 1.490 met prijs (59,6%). Het percentage met vertrekregel is lager dan op 3 december omdat er plekken bij zijn gekomen. Eerdere stand, 3 december: 2.385 gepubliceerd, 1.699 met vertrekregel (71%), 1.386 met prijs (58%); scraper stil sinds 20 november (README 151, op 3 december hersteld). 18 november: Zonder vertrektijd 25 plekken, waarvan 20 door beheer bevestigd na lezing van de eigen site (was 0 van 32). 1.438 van 2.164 met vertrekregel (66%), prijs 1.115 (52%) na het legen van foute waarden. Stealth-lezer gerepareerd in #150, nog niet live. Besluit over de 90%-eis bij Patrick |
| 3. Kwaliteit | 🔄 Niet aangetoond | **17 december: geen nieuwe meting sinds 11 december. Laatste stand ([verslag](lab-meting-2026-12-11-productie.md)): LCP onder 2,5 s terugkerend op 3 van 6 en eerste bezoek op 4 van 6; plekpagina (2,8 en 2,9 s) en Mijn reis (2,6 en 2,8 s) halen het niet; CLS en axe overal in orde. Wat mist: de plekpagina (besluit P26) en Mijn reis, en een meting op een vaste machine (3.3).** **10 december, productie ([verslag](lab-meting-2026-12-10-productie.md)): LCP onder 2,5 s op 3 van 6 pagina's, CLS onder 0,1 en axe 0 meldingen op alle pagina's.** Productie is nu wel meetbaar (de site staat publiek). Oudere metingen: Lab 16 november (trage 4G, CPU x4, 390 px): LCP onder 1,5 s behalve Mijn reis (2,9 s), TBT start 675 ms, Mijn reis 1.268 ms (R65); axe 0 meldingen op 8 pagina's in licht en donker. Eerder, lab na golf 2: plekpagina TBT 229 ms en LCP 1,1 s, start TBT 179 ms, zoeken TBT 594 ms en LCP 3,0 s (te hoog). WCAG AA-punten uit de review gebouwd. |

## Live gezet na het samenvoegen van PR #143 en #144 (8 november 2026)

**Gedaan (agent, 8 november ±14:00 UTC):** stap 1 tot en met 3 hieronder. Alle 11 migraties toegepast en met de versie
van het bestand vastgelegd in `schema_migrations`; pipeline live als versie 65 (parser 45, stub op commit `d6d3bd7`),
`push` als versie 2; beide starten op en weigeren zonder sleutel. Gecontroleerd: `anon` en `authenticated` lezen
`author_email` en `admin_note` niet meer, de oude `submit_review` met e-mailadres is weg, `health()` geeft 2.182
gepubliceerd, 1.444 met vertrekregel, 1.188 met prijs. `get_advisors` (security): alleen de bekende, bewuste meldingen
plus HIBP (B4, Patrick). `20261108100000_bronnen_en_claims` blijft bewust uit (R41). Stap 4 en 5 blijven bij Patrick.

Volgorde zoals uitgevoerd:

1. Migraties in deze volgorde toepassen (`apply_migration`). Op 8 november stond geen ervan live; de laatste live
   migratie is `20261102132558_marketing_dashboard`.
   - `20261106100000_reviews_kolomrechten` (R9, B1, B12 deels, B19; heeft de nieuwe beheerpagina nodig)
   - `20261106100100_is_admin_rol` (R14, B2)
   - `20261106100200_eigenaar_inbox_bevestiging` (R12)
   - `20261106100300_inzendingen_overnemen` (R26)
   - `20261106100400_inzendingen_limiet` (R11)
   - `20261106100500_push_bekende_diensten` (SEC-13)
   - `20261106200000_health_en_ops_probe` (R1 probe, R3)
   - `20261106200100_cron_rustiger_en_opschonen` (R7; haalt ook de dode cron `retention-cron-log` weg)
   - `20261106200200_publicatiedrempel` (README 38)
   - `20261106300000_controledatum_kernvelden` (R20)
   - `20261107120000_doorkliks_website_telefoon` (R45; tot dan toont Statistieken "Onbekend" bij Website en Gebeld)
2. Edge function `pipeline` uitrollen met parser 45 (R17 tot en met R21, nacontrole prijzen; was versie 64, nu 65) en `push` (was
   versie 1, nu 2). De nieuwe versienummers in het implementatieplan zetten.
3. Controleren met SQL: `anon` mag `reviews.author_email`, `admin_note` en `user_id` niet meer lezen; de oude
   `submit_review` met `p_author_email` is weg; `public.health()` bestaat; `is_admin()` kijkt naar de rol; cron
   `retention-cron-log` is weg. Daarna `get_advisors` (security).
4. GitHub (Patrick): "Allow GitHub Actions to create pull requests" aan, of laten zoals het is (Snapshot pusht dan de
   branch en meldt dat); geheimen voor Marketing zetten of de workflow laten overslaan.
5. Vercel (Patrick): `NEXT_PUBLIC_SITE_URL` zetten zodra het domein vaststaat.

## Fase 0: veilig en zichtbaar (6 tot en met 13 november)

| Werkpakket | Status | Eigenaar | Live | Rest |
|---|---|---|---|---|
| 0.1 Bereikbaar (R1, R2) | 🔄 | Patrick | Deels | 17 december (curl): ongewijzigd, `www.vrijstaan.nl` 403 en `camperdashboard.vercel.app` 200 (P1). 3 december: Vercel-login is uit, de site staat publiek op `camperdashboard.vercel.app`. Nog: domein (`vrijstaan.nl` wijst naar JouwWeb), DNS, `NEXT_PUBLIC_SITE_URL`. Code: ops-probe telt alleen 200 als goed, build waarschuwt zonder site-adres |
| 0.2 Besluiten (R16, R22, R41, R42) | 🔄 | Patrick | n.v.t. | R22, R41 en R42 besloten op 8 november; R16 open |
| 0.3 Juridisch (lanceervoorwaarde 1) | ⬜ | Patrick + Agent | Nee | Naam en contactadres aanleveren; agent vult `lib/company.ts` |
| 0.4 Datalek (R9, B1, B19) | ✅ | Agent | Ja, 8 nov | `anon` en `authenticated` lezen `author_email` en `admin_note` niet meer |
| 0.5 Geen foute feiten (R17, R20, R21, R44) | 🔄 | Agent | Code ja; data deels | **Wat mist (17 december):** de plekken die nog op een oudere parser staan opnieuw lezen (B.4: na portie 4 van 12 december is er geen portie 5 gedraaid, geen verslag in `docs/data/`) en de laatste fout in Zonder vertrektijd (D.1, 27 van 28). De stealth-lezer draait weer (A.2). Code live, maar op 16 november pas bij 149 van 2.176 plekken toegepast: de stealth-lezer staat stil sinds 9 november (R58). Stockfoto's (R84) opgeruimd op 8 december: 0 in `photos` en `image_url`, was 4 en 14 bij gepubliceerde plekken (back-up `private.r84_stockfotos_20261208`, SQL in `docs/data/r84-stockfotos-2026-12-08.sql`) |
| 0.6 Eerlijke teksten (R22, R37) | ✅ | Agent | Ja, 8 nov | SEO-titel, deelafbeelding, vertrouwensregel, "Hoe het werkt" en welkomstuitleg zeggen "met de toeslagen die we kennen" of "incl. toeristenbelasting" |
| 0.7 Ruis weg (R1, R3, R4) | ✅ | Agent + Patrick | Ja, 8 nov | Zie stap 4 hierboven voor Patrick |
| 0.8 Kleine schermen (R27) | ✅ | Agent | Ja, 8 nov | Geen |

## Fase 1: kernbelofte en betrouwbaarheid (14 november tot en met 4 december)

| Werkpakket | Status | Eigenaar | Live | Rest |
|---|---|---|---|---|
| 1.1 Meer vertrektijden (R16, R48) | 🔄 | Agent + Patrick | Ja, 8 nov | R48 gebouwd (oproep "Vertrektijd doorgeven", "Klopt dit niet?" per cel, bevestiging met termijn). Uitvoering van R16 wacht op het besluit |
| 1.2 Juiste feiten (R18, R19, R23, R25, R47) | 🔄 | Agent | Deels | **Wat mist (17 december):** 3 verdachte prijzen volgens `price-check.ts` op niet-verborgen plekken (`private.plekken_dagstand`, 16 december; lat 0) en 653 open voorstellen in de Triage Inbox (P22). 16 november: 58 campings onder € 8, niet 18; 40 prijzen gelijk aan een toeslag; correcties niet beschermd tegen de scraper (R60, R61). Stand 8 november: nacontrole 8 november: R18 3 van 3 goed; R19 14 van 29 fout, R47 92 van 136 fout; 42 gecorrigeerd, 64 geleegd (back-up `private.nacontrole_20261108`). Parser 45 live, zodat een nieuwe scrape ze niet terugzet. Nog 18 campings onder € 8 niet te controleren: nakijken in Beheer. **9 december (B6, backlog 20):** alle 70 verdachte prijzen (regel `price-check.ts`) in de bron nagelopen: 46 bevestigd (23 met de toeslag per persoon aangevuld of rechtgezet), 10 gecorrigeerd, 14 geleegd, alles met slot in `sources.beheer`; Verdachte prijzen in Beheer toont 0 open ([verslag](data/verdachte-prijzen-2026-12-09.md), back-up `private.b6_prijzen_20261209`). **12 december (backlog 46):** de 39 gepubliceerde prijzen gelijk aan een toeslag in de bron nagelopen: 30 gecorrigeerd (bij 23 stond de prijs voor 2 personen ook als toeslag per persoon, het totaal was daardoor ongeveer drie keer te hoog), 9 bevestigd, alle 39 op slot ([verslag](data/prijs-gelijk-aan-toeslag-2026-12-12.md), back-up `private.b46_prijs_toeslag_20261212`). **12 december (46b en 46c):** vertrektijden naast hun bronzin en het citaat van de AI-lezer nagelopen: met #332 samen 16 plekken rechtgezet of geleegd, alles op slot ([verslag](data/vertrek-ai-citaten-2026-12-12.md)); de AI-lezer weigert zulke zinnen voortaan |
| 1.3 Meten wat telt (R45, R46) | ✅ | Agent | Gebouwd, niet gemeten | Migratie `20261107120000`. 0 doorkliks tot de site publiek is; geen doelwaarde (R86) |
| 1.4 Fouten zien (R3, R7) | 🔄 | Agent | Deels | **17 december (`gh api`, SQL):** de bewaking draaide op 16 en 17 december 6 keer (5 geslaagd; 17 december 09:58 UTC faalde hij terecht op een scrape van 52 uur oud). Wat mist: het adres voor de alarmmail (P24; `private.alarm_run` telt 47 runs zonder mail) en een externe uptime-check (C.3). `health()` zag op 16 november een stil kanaal pas na dagen (stealth-lezer 6,8 dagen), monitor draait ±4 keer per dag (R64, R89). **10 december (D2):** `web_last` bleek niet per kanaal (de stealth-lezer vinkt ook de wachtrij van de gewone lezer af; die las zelf voor het laatst op 8 december). Nu per kanaal het werk dat klaarstaat: de bewaking faalt na 3 uur (gewone lezer) of 24 uur (stealth-lezer), het lampje Laatste lezing kleurt mee (migratie `20261210040000_leeskanalen`, live na samenvoegen). Nog open: de bewaking draait door GitHub maar ±2 keer per dag (16 runs van 3 tot en met 9 december). **12 december (taak 48):** `web/scripts/alarm.mjs` in de bewaker-run (elk uur) mailt via Resend bij een nieuw of opgelost alarm (stil kanaal, site, back-up); live na merge, mail pas na het adres (P24) |
| 1.5 Herbouwbaar (R5, R6, R40) | 🔄 | Agent + Patrick | Deels | Nulmigratie en herbouwtest in CI groen; 17 december 146 migraties live, 0 afwijkingen met de repo (`migraties-vergelijk.sh`). Wat mist: de back-up, nog nooit gemaakt (run van 13 december faalde op de geheimen, P2, R59), `auth.identities` en storage-bestanden niet mee, herstelcommando in het draaiboek klopt niet (R67, R89); `baseline/cron.sql` zet het oude ritme terug |
| 1.6 Inloggen en mail (R10, R2) | ⬜ | Patrick + Agent | Nee | Wacht op besluit 1 en 3 |
| 1.7 Niets kwijt (R24, R28, R29, R54) | ✅ | Agent | Ja, 8 nov | Geen |

## Uit de review van 16 november: eerst de keten (17 november tot en met 6 december)

Gaat vóór de rest van fase 1 en 2. Volgorde: eerst beheer beschermen en meten, dan pas herlezen. Details in
[review 16 november](review-2026-11-16.md) §6.

| Werkpakket | Status | Eigenaar | Rest |
|---|---|---|---|
| A.1 Back-up maken en openen (R59) | ⬜ | Patrick | Geheimen zetten, workflow starten |
| A.2 Stealth-lezer repareren, zelfstart begrenzen (R58, R72) | ✅ | Agent | PR #150 samengevoegd. 17 december: cron `stealth-enqueue` staat aan (dagelijks 05:23 UTC), de workflow draait 3 keer per dag en slaagt; er staat niets klaar (`stealth_open` 0), laatste stealth-lezing 13 december |
| A.3 Beheerslot voor bevestigingen en nacontrole (R61) | ✅ | Agent | PR #151 samengevoegd, migratie `20261118100000` live |
| A.4 Zonder vertrektijd: 32 plekken met de hand (R56) | ✅ | Agent | Live 18 november: 20 bevestigd en 3 voorwaardelijk na lezing van de eigen site; 3 naar hun echte vaste tijd (Gideonse 11:00, Heiderust 12:00, Mastendol 12:00), 4 naar onbekend; 2 niet te bevestigen (Duynparc, Landgoed Jonker). Op slot; back-up `private.a4_vertrek_20261118` |
| A.5 Risicogroepen foute vertrektijden en prijzen nalopen of legen (R57, R60) | ✅ | Agent | Live 18 november: 14 vertrektijden uit aankomst-, huur- of toeslagzinnen geleegd, Willemshoeve naar 11:00; 59 prijzen geleegd (gelijk aan een toeslag, camping onder € 8 zonder akkoord, € 75), 5 gecorrigeerd; alles op slot. 12 plekken onder de drempel (nu concept). Back-up `private.a5_kernfeiten_20261118`. Nog open: 32 bronzinnen met twee tijden (B.3) |
| A.6 Beloftes op start en FAQ, standaard 11:00 weg (R66, R83) | ✅ | Agent | PR #153 samengevoegd; FAQ live bijgewerkt op 18 november |
| B.1 Wislog, momentopname, `health()` per kanaal (R62, R64) | ✅ | Agent | Inhoud van #155 zit in main, migratie `20261118200000` live |
| B.2 Gouden set en lezer in CI (R69) | ✅ | Agent | 20 november: 23 echte pagina's in `web/tests/golden/`, stealth-lezer in CI. `test_merge.ts` nog niet (heeft invoerlijsten nodig) |
| B.3 Extractor met context en prijsetiketten (R63, R60) | ✅ | Agent | Parser 46 (20 november): gouden set van 16/23 vertrek en 11/20 prijs naar 23/23 en 20/20; live als pipeline 68 |
| B.4 Herlezing in porties (R58, R62) | 🔄 | Agent | **Wat mist (17 december):** portie 5. De voorwaarde van portie 4 (backlog 82) is gemerged (#346, 12 december) en backlog 95 (bronpagina van de vertrekregel bewaren, #378) ook, maar een portie 5 is niet gedraaid (geen verslag in `docs/data/`). 20 november: parser 47 live (pipeline 69, nu 70 met AI-lezer en herlees-rem). Portie 1 (200) 3,5% gewist; portie 2 gepauzeerd bij 6,4%: 25 regels teruggezet uit het veldlog. Migratie `20261120500000`: vertrekregel nooit stil wissen, wissen wordt een voorstel. Daarna verder met de overige 250 (gewone lezer) en de stealth-plekken (200 in de wachtrij). **3 december:** gepauzeerd sinds 20 november; ±2.800 plekken nog op een oudere parser. PR #215 laat ook prijs, seizoen en open hele jaar nooit stil wissen (README 151); live en weer aan sinds 3 december 12:43 UTC (eerste 92 lezingen: 0 kernfeiten gewist). Stealth-plekken na een rustige eerste dag. **9 december (B1, PR #256):** gerichte portie van 345 plekken (200 gepubliceerd) zonder prijs of vertrekregel met parser 49: na 270 gelezen 1,5% met een gewist kernfeit (alle als voorstel), 4 vertrekregels en 9 prijzen erbij, 10 plekken met een verdwenen persoonstoeslag (backlog 35). **9 december (taak 35):** 18 plekken nagelezen, 9 rechtgezet met citaat; het wissen van alle toeslagen bij een blijvende prijs wordt een voorstel (migratie `20261209110000`, live na samenvoegen). **11 december (T6, backlog 55, [verslag](data/herlees-portie-3-2026-12-11.md)):** portie 3 met parser 50, 200 plekken op parser 43 zonder prijs: 198 gelezen, 14 prijzen erbij, 14,6% met een wis-voorstel (lat niet gehaald, 0 stil gewist), 6 directe leesfouten in seizoen en vertrek teruggezet; geen portie 4 vóór parser 51 (backlog 63). **12 december (T3, backlog 66, [verslag](data/herlees-portie-4-2026-12-12.md)):** portie 4 met parser 51, 200 plekken op parser 45 of ouder: 190 gelezen, 11 prijzen erbij, 23,7% met een wis-voorstel (lat niet gehaald, 0 stil gewist; 36 keer de vertrekregel uit een lezing zonder de pagina met de oude zin), 9 directe leesfouten teruggezet, 97 nieuwe voorstellen: geen portie 5 vóór backlog 82 |
| B.5 Niets stil weggooien (R68, R71, R72, R73) | ✅ | Agent | PR #156 samengevoegd, migratie `20261118300000` live, cron `discover` draait; R72 in #150 |
| Next.js 16.4.6 tegen twee middelzware cachelekken | ✅ | Agent | PR #154 samengevoegd |
| C.1 Mijn reis snel en offline (R65) | 🔄 | Agent | **Wat mist (17 december):** de lat op productie; de laatste meting (11 december, [verslag](lab-meting-2026-12-11-productie.md)) gaf 2,6 en 2,8 s. **9 december (taak 7 deel 1, [verslag](lab-meting-2026-12-09-mijn-reis.md)):** alleen de eigen plekken ophalen, al vanuit de HTML; de hele lijst pas bij Langs de route of een te lange dag. Lab lokaal met 5 stops LCP 4,9 → 2,7 s, TBT 376 → 216 ms; lege reis 2,6 s zonder de lijst van 308 kB. **Deel 2 (avond):** `motion` (50 kB) komt pas na het laden binnen; met 5 stops LCP 2.888 → 2.520 tot 2.600 ms. Onder 2,5 s nog niet aangetoond: rest is de app zelf (tabs apart laden, nieuwe taak). **Deel 3 (nacht):** de tabs Kaart, Kosten en Uitgaven en het punt kiezen laden apart, de maplibre-CSS (11 kB, blokkeerde het tekenen) niet meer vooraf; met 5 stops LCP 2.548–2.584 → 2.428–2.480 ms over drie rondes, lege reis 2.420 → 2.276 ms. **Lat van 2,5 s lokaal gehaald**; productie meten na de release (P21). Productie 10 december, met deel 1 en 2 ([verslag](lab-meting-2026-12-10-productie.md)): lege reis 2.536 ms (was 3.008), met 5 stops 2.944 ms; deel 3 gaat mee met de volgende doorzet. Offline werkt als voorheen (tabs worden na het laden alvast opgehaald) |
| C.2 Back-up compleet, crons als migratie, constraints (R67, R79) | 🔄 | Agent | Constraints in migratie `20261120100000` live. **Crons en versies klaar op 8 december:** migratie `20261208100000_cron_gelijk_aan_live` (27 taken, op live een no-op, versie vastgelegd), herbouwtest vergelijkt het cron-rooster met `baseline/cron-live.txt`, `baseline/cron.sql` ververst. Twee bestanden hernoemd naar hun live versie (`20261120500000_vertrek_niet_stil_wissen`, `20261127104847_faq_nieuwe_knoppen`) en de zeven Google-migraties (`20261121*`, `20261122*`, objecten stonden al live) in `schema_migrations` vastgelegd; `web/scripts/baseline/migraties-vergelijk.sh` geeft 0 afwijkingen (bewust niet live: `bronnen_en_claims`, `beheer_alleen_met_tweestap`). Back-up (geheimen, P2) nog open |
| C.3 Draaiboek, uptime-check, Dependabot (R89, R91) | 🔄 | Agent + Patrick | Herstelcommando in het draaiboek gecorrigeerd (8 december: `.tar.gpg`, inhoud en wat ontbreekt). Scenario's (stilgevallen lezer, foute vertrektijden, verlopen geheim, datalek) en geheimentabel staan sinds 8 december in het draaiboek §8 (vervaldata invullen: Patrick). Open: externe uptime-check, Dependabot-meldingen aanzetten (Patrick, P4; op 17 december nog uit volgens de API) |
| C.4 Privacy, bronnen, limieten (R75, R76, R77, R90) | 🔄 | Agent | **17 december:** `20261208170100_contactvelden_dicht` staat live, `anon` heeft 0 kolomrechten op `places.email` en `places.phone`. Wat mist: R90 (bronnen op de privacypagina en de weringen, P5 en P6) en de git-geschiedenis van `snapshot.json` (P14). R75 cookietabel klaar (8 december gecontroleerd: elke opslagsleutel in de code staat in de tabel); contactvelden voor `anon`: code en migraties klaar op 8 december (migratie `20261208170000` live, `20261208170100` sluit de kolommen na merge en uitrol van de code, Patrick akkoord 8 december); `snapshot.json` sinds 9 december zonder `email` en `phone` (backlog 21), de geschiedenis staat open als P14. Bewaartermijnen voor `audit_log` (24 maanden), `verwijderde_plekken` (6 maanden volledig, 24 maanden spoor zonder persoonsgegevens) en `admin_logs` (al in `ops_probe`) gebouwd 10 december (backlog 32), live na merge. R77 klaar en live 7 december (migratie `20261207090000`: "volgens n bezoekers" telt alleen verwerkt). R76 gebouwd en live (8 december, migratie `20261208150000`; security-review verwerkt): limiet per afzender (IP per dag gehasht met dagzout, IPv6 per /56) vóór de globale grens, op 11 december live gecontroleerd dat de header aankomt en niet te vervalsen is (backlog 2: vervalste `x-forwarded-for`, `x-real-ip`, `true-client-ip` en `forwarded` tellen in dezelfde emmer, een vervalste `cf-connecting-ip` weigert Cloudflare met 403; [verslag](beveiliging/afzenderlimiet-2026-12-11.md)). R90 open |
| D.1 Tweede steekproef van 30 plekken vóór de livegang | 🔄 | Agent | **12 december, ronde 6** ([verslag](data/steekproef-2026-12-12-ronde6.md)): 30 plekken alleen uit vast, 27 juist, 0 fout (2 twijfel: een vakantiepark zonder kampeerplaats en een terrein met twee tijden per seizoen, 1 niet leesbaar). **Rondes 2 tot en met 6 samen (150 plekken): vast 99 van 102 = 97% (interval 92 tot 99%): de lat van 90% is gehaald, ook met de ondergrens.** Wat D.1 nog op 🔄 houdt: Zonder vertrektijd 27 van 28 (lat 100%; de ene fout is hersteld en de laag is helemaal gelezen). Zeven live waarden rechtgezet met back-up, Residence de Eese naar concept. **12 december, ronde 5** ([verslag](data/steekproef-2026-12-12.md)): vaste vertrektijd 22 van 22 juist (3 twijfel: twee plekken zonder kampeer- of camperplaats en een evenementencamping, 1 niet leesbaar), Zonder vertrektijd 4 van 4: die laag is daarmee helemaal gelezen. **Rondes 2 tot en met 5 samen (120 plekken): vast 72 van 75 = 96% (interval 89 tot 99%), Zonder vertrektijd 27 van 28.** Lat van 90% gehaald, ondergrens nog net onder 90% (nog één ronde van 30 vaste plekken). Zes live waarden rechtgezet met back-up (ook Hunzedal en Roompot Kamperland: campingtijd 11:00 in plaats van 10:00), Schuttenbelt en De Ruif (alleen huurverblijven) naar concept. **11 december, ronde 4** ([verslag](data/steekproef-2026-12-11.md)): vaste vertrektijd 16 van 17 juist (2 twijfel), Zonder vertrektijd 8 van 9 (eerste fout in deze laag: Duynparc Soest, "komen en gaan wanneer u wilt" terwijl de campingpagina 11:00 noemt). **Rondes 2, 3 en 4 samen (90 plekken): vast 50 van 53 = 94% (interval 85 tot 98%), Zonder vertrektijd 23 van 24 = 96%.** Lat van 90% gehaald, ondergrens nog onder 90% (nog ±2 rondes); lat van 100% voor Zonder vertrektijd niet gehaald. Zeven live waarden rechtgezet met back-up, De Tovertuin (alleen huuraccommodaties) naar concept. **9 december, ronde 3** ([verslag](data/steekproef-2026-12-09.md)): vaste vertrektijd 17 van 17 juist (1 twijfel), Zonder vertrektijd 9 van 9 (1 twijfel). **Rondes 2 en 3 samen (60 plekken): vast 34 van 36 = 94% (interval 82 tot 98%), Zonder vertrektijd 15 van 15 met 5 keer twijfel.** Lat van 90% gehaald, ondergrens nog onder 90%. Drie live waarden rechtgezet (verhuur- of staanplaatstijd in plaats van de camperplaats). **8 december** ([verslag](data/steekproef-2026-12-08.md)): 17 van 19 (89%). Herhaalbaar met `web/scripts/steekproef.mjs`; volgende ronde na de herlees-portie met parser 49 (backlog 19) |

## Fase 2: gebruik, ontwerp en snelheid (5 tot en met 18 december)

| Werkpakket | Status | Eigenaar | Live | Rest |
|---|---|---|---|---|
| 2.1 Eén merk (R49, R50, R52, R53) | ✅ | Agent | Ja, 8 nov | Hoofdactie op de start zonder schaduw (stijlgids §7) |
| 2.2 Toegankelijk (R30, R31) | ✅ | Agent | Ja, 8 nov | Geen. Admin-`Segmented` gebruikt sinds de beheerronde `aria-pressed` op knoppen (`web/src/app/admin/ui.tsx:126`, gecontroleerd 11 december) |
| 2.3 Snel op 4G (R33 tot en met R36) | 🔄 | Agent | Ja, 8 nov | **Wat mist (17 december):** plekpagina en Mijn reis onder LCP 2,5 s op productie (11 december: 2,8 tot 2,9 s en 2,6 tot 2,8 s; zie 3.3 en P26). R34 en R35 af; R33 en R36 zo ver als besloten (README 114 en 115). Zoeken haalde het doel toen nog niet (TBT 594 ms, LCP 3,0 s). Ronde 30 november (lab, offline build, 412 px, 1,6 Mbit/s en 150 ms, CPU 4×, mediaan van 3): motion uit de bundel van zoeken (filterchips met CSS, 266 → 212 kB JS), galerijfoto 2 en verder pas na foto 1 of bij vegen (plek-LCP 4,2 → 3,1 s), grote bestemmingstegels op de start met voorrang (LCP 3,3 → 2,4 s). Daarna foto's op maat (`PlacePhoto`, `<picture>` met een telefoonbron, naturalWidth blijft de echte breedte): zoekrij op de telefoon 320 px breed in plaats van 640, galerij op de telefoon 960 in plaats van 1280, vakjes van 64 px 320. Zoeken: foto's 631 → 204 kB, LCP 4,5 → 3,5 s; plekpagina: foto's 436 → 278 kB, LCP 3,1 → 2,6 s. Zoeken haalt LCP < 2,5 s nog niet: `/api/places` (261 kB br) deelt de lijn met de eerste foto's. **9 december (taak 8, [verslag](lab-meting-2026-12-09.md)):** de 4,0 s van zoeken was de cookiebalk, die pas na de hydratatie verscheen (het meetscript zette een verkeerde versie van de cookiekeuze). De balk staat nu in de HTML (script in `<head>` verbergt hem voor wie al koos) en de plekkenlijst komt in drie pagina's tegelijk van Supabase. Lab lokaal: zoeken eerste bezoek 3.296 → 796 ms, terugkerend 1.076 ms. Productie terugkerend nog 2.728 ms (server ±1 s voor de eerste plekken); opnieuw meten na de release. **10 december, productie na de doorzet ([verslag](lab-meting-2026-12-10-productie.md)):** zoeken haalt het doel, eerste bezoek 4.040 → 1.072 ms, terugkerend 2.728 → 2.376 ms. Start (3,7 s, foto; backlog 38), plekpagina (2,7 tot 2,8 s; backlog 39) en Mijn reis (2,5 tot 2,9 s; deel 3 nog niet op productie) halen het nog niet. **Start (T5, [verslag](lab-meting-2026-12-10-start.md)):** de LCP-foto deelde de lijn met 8 lazy-foto's en een tweede foto met voorrang; nu één foto met voorrang, de rest na `load`, en een uitsnede op maat voor de telefoon. Lab lokaal 2,1 → 1,5 s; productie meten na de doorzet |
| 2.4 Reizen zonder wrijving (R51, R54) | ✅ | Agent | Ja, 8 nov | Geen |
| 2.5 Inbox en limieten (R11 tot en met R14, R26) | ✅ | Agent | Ja, 8 nov | Geen |
| 2.6 Vindbaar (R38, R39) | ✅ | Agent | Ja, 8 nov | R38 en R39 af; per punt nagelopen op 8 december ([controle](review/seo-r39-controle.md)). Rest: zachte 404 op onbekende slugs (README 49) |
| 2.7 Gebaren en lijst (UX-audit november G1, G2, K1; [audit](audit-ux-2026-11.md)) | ✅ | Agent | Ja | Terug sluit de sheet, tik op het actieve tabblad, "Toon meer" onthouden. Gebouwd op verzoek van Patrick (18 november) ondanks de bevriezing; geen data of schema. Overige auditpunten na 1 januari |
| 2.8 Rest van de UX-audit (zoekvak, kaart, plekpagina, Mijn reis, PWA; [audit](audit-ux-2026-11.md)) | ✅ | Agent | Ja | Versie 0.9.1. Op verzoek van Patrick (18 november). Geen data of schema. Statusbalk van de iPhone wacht op de test op een echt toestel (3.2) |
| 2.9 Routeplanner Mijn reis (opdracht Patrick 19 nov, buiten de bevriezing: README 133) | ✅ | Agent | Ja | `ORS_API_KEY` in Production nakijken (README 134); testen op een echte iPhone (slepen, 3.2) |

## Fase 3: bevriezen en live (19 tot en met 31 december)

| Werkpakket | Status | Eigenaar | Rest |
|---|---|---|---|
| 3.1 Alleen fixes, geen nieuwe functies of ontwerpwijzigingen | ⬜ | Agent | Vanaf 19 december |
| 3.1a Poetsronde: volledige e2e-sweep, juridische pagina's, FAQ, handleiding (1 december) | ✅ | Agent | Zie `plan.md` §9; open punten voor Patrick in README 146 |
| 3.2 Testplan op een echte iPhone (Safari) en Android (Chrome): PRD-acceptatiecriteria en de vijf persona-reizen | ⬜ | Patrick + Agent | Kan nu al op `camperdashboard.vercel.app` (publiek, gecontroleerd op 3 december) |
| 3.3 Lab-meting op productie: LCP < 2,5 s en CLS < 0,1 op start, zoeken, Zonder vertrektijd, plekpagina en Dichtbij; axe 0 meldingen | 🔄 | Agent | **Wat mist (17 december):** de plekpagina haalt LCP 2,5 s niet (laatste meting 11 december: 2,8 en 2,9 s; besluit P26), en een herhaling op een vaste machine. Geen nieuwe meting sinds 11 december. Eerste meting 8 december ([verslag](lab-meting-2026-12-08.md)): CLS 0,000 en axe 0 meldingen op 6 pagina's; LCP onder 2,5 s op 2 van 6 (Zonder vertrektijd 2,2 s, Dichtbij 1,1 s), niet op start 3,2 s, zoeken 4,0 s, Mijn reis 3,5 s, plekpagina 2,9 s. Meetomgeving wijkt af van eerdere metingen; herhalen op een vaste machine met script `web/scripts/lab-meting.mjs`. **9 december ([verslag](lab-meting-2026-12-09.md)):** het script mat de cookiebalk mee (versie 1 in plaats van 2026-10); hersteld, met kolom LCP-element en stand `--eerste-bezoek`. Productie terugkerend: start 3,9 s, zoeken 2,7 s, Uitslapers 2,2 s, Dichtbij 1,1 s, Mijn reis 3,0 s, plekpagina 2,9 s; eerste bezoek zoeken 4,0 s (cookiebalk, opgelost in taak 8). CLS 0 en axe 0. **10 december, na de doorzet ([verslag](lab-meting-2026-12-10-productie.md)):** LCP onder 2,5 s op 3 van 6, terugkerend en eerste bezoek (was 2 van 6): zoeken 2,4 en 1,1 s, Zonder vertrektijd 1,9 en 2,2 s, Dichtbij 1,0 en 1,0 s; nog niet start 3,7 s, plekpagina 2,7 en 2,8 s, Mijn reis 2,5 en 2,8 s. CLS onder 0,1 en axe 0 meldingen op alle pagina's in beide standen. Productie-controle: 1 serverfout van de site sinds de uitrol (was 14 in de dag ervoor), plekgegevens 60 van 60 gelijk aan de database. **Plekpagina per bestand (taak 54, [verslag](lab-meting-2026-12-10-plekpagina.md#taak-54-per-bestand-10-december-2015-utc)):** lokaal LCP 2.588 ms; geen overbodig script van ≥ 20 kB vóór de foto (de grote zijn `react-dom` en de Next-runtime), wat later kan is samen ±21 kB (±100 ms). Afsluiten als niet te halen in het lab is aan Patrick (P26). **11 december, na de doorzet van 10 december ([verslag](lab-meting-2026-12-11-productie.md)):** de start haalt de lat op productie (2,0 s, was 3,7 s); LCP onder 2,5 s terugkerend op 3 van 6 (zoeken 2,55 s, net erboven, binnen de ruis), eerste bezoek op 4 van 6; nog niet plekpagina 2,8 en 2,9 s en Mijn reis 2,6 en 2,8 s. CLS onder 0,1 en axe 0 overal; `/` 0 keer #418, geen fouten in `app_logs` sinds de uitrol |
| 3.4 Hersteloefening van de back-up in een tweede gratis project | ⬜ | Agent + Patrick | Na 1.5 |
| 3.5 Search Console aanmelden, sitemap insturen | ⬜ | Patrick | Domein |
| 3.6 De drie lanceervoorwaarden hierboven afvinken | ⬜ | Patrick | Alles hierboven |

## Spelregels tot 1 januari

- Alleen werk voor een lanceervoorwaarde of een Kritiek- of Hoog-punt (R41). Marketingdashboard en Mission Control
  blijven aan, zonder vlag: alleen beheer ziet ze, bezoekers merken er niets van.
- Elke PR noemt het R-nummer of backlognummer en heeft een test. Alle werk gaat als PR naar `acceptatie`, nooit
  rechtstreeks naar `main`; elke avond zet een doorzet-PR `acceptatie` door naar `main` (laatste: #381, 13 december) en
  een sync-PR trekt `acceptatie` daarna weer gelijk (#382). Wat hier eerder stond (alles rechtstreeks naar `main`,
  `acceptatie` vervallen met #214, README 150) geldt sinds de autopilot van december niet meer. Migraties pas live na
  samenvoegen.
- Vanaf 19 december (bevriezing, 3.1) alleen fixes; of data-runs mogen doorgaan is besluit P28.
- Werk dit bord bij in dezelfde commit als het werk. De README splitsen en het implementatieplan inkorten gebeurt pas
  in fase 4 (R42).
