# Open punten, op volgorde van belang

Bijgewerkt: 9 december 2026 (23 dagen tot de livegang op 1 januari 2027). De briefing-run van 06:41 UTC werkt dit bestand elke dag bij: afgerond gaat weg of naar "Gedaan", nieuwe punten komen op de juiste plek, de dagen tot de livegang worden herberekend. De vragen zelf staan woordelijk in [backlog.md, "Wacht op Patrick"](backlog.md).

## 1. Blokkeert de livegang (alleen jij kunt dit)

| Volgorde | Punt | Wat er nodig is | Uiterlijk |
|---|---|---|---|
| 1 | **P1 Domein** | `vrijstaan.nl` toont "Website niet bereikbaar": is het domein van jou en wijs je de DNS naar Vercel? | 19 dec |
| 2 | **P2 Back-up** | Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. Er is nog nooit een back-up gelukt | 19 dec |
| 3 | **P3 Bedrijfsgegevens** | Naam, adres, KvK en btw voor de juridische pagina's (nu "[nog invullen]") | 19 dec |
| 4 | **P16 #191 Tweestap voor beheer** | Nakijken en mergen; raakt auth, dus de bewaker doet het niet | 19 dec |
| 5 | **P14 `snapshot.json`** | 1.945 e-mailadressen staan nog in de git-geschiedenis van de openbare repo: schonen, repo privé of laten staan | 19 dec |
| 6 | **P5 en P6 Stealth-beleid en bronnen** | Houden we de lezer zoals hij is, en welke bronnen noemen we op de privacypagina | 19 dec |
| 7 | **P8 Doel vertrektijd en prijs** | Stand: 1.720 van 2.503 met vertrekregel (68,7%), 1.499 met prijs (59,9%). Besluit over R16 en de 90%-eis | 19 dec |
| 8 | **P9 Mail en inloggen** | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) | 19 dec |
| 9 | **P12 Gelekte wachtwoorden** | Alleen in het Supabase-dashboard te zetten | 19 dec |
| 10 | **P10 Echte telefoon** | Test op een iPhone en een Android | 28 dec |

## 2. Houdt de autopilot of de kwaliteit op (jij, daarna kan het sneller)

| Volgorde | Punt | Gevolg zonder antwoord |
|---|---|---|
| 1 | **P21 Release naar `main`** | De dagelijkse doorzet loopt al; de vraag is alleen of er ook een wekelijkse PR blijft |
| 2 | **P13 Back-up en deploy melden in `admin_logs`** | Statusbalk blijft grijs "Geen gegevens" (raakt `.github/workflows`) |
| 3 | **P19 Google-quotum en budget AI-lezer** | `google-cijfers` blijft leeg en er komen geen AI-voorstellen |
| 4 | **P22 Triage Inbox (402 wachtende voorstellen)** | Handmatig nakijken blijft nodig; een regel voor automatisch doorzetten bespaart dat |
| 5 | **P18 GitHub-token alleen lezen** | Updates-zone toont alleen de momentopname uit het logboek |
| 6 | **P17 Reactietermijn** | Dashboard toont alleen de oudste, nooit een verzonnen termijn |
| 7 | **P4 Dependabot-meldingen aan** | Geen directe beveiligingsupdates |
| 8 | **P15 Oude draft-PR's #225, #223, #212, #213** | Blijven open en lopen verder achter |
| 9 | **P7 Rol support** | Pas nodig na 19 december |

## 3. Wat de autopilot zelf oppakt (hoeft niets van jou)

In deze volgorde (bouwer-run elk uur, bewaker merget):

1. **Open PR's afronden:** #264 (Mijn reis, deel 1), #265 (plekkenzone).
2. **Next 16.5.0 (#227) mergen** vóór 19 december, met een controle op `revalidateTag`.
3. **Beheerdashboard:** A4 support- en inboxzone, A8 één aanroep van `admin_dashboard()`, A6 lanceerzone, A7 groeizone, A5 updatezone, A9 overige schermen, schermen opsplitsen (taak 30).
4. **Snelheid:** Mijn reis deel 2 (motion lazy-laden), zoeken en start op productie opnieuw meten na de doorzet van vanavond.
5. **Data:** steekproef 3 (taak 16), nieuwe plekken ontdekken (B3), bewaartermijnen (taak 32).
6. **Polish:** zachte 404 (wacht op P1), alle publieke pagina's nalopen (taak 34), privacyverklaring met alle bronnen (wacht op P6).
7. **Vanaf 19 december alleen fixes:** volledige e2e en `sweep` op `main`.

## Kalender

- Elke avond 22:23 Amsterdam: doorzet `acceptatie` naar `main`.
- 19 december: bouwstop, alleen fixes.
- 28 december: jouw test op een echte telefoon.
- 1 januari 2027: livegang.
