# Open punten, op volgorde van belang

Bijgewerkt: 10 december 2026 (22 dagen tot de livegang op 1 januari 2027; de bevriezing begint op zaterdag 19 december, over 9 dagen). De briefing-run van 06:41 UTC werkt dit bestand elke dag bij: afgerond gaat weg of naar "Gedaan", nieuwe punten komen op de juiste plek, de dagen tot de livegang worden herberekend. De vragen zelf staan woordelijk in [backlog.md, "Wacht op Patrick"](backlog.md).

## 1. Blokkeert de livegang (alleen jij kunt dit)

| Volgorde | Punt | Wat er nodig is | Uiterlijk |
|---|---|---|---|
| 1 | **P1 Domein** | `vrijstaan.nl` toont "Website niet bereikbaar": is het domein van jou en wijs je de DNS naar Vercel? | 19 dec |
| 2 | **P2 Back-up** | Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. Er is nog nooit een back-up gelukt | 19 dec |
| 3 | **P3 Bedrijfsgegevens** | Naam, adres, KvK en btw voor de juridische pagina's (nu "[nog invullen]") | 19 dec |
| 4 | **P16 #191 Tweestap voor beheer** | Nakijken en mergen; raakt auth, dus de bewaker doet het niet | 19 dec |
| 5 | **P14 `snapshot.json`** | 1.945 e-mailadressen staan nog in de git-geschiedenis van de openbare repo: schonen, repo privé of laten staan | 19 dec |
| 6 | **P5 en P6 Stealth-beleid en bronnen** | Houden we de lezer zoals hij is, en welke bronnen noemen we op de privacypagina | 19 dec |
| 7 | **P8 Doel vertrektijd en prijs** | Stand 10 december: 1.722 van 2.502 met vertrekregel (68,8%), 1.490 met prijs (59,6%). Besluit over R16 en de 90%-eis | 19 dec |
| 8 | **P9 Mail en inloggen** | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) | 19 dec |
| 9 | **P12 Gelekte wachtwoorden** | Alleen in het Supabase-dashboard te zetten | 19 dec |
| 10 | **P23 Hobby of Pro** (nieuw 10 december) | Blijft de site tot de livegang niet-commercieel op het gratis Vercel-plan, of kies je Vercel Pro? Hangt aan P3 | 19 dec |
| 11 | **P10 Echte telefoon** | Test op een iPhone en een Android | 28 dec |

## 2. Houdt de autopilot of de kwaliteit op (jij, daarna kan het sneller)

| Volgorde | Punt | Gevolg zonder antwoord |
|---|---|---|
| 1 | **P21 Release naar `main`** | De dagelijkse doorzet van 22:23 loopt al (laatste: #272, 9 december); de vraag is alleen of er ook een wekelijkse PR blijft. Op 10 december loopt `acceptatie` 9 commits voor |
| 2 | **P13 Back-up en deploy melden in `admin_logs`** | Statusbalk blijft grijs "Geen gegevens" (raakt `.github/workflows`) |
| 3 | **P19 Google-quotum en budget AI-lezer** | `google-cijfers` blijft leeg en er komen geen AI-voorstellen |
| 4 | **P22 Triage Inbox (409 wachtende voorstellen, +29 sinds gisteren)** | Handmatig nakijken blijft nodig; een regel voor automatisch doorzetten bespaart dat |
| 5 | **P18 GitHub-token alleen lezen** | Updates-zone toont alleen de momentopname uit het logboek |
| 6 | **P17 Reactietermijn** | Dashboard toont alleen de oudste, nooit een verzonnen termijn |
| 7 | **P4 Dependabot-meldingen aan** | Geen directe beveiligingsupdates |
| 8 | **P15 Oude draft-PR's #225, #223, #212, #213 en Dependabot #226 (setup-node, raakt een workflow)** | Blijven open en lopen verder achter |
| 9 | **P7 Rol support** | Pas nodig na 19 december |
| 10 | **P24 Alarmmail** (nieuw 10 december) | De bewaking meldt alleen via een mislukte workflow (±2 tot 3 keer per dag); het dashboard ziet een stil kanaal, maar niemand krijgt een bericht |
| 11 | **P25 Gemeenten en ondernemers** (nieuw 10 december) | Geen pagina en geen contact met gemeenten of de NKC; pas na 1 januari |

## 3. Wat de autopilot zelf oppakt (hoeft niets van jou)

In deze volgorde (bouwer-run elk uur, bewaker merget; de volledige lijst met bewijs staat in [backlog.md](backlog.md), de dagplanning in [todo-vandaag.md](todo-vandaag.md)):

1. **Productie na de doorzet:** controle en lab-meting op productie (36), Next 16.5.0 controle 2, de server-renderfouten van 9 december uitzoeken (37).
2. **Snelheid:** start onder LCP 2,5 s (38), daarna het verschil tussen lab en productie op de plekpagina (39). Zoeken en Mijn reis halen de lat in het lab; wat productie zegt, meet 36.
3. **Data:** herlees-portie 2 voor de 978 plekken met website zonder prijs (40), daarna steekproef 4 (41). Nieuwe plekken (B3) wachten op P15.
4. **Polish en SEO:** `LANCERING.md` op de stand van vandaag (42), Dependabot #273 via `acceptatie` (43), landingspagina's toetsen aan de doorway-regel (44), alle publieke pagina's nalopen (34a, 34b), R76 rest (2).
5. **Beheerdashboard:** A1 tot en met A4, A6, A7, A8 en A10 zijn klaar; nu schermen opsplitsen (30a, 30b) en axe op alle beheerroutes (45). A5 wacht op P18, fase 7 en A9 op P7.
6. **Vanaf 19 december alleen fixes:** volledige e2e en `sweep` op `main` (14).

**Gisteren en vannacht afgerond (gemerged):** A4 (#269), A8 (#271), A6 (#274), A7 (#276), Next 16.5.0 (#268), Mijn reis deel 1 tot en met 3 (#264, #267, #275), zoeken (#263), plekkenzone (#265), steekproef 3 (#255), herlees-portie 1, B6, toeslagen (#256, #257, #261), bewaartermijnen (#279), D2 dashboarddeel (#278). Alle migraties tot en met `20261210050000` staan live (gecontroleerd 10 december).

## Kalender

- Elke avond 22:23 Amsterdam: doorzet `acceptatie` naar `main`.
- 19 december: bouwstop, alleen fixes.
- 28 december: jouw test op een echte telefoon.
- 1 januari 2027: livegang.
