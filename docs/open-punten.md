# Open punten, op volgorde van belang

Bijgewerkt: 11 december 2026 (21 dagen tot de livegang op 1 januari 2027; de bevriezing begint op zaterdag 19 december, over 8 dagen). De briefing-run van 06:41 UTC werkt dit bestand elke dag bij: afgerond gaat weg of naar "Gedaan", nieuwe punten komen op de juiste plek, de dagen tot de livegang worden herberekend. De vragen zelf staan woordelijk in [backlog.md, "Wacht op Patrick"](backlog.md).

## 1. Blokkeert de livegang (alleen jij kunt dit)

| Volgorde | Punt | Wat er nodig is | Uiterlijk |
|---|---|---|---|
| 1 | **P1 Domein** | `vrijstaan.nl` toont "Website niet bereikbaar": is het domein van jou en wijs je de DNS naar Vercel? | 19 dec |
| 2 | **P2 Back-up** | Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. Er is nog nooit een back-up gelukt | 19 dec |
| 3 | **P3 Bedrijfsgegevens** | Naam, adres, KvK en btw voor de juridische pagina's (nu "[nog invullen]") | 19 dec |
| 4 | **P16 #191 Tweestap voor beheer** | Nakijken en mergen; raakt auth, dus de bewaker doet het niet | 19 dec |
| 5 | **P14 `snapshot.json`** | 1.945 e-mailadressen staan nog in de git-geschiedenis van de openbare repo: schonen, repo privé of laten staan | 19 dec |
| 6 | **P5 en P6 Stealth-beleid en bronnen** | Houden we de lezer zoals hij is, en welke bronnen noemen we op de privacypagina | 19 dec |
| 7 | **P8 Doel vertrektijd en prijs** | Stand 11 december: 1.730 van 2.509 met vertrekregel (69,0%), 1.506 met prijs (60,0%). Besluit over R16 en de 90%-eis | 19 dec |
| 8 | **P9 Mail en inloggen** | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) | 19 dec |
| 9 | **P12 Gelekte wachtwoorden** | Alleen in het Supabase-dashboard te zetten | 19 dec |
| 10 | **P23 Hobby of Pro** (nieuw 10 december) | Blijft de site tot de livegang niet-commercieel op het gratis Vercel-plan, of kies je Vercel Pro? Hangt aan P3 | 19 dec |
| 11 | **P10 Echte telefoon** | Test op een iPhone en een Android | 28 dec |

## 2. Houdt de autopilot of de kwaliteit op (jij, daarna kan het sneller)

| Volgorde | Punt | Gevolg zonder antwoord |
|---|---|---|
| 1 | **P27 Grens van 800 regels voor opsplits-PR's** (nieuw 11 december) | #298 is op 11 december 06:35 UTC alsnog gemerged (door wijzigingen op `acceptatie` kwam hij op 790 regels). #305 (1.138 regels) en #303 (1.510, vooral bewijsdata) staan groen maar boven 800 regels en hebben nu ook een conflict met `acceptatie`; de bouwer splitst ze (T1 en T3 van 11 december) of jij zegt ja op 1.200 regels |
| 2 | **P21 Release naar `main`** | De dagelijkse doorzet van 22:23 loopt al (laatste: #302, 10 december 22:38); de vraag is alleen of er ook een wekelijkse PR blijft. Op 11 december loopt `acceptatie` 3 commits voor |
| 3 | **P13 Back-up en deploy melden in `admin_logs`** | Statusbalk blijft grijs "Geen gegevens" (raakt `.github/workflows`) |
| 4 | **P19 Google-quotum en budget AI-lezer** | `google-cijfers` blijft leeg en er komen geen AI-voorstellen |
| 5 | **P22 Triage Inbox (433 wachtende voorstellen, +24 sinds gisteren)** | Handmatig nakijken blijft nodig; een regel voor automatisch doorzetten bespaart dat (taak 60 maakt een advies per voorstel) |
| 6 | **P18 GitHub-token alleen lezen** | Updates-zone toont alleen de momentopname uit het logboek |
| 7 | **P17 Reactietermijn** | Dashboard toont alleen de oudste, nooit een verzonnen termijn |
| 8 | **P4 Dependabot-meldingen aan** | Geen directe beveiligingsupdates |
| 9 | **P15 Oude draft-PR's #225, #223, #212, #213 en Dependabot #226 (setup-node, raakt een workflow)** | Blijven open en lopen verder achter |
| 10 | **P7 Rol support** | Pas nodig na 19 december |
| 11 | **P24 Alarmmail** (nieuw 10 december) | De bewaking meldt alleen via een mislukte workflow (±2 tot 3 keer per dag); het dashboard ziet een stil kanaal, maar niemand krijgt een bericht |
| 12 | **P25 Gemeenten en ondernemers** (nieuw 10 december) | Geen pagina en geen contact met gemeenten of de NKC; pas na 1 januari |
| 13 | **P26 Lat van 2,5 s voor de plekpagina** (nieuw 10 december) | LANCERING 3.3 blijft zonder besluit op 🔄: lokaal 2.588 ms, productie 2,7 en 2,8 s; de rest is `react-dom` en de Next-runtime ([per bestand](lab-meting-2026-12-10-plekpagina.md#taak-54-per-bestand-10-december-2015-utc)) |

## 3. Wat de autopilot zelf oppakt (hoeft niets van jou)

In deze volgorde (bouwer-run ongeveer elke twee uur, ±12 per dag; de bewaker merget; de volledige lijst met bewijs staat in [backlog.md](backlog.md), de dagplanning in [todo-vandaag.md](todo-vandaag.md)):

1. **PR's weer mergebaar maken:** #303 (34b) verkleinen door twee JSON-bestanden uit git te halen, #305 (30b) in twee PR's splitsen (#298 is gemerged); #307 (axe op alle beheerschermen, 261 regels) merget de bewaker. Hangt voor #298 en #305 aan P27.
2. **Data:** vier wissingen van 10 december uitzoeken (56), herlees-portie 3 met parser 50 en de stealth-pagina's (55), daarna steekproef 4 (41), de prijzen gelijk aan een toeslag (46) en de goudtest Keijser en De Horizon (47). Daarna een advies per wachtend voorstel (60). Nieuwe plekken (B3) wachten op P15.
3. **Productie en snelheid:** meting op productie na de doorzet van 10 december (57); de plekpagina wacht op P26.
4. **Tekst en voorwaarden:** één zin over staan buiten een kampeerplek (58), de voorwaarden van Google voor opslag vastleggen (59).
5. **Beheerdashboard:** A1 tot en met A4, A6, A7, A8 en A10 zijn klaar; 30a, 30b en 45 staan als PR open; daarna axe met inhoud op de zeven schermen die leeg gemeten zijn (61). A5 wacht op P18, fase 7 en A9 op P7.
6. **Vanaf 19 december alleen fixes:** volledige e2e en `sweep` op `main` (14).

**Gisteren en vannacht afgerond (gemerged):** T2 tot en met T7 van de to-do van 10 december (#281, #282, #286, #288, #285, #287), de doorzet naar `main` (#302, 10 december 22:38), start zonder React-fout #418 (#292), lezer met parser 50 en stealth-pagina's (#290, #296; pipeline 83 en 84 live), dunne plaatspagina's op `noindex` (#294), de doorway-meting (#289), de plekpagina gemeten (#293, #295, #300), de vijf drukste pagina's nagelopen (#299), de afzenderlimiet live gemeten (#304) en de onderzoeken van 10 en 11 december (#277, #306). Alle migraties tot en met `20261210050000` staan live (gecontroleerd 11 december).

## Kalender

- Elke avond 22:23 Amsterdam: doorzet `acceptatie` naar `main`.
- 19 december: bouwstop, alleen fixes.
- 28 december: jouw test op een echte telefoon.
- 1 januari 2027: livegang.
