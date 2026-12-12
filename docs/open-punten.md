# Open punten, op volgorde van belang

Bijgewerkt: 12 december 2026 (20 dagen tot de livegang op 1 januari 2027; de bevriezing begint op zaterdag 19 december, over 7 dagen). De briefing-run van 06:41 UTC werkt dit bestand elke dag bij: afgerond gaat weg of naar "Gedaan", nieuwe punten komen op de juiste plek, de dagen tot de livegang worden herberekend. De vragen zelf staan woordelijk in [backlog.md, "Wacht op Patrick"](backlog.md).

## 1. Blokkeert de livegang (alleen jij kunt dit)

| Volgorde | Punt | Wat er nodig is | Uiterlijk |
|---|---|---|---|
| 1 | **P1 Domein** | `vrijstaan.nl` geeft op 12 december nog een 301 naar `www.vrijstaan.nl` (403, "Website niet bereikbaar"): is het domein van jou en wijs je de DNS naar Vercel? | 19 dec |
| 2 | **P2 Back-up** | Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. Er is nog nooit een back-up gelukt (vier mislukte zondagruns op rij; de volgende is 13 december) | 19 dec |
| 3 | **P3 Bedrijfsgegevens** | Naam, adres, KvK en btw voor de juridische pagina's (nu "[nog invullen]") | 19 dec |
| 4 | **P16 #191 Tweestap voor beheer** | Nakijken en mergen; raakt auth, dus de bewaker doet het niet. Sinds 30 november met een conflict; taak 69 maakt een nieuwe, mergebare PR met de stappen voor jou erbij | 19 dec |
| 5 | **P14 `snapshot.json`** | 1.945 e-mailadressen staan nog in de git-geschiedenis van de openbare repo: schonen, repo privé of laten staan | 19 dec |
| 6 | **P5 en P6 Stealth-beleid en bronnen** | Houden we de lezer zoals hij is, en welke bronnen noemen we op de privacypagina | 19 dec |
| 7 | **P8 Doel vertrektijd en prijs** | Stand 12 december: 1.722 van 2.507 met vertrekregel (68,7%), 1.533 met prijs (61,1%). Besluit over R16 en de 90%-eis | 19 dec |
| 8 | **P9 Mail en inloggen** | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) | 19 dec |
| 9 | **P12 Gelekte wachtwoorden** | Alleen in het Supabase-dashboard te zetten | 19 dec |
| 10 | **P23 Hobby of Pro** (nieuw 10 december) | Blijft de site tot de livegang niet-commercieel op het gratis Vercel-plan, of kies je Vercel Pro? Hangt aan P3 | 19 dec |
| 11 | **P10 Echte telefoon** | Test op een iPhone en een Android | 28 dec |

## 2. Houdt de autopilot of de kwaliteit op (jij, daarna kan het sneller)

| Volgorde | Punt | Gevolg zonder antwoord |
|---|---|---|
| 1 | **P22 Triage Inbox (537 wachtende voorstellen, 433 gisteren; 338 ouder dan 7 dagen)** | Handmatig nakijken blijft nodig; de planner stelt voor dat de bewaker alleen wis-voorstellen met advies "afwijzen" mag afwijzen (taak 68 toont het advies in beheer). Zonder antwoord stopt herlees-portie 4 als er meer dan 60 voorstellen bijkomen |
| 2 | **P24 Alarmmail** (adres) | Het script en de migratie staan live (#337), maar `private.alarm_instelling.adres` is leeg: er gaat geen mail uit. De bewaking meldt alleen via een mislukte workflow (±2 tot 3 keer per dag) |
| 3 | **P28 Data-runs na 19 december** (nieuw 12 december) | Zonder antwoord ga ik ervan uit dat herlees-porties, steekproeven en nalopen van data doorgaan na de bevriezing (alleen data en tests, geen code); anders staan 20 tot 31 december alleen e2e, sweep en fixes op de lijst |
| 4 | **P21 Release naar `main`** | De dagelijkse doorzet van 22:23 loopt al (laatste: #327, 11 december); de vraag is alleen of er ook een wekelijkse PR blijft. Op 12 december loopt `acceptatie` 12 commits voor |
| 5 | **P13 Back-up en deploy melden in `admin_logs`** | Statusbalk blijft grijs "Geen gegevens" (raakt `.github/workflows`) |
| 6 | **P19 Google-quotum en budget AI-lezer** | `google-cijfers` blijft leeg en er komen geen AI-voorstellen |
| 7 | **P17 Reactietermijn** | Dashboard toont alleen de oudste, nooit een verzonnen termijn |
| 8 | **P4 Dependabot-meldingen aan** | Geen directe beveiligingsupdates (de API zegt op 12 december nog "disabled") |
| 9 | **P15 Oude draft-PR's #225, #223, #212, #213 en Dependabot #226 (setup-node, raakt een workflow)** | Blijven open en lopen verder achter; na 19 december komen er geen nieuwe functies meer bij |
| 10 | **P25 Gemeenten en ondernemers** (10 december) | Geen pagina en geen contact met gemeenten of de NKC; pas na 1 januari |
| 11 | **P26 Lat van 2,5 s voor de plekpagina** (10 december) | LANCERING 3.3 blijft zonder besluit op 🔄: op 11 december productie 2,8 en 2,9 s; de rest is `react-dom` en de Next-runtime ([per bestand](lab-meting-2026-12-10-plekpagina.md#taak-54-per-bestand-10-december-2015-utc)). Taak 78 meet vóór de bevriezing opnieuw |

Vervallen sinds 11 december: **P7** (support is voorlopig Patrick) en **P18** (momentopname door de bewaker) zijn besloten; **P27** (grens van 800 regels) is niet meer nodig, want #298 en beide delen van 30b bleven eronder.

## 3. Wat de autopilot zelf oppakt (hoeft niets van jou)

In deze volgorde (bouwer-run ongeveer 16 per dag; de bewaker merget; de volledige lijst met bewijs staat in [backlog.md](backlog.md), de dagplanning in [todo-vandaag.md](todo-vandaag.md)):

1. **Vertrektijd en prijs (de kernbelofte):** het goedkeuren van een tijdnotitie mag de vertrekcontrole niet meer leegmaken (75), herlees-portie 4 met parser 51 (66), de tijdnotitie bij ±40 plekken en de 9 plekken met twee tijden (79, 73), daarna steekproef 5 (67) en de Landal- en EuroParcs-plekken (74).
2. **Toeristenbelasting per 1 januari 2027:** tellen en de vier gemeenten uit het onderzoek van 12 december nalopen (64); niets wijzigen vóór 1 januari.
3. **Voor de bevriezing van 19 december:** sweep en e2e tegen de publieke site (65), `#191` weer mergebaar zetten voor jou (69), `LANCERING.md` op de stand van 14 en 18 december (71) en een lab-meting op productie (78).
4. **Beheerdashboard:** werkstroom A is klaar (A1 tot en met A10, de opsplitsingen, axe op alle schermen, de GitHub-momentopname). Nog: het advies per voorstel in de Triage Inbox (68) en een lampje voor de alarmmail (72); fase 7 (rollen) vervalt tot na 1 januari.
5. **Vanaf 19 december alleen fixes:** sweep en e2e tegen de publieke site (14).

**Gisteren en vannacht afgerond (gemerged, `gh api` 12 december):** alle acht bouwtaken van 11 december (#311, #298, #313 en #314, #307, #309, #317, #315, #312), A5 (#319), A9 (#320), axe met inhoud (#322), de Google-voorwaarden vastgelegd (#323), parser 51 (#324), het triage-advies (#328), steekproef 4 (#329), de goudtest Keijser en De Horizon (#330), de prijzen gelijk aan een toeslag (#331), de vertrektijden naast hun bronzin en het citaat van de AI-lezer (#332 en #334), reserveren zichtbaar, alleen gekeken (#336), de alarmmail (#337) en de onderzoeken van 11 en 12 december (#306, #333). Pipeline versie 87 en alle migraties tot en met `20261212040000` staan live (gecontroleerd 12 december).

## Kalender

- Elke avond 22:23 Amsterdam: doorzet `acceptatie` naar `main`.
- 13 december (zondag): wekelijkse back-up-run; faalt zolang P2 openstaat. Onderzoek-run: controle van oude bevindingen.
- 14 december: `LANCERING.md` op de stand van die dag (taak 71).
- 19 december: bouwstop, alleen fixes (data-runs: zie P28).
- 28 december: jouw test op een echte telefoon.
- 1 januari 2027: livegang.
