# Open punten, op volgorde van belang

Bijgewerkt: 13 december 2026 (19 dagen tot de livegang op 1 januari 2027; de bevriezing begint op zaterdag 19 december, over 6 dagen). De briefing-run van 06:41 UTC werkt dit bestand elke dag bij: afgerond gaat weg of naar "Gedaan", nieuwe punten komen op de juiste plek, de dagen tot de livegang worden herberekend. De vragen zelf staan woordelijk in [backlog.md, "Wacht op Patrick"](backlog.md).

## 1. Blokkeert de livegang (alleen jij kunt dit)

| Volgorde | Punt | Wat er nodig is | Uiterlijk |
|---|---|---|---|
| 1 | **P1 Domein** | `vrijstaan.nl` geeft op 13 december (curl) nog een 301 naar `www.vrijstaan.nl` (403, "Website niet bereikbaar"): is het domein van jou en wijs je de DNS naar Vercel? | 19 dec |
| 2 | **P2 Back-up** | Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. Er is nog nooit een back-up gelukt (vier mislukte zondagruns op rij, de laatste op 6 december; de volgende is vandaag, 13 december) | 19 dec |
| 3 | **P3 Bedrijfsgegevens** | Naam, adres, KvK en btw voor de juridische pagina's (nu "[nog invullen]") | 19 dec |
| 4 | **P16 Tweestap voor beheer** | De code staat al in `main` (#214); alleen de migratie `20261124100000` moet live (1 beheerder, app al gekoppeld). Jouw ja nodig, zie [backlog P16](backlog.md) | 19 dec |
| 5 | **P14 `snapshot.json`** | 1.945 e-mailadressen staan nog in de git-geschiedenis van de openbare repo: schonen, repo privé of laten staan | 19 dec |
| 6 | **P5 en P6 Stealth-beleid en bronnen** | Houden we de lezer zoals hij is, en welke bronnen noemen we op de privacypagina | 19 dec |
| 7 | **P8 Doel vertrektijd en prijs** | Stand 13 december (`health()`): 1.710 van 2.494 met vertrekregel (68,6%), 1.544 met prijs (61,9%). Besluit over R16 en de 90%-eis; taak 84 telt vandaag per reden waarom 784 plekken geen vertrekregel hebben, als invoer | 19 dec |
| 8 | **P9 Mail en inloggen** | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) | 19 dec |
| 9 | **P12 Gelekte wachtwoorden** | Alleen in het Supabase-dashboard te zetten | 19 dec |
| 10 | **P23 Hobby of Pro** (nieuw 10 december) | Blijft de site tot de livegang niet-commercieel op het gratis Vercel-plan, of kies je Vercel Pro? Hangt aan P3 | 19 dec |
| 11 | **P10 Echte telefoon** | Test op een iPhone en een Android | 28 dec |

## 2. Houdt de autopilot of de kwaliteit op (jij, daarna kan het sneller)

| Volgorde | Punt | Gevolg zonder antwoord |
|---|---|---|
| 1 | **P22 Triage Inbox (652 wachtende voorstellen op 13 december, 537 gisteren; 344 ouder dan 7 dagen; 51 bij een concept of verborgen plek)** | Handmatig nakijken blijft nodig; de planner stelt voor dat de bewaker alleen wis-voorstellen met advies "afwijzen" mag afwijzen (taak 68 toont het advies in beheer, gemerged #343). **Herlees-portie 5 staat stil** zolang dit open is: portie 4 voegde 97 voorstellen toe, de stoplat is 60 |
| 2 | **P24 Alarmmail** (adres) | Het script en de migratie staan live (#337) en draaien elk uur (29 rijen in `private.alarm_run`, 13 december), maar `private.alarm_instelling.adres` is leeg: er gaat geen mail uit, ook niet over de mislukte back-up. De bewaking meldt alleen via een mislukte workflow (±2 tot 3 keer per dag) |
| 3 | **P28 Data-runs na 19 december** (nieuw 12 december) | Zonder antwoord ga ik ervan uit dat herlees-porties, steekproeven en nalopen van data doorgaan na de bevriezing (alleen data en tests, geen code); anders staan 20 tot 31 december alleen e2e, sweep en fixes op de lijst |
| 4 | **P21 Release naar `main`** | De dagelijkse doorzet van 22:23 loopt al (laatste: #327, 11 december); de vraag is alleen of er ook een wekelijkse PR blijft. Op 12 december loopt `acceptatie` 12 commits voor |
| 5 | **P13 Back-up en deploy melden in `admin_logs`** | Statusbalk blijft grijs "Geen gegevens" (raakt `.github/workflows`) |
| 6 | **P19 Google-quotum en budget AI-lezer** | `google-cijfers` blijft leeg en er komen geen AI-voorstellen |
| 7 | **P17 Reactietermijn** | Dashboard toont alleen de oudste, nooit een verzonnen termijn |
| 8 | **P4 Dependabot-meldingen aan** | Geen directe beveiligingsupdates (de API zegt op 12 december nog "disabled") |
| 9 | **P15 Oude draft-PR's #225, #223, #212, #213 en Dependabot #226 (setup-node, raakt een workflow)** | Blijven open en lopen verder achter; na 19 december komen er geen nieuwe functies meer bij |
| 10 | **P25 Gemeenten en ondernemers** (10 december) | Geen pagina en geen contact met gemeenten of de NKC; pas na 1 januari |
| 11 | **P30 Vercel en het testadres** (nieuw 13 december) | Vercel blokkeerde op 12 december het adres van de test-run na ±5.000 verzoeken in een uur (403, `x-vercel-mitigated: challenge`). Zonder een regel in Vercel Firewall kan de sweep op productie halverwege dichtgaan; taak 83 probeert het eerst rustig. LANCERING 3.1 vraagt twee groene dagen op de publieke site vanaf 19 december |
| 12 | **P26 Lat van 2,5 s voor de plekpagina** (10 december) | LANCERING 3.3 blijft zonder besluit op 🔄: op 11 december productie 2,8 en 2,9 s; de rest is `react-dom` en de Next-runtime ([per bestand](lab-meting-2026-12-10-plekpagina.md#taak-54-per-bestand-10-december-2015-utc)). Taak 78 meet vóór de bevriezing opnieuw |
| 13 | **P29 Toeristenbelasting 2027 doorvoeren** (12 december) | Zonder jouw ja blijft het script staan en tonen we vanaf 1 januari bij 5 plekken in Zwolle, Nunspeet en Ooststellingwerf het tarief van 2026; op 13 december is voor geen van de vier gemeenten een verordening 2027 gevonden |

Vervallen sinds 11 december: **P7** (support is voorlopig Patrick) en **P18** (momentopname door de bewaker) zijn besloten; **P27** (grens van 800 regels) is niet meer nodig, want #298 en beide delen van 30b bleven eronder.

## 3. Wat de autopilot zelf oppakt (hoeft niets van jou)

0. **Supabase-egress (backlog 98, voorrang 1, 17 december):** 10,6 van 5 GB in de huidige cyclus van het Gratis-plan; vanaf 16 januari 2027 beperkt als dat zo blijft. Gemeten: driekwart kwam van "Plekken in de buurt" op de plekpagina (506 rijen voor zes kaarten). Deel 1 (buurplekken, ±99 naar ±2,5 kB per plekpagina) staat in een PR; daarna het meetscript met alarm boven 4 GB per cyclus en de volledige lijst van de zoekpagina's. Na de doorzet naar `main` kun je het volgen in Supabase, Settings, Usage, Egress.

In deze volgorde (bouwer-run ongeveer 16 per dag; de bewaker merget; de volledige lijst met bewijs staat in [backlog.md](backlog.md), de dagplanning in [todo-vandaag.md](todo-vandaag.md)):

1. **Vertrektijd en prijs (de kernbelofte):** per reden tellen waarom 784 plekken geen vertrekregel hebben (84), de twee plekken met een casinopagina als website (85), Otterberg en de overgebleven plekken met twee tijden (87), de twee websites die de lezer niet kan lezen (88), daarna de gewone lezer tegen te grote pagina's (89). Herlees-portie 5 wacht op P22. De steekproef is klaar: vijf rondes, vast 99 van 102 juist (97%, ondergrens 92%).
2. **Toeristenbelasting per 1 januari 2027:** geteld en nagelopen (64, gemerged #342; 0 van 4 verordeningen 2027 gevonden, ook niet door het onderzoek van 13 december); doorvoeren op of na 1 januari alleen met het tarief voor de soort verblijf van de plek en na P29 (64b).
3. **Voor de bevriezing van 19 december:** sweep en e2e tegen de publieke site herhalen (83, na de eerste run van 65), de momentopname verversen (86), `LANCERING.md` op de stand van 14 en 18 december (71) en een lab-meting op productie (78).
4. **Beheerdashboard:** werkstroom A is klaar, ook het advies per voorstel (68, #343) en het lampje voor de alarmmail (72, #345). Nog klein: een filter op de status van de plek in de Triage Inbox (90) en de lock-volgorde in `admin_apply_update` (91); fase 7 (rollen) vervalt tot na 1 januari.
5. **Vanaf 19 december alleen fixes en data-runs (P28):** sweep en e2e tegen de publieke site (14).

**Gisteren en vannacht afgerond (gemerged, `gh api` 13 december):** alle zes bouwtaken van 12 december (#340, #342, #344, #341, #339, #343), het vinkje (#355), de alarmmail (#337) en het lampje (#345), 82 (#346), 74 deels (#348), 79 (#349), 69 (#350, niets te bouwen), 81 (#352), de steekproeven 5 en 6 (#351, #354), `web_stuck` (#358), 67c tot en met 67e (#359, #360, #362) en de onderzoeken van 12 en 13 december (#333, #361). Alle migraties tot en met `20261212220000` staan live (gecontroleerd 13 december); `acceptatie` loopt 8 commits voor op `main` en er staat geen PR open naar `acceptatie`.

## Kalender

- Elke avond 22:23 Amsterdam: doorzet `acceptatie` naar `main`.
- 13 december (zondag): wekelijkse back-up-run (faalt zolang P2 openstaat). Het onderzoek van deze dag (controle van oude bevindingen) is gemerged (#361).
- 14 december (maandag): onderzoek-run concurrenten, 03:17 Amsterdam.
- 14 december: `LANCERING.md` op de stand van die dag (taak 71).
- 16 of 17 december: lab-meting op productie (taak 78).
- 18 december: `LANCERING.md` opnieuw, de laatste stand vóór de bevriezing (taak 71).
- 19 december: bouwstop, alleen fixes (data-runs: zie P28).
- 28 december: jouw test op een echte telefoon.
- 1 januari 2027: livegang.
