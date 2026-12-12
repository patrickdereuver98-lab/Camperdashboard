# Handleiding VrijStaan

Stap voor stap: de site lokaal draaien, online zetten, beheren en de data bijhouden.

---

## 1. Wat er staat

| Onderdeel | Waar | Status |
|---|---|---|
| Website + app | `web/` (Next.js) | Klaar. Draait lokaal en bouwt foutloos |
| Database | Supabase-project `qkrmthrhwmmmwswmfgwc` | Live, gevuld en wordt automatisch bijgewerkt |
| Data-pipeline | Supabase edge functions `pipeline` (scraper, AI-lezer, review-lezer) en `discover` (websites zoeken) + `pg_cron` | Draait automatisch, 24/7 |
| Pushmeldingen | Edge function `push` ("meld als het rustig wordt") | Live |
| Bronnen voor agents | Edge function `bronnen-mcp` (alleen lezen, voor Claude Code) | Live |
| Beheer | `https://<jouw-domein>/admin` | Klaar. Jij maakt je account zelf aan (stap 4) |

De site praat rechtstreeks met de live database. Er hoeft lokaal niets ingesteld te worden: de
Supabase-URL en de publieke sleutel staan als standaardwaarde in `web/src/lib/env.ts`.

---

## 2. Lokaal draaien (5 minuten)

1. Installeer [Node.js 22 LTS](https://nodejs.org) (versie 20.9 of hoger).
2. Open een terminal in de map van de repo en voer uit: `node start.mjs`. Dat installeert de pakketten als dat
   nodig is, start de server en opent de browser. In VS Code kan het ook via *Terminal → Run Build Task*
   (Ctrl+Shift+B). Liever met de hand:

   ```bash
   cd web
   npm install
   npm run dev
   ```

3. Open <http://localhost:3000>. Op je telefoon (zelfde wifi): `http://<ip-van-je-computer>:3000`.

Productieversie lokaal testen: `npm run build` en daarna `npm start`.

### Testen

| Wat | Commando (in `web/`) |
|---|---|
| Lint en types | `npm run check` |
| Unit-tests (±720, geen netwerk) | `npm test` |
| Productiebuild zonder netwerk (snapshot) | `VRIJSTAAN_OFFLINE=1 npm run build` |
| End-to-end (Playwright, telefoon en computer) | eerst de offline build, dan `npx playwright test` |
| Alleen de volledige sweep over de site | `npx playwright test e2e/site-sweep.spec.ts` |
| Dezelfde tests tegen een echte site (alleen lezen) | `E2E_BASE_URL=https://camperdashboard.vercel.app npx playwright test` |

De sweep (`e2e/site-sweep.spec.ts`, 1 december 2026) haalt elke pagina uit de sitemap op en controleert status, titel,
beschrijving, één h1, canonical en elke interne link; daarnaast in de browser per soort pagina consolefouten, zijwaarts
schuiven, alt-teksten, huisstijl, cookiekeuze vóór meting, de leeftijdsgrens en axe in licht en donker. In een
cloudsessie waar Playwright zijn eigen browser niet vindt: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test`.
Met `E2E_BASE_URL` start `playwright.config.ts` geen eigen server (12 december 2026, backlog 65): alle specs met een nagemaakte
inlogsessie of schrijfacties (lijst in `web/e2e/remote.ts`, bewaakt door `tests/e2e-remote-guard.test.ts`) slaan zich dan over met
reden "E2E_BASE_URL: schrijft of logt in", en de HTTP-sweep herhaalt een mislukte pagina één keer na drie seconden. De sweep op
productie duurt ongeveer 6 minuten (2.013 pagina's); een tweede run met alleen de HTTP-test haalde zijn limiet van 25 minuten
niet, dus draai hem met `--workers=3` samen met de rest.
In CI draait de sweep (tag `@sweep`) in een eigen job `sweep` naast `web`, zodat de gewone e2e-job binnen 20 minuten blijft:
lokaal alleen de sweep is `npx playwright test --grep @sweep`, alles behalve de sweep `--grep-invert @sweep`.

---

## 3. Online zetten met Vercel (gratis)

1. Ga naar <https://vercel.com>, log in met GitHub en kies **Add New → Project**.
2. Kies de repository `camperdashboard`.
3. Zet **Root Directory** op `web`. Framework wordt automatisch herkend (Next.js).
4. Onder **Environment Variables** (allemaal optioneel, de standaardwaarden werken):

   | Naam | Waarde |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | het definitieve adres, bijv. `https://vrijstaan.nl` |
   | `ORS_API_KEY` | optioneel: gratis sleutel van <https://openrouteservice.org> (anders wordt OSRM gebruikt) |
   | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | alleen als je een ander Supabase-project gebruikt |

5. Klik **Deploy**. Na ±3 minuten staat de site online. Elke push naar `main` zet automatisch een nieuwe versie live.

**Werkwijze met acceptatie.** Push nooit direct naar `main`:

1. Werk op een eigen branch en open een PR naar `acceptatie`. GitHub draait dan de controle (lint, typecheck, build).
2. Na het mergen zet Vercel `acceptatie` automatisch als preview online, op een vast adres
   (Vercel → project → **Deployments**, filter op branch `acceptatie`; het adres eindigt op `-git-acceptatie-….vercel.app`).
   Test daar op je telefoon.
3. Klopt alles, open dan een PR van `acceptatie` naar `main`. Na het mergen gaat het live.
4. Databasewijzigingen staan als bestand in `web/supabase/migrations/`. Zet ze pas op live als de PR is goedgekeurd,
   vóórdat je de code merget die ze nodig heeft. De preview gebruikt dezelfde live database.

Instellen (eenmalig): GitHub → **Settings → Branches → Add rule** voor `main`: "Require a pull request" en "Require
status checks" met de CI-job uit `.github/workflows/ci.yml`.
6. Eigen domein: in Vercel **Settings → Domains** het domein toevoegen en de DNS-records volgen.

> De site werkt ook op elk ander platform dat Node.js draait (`npm run build && npm start`, poort 3000).

---

## 4. Supabase instellen voor inloggen (eenmalig, 3 minuten)

In het [Supabase-dashboard](https://supabase.com/dashboard/project/qkrmthrhwmmmwswmfgwc):

1. **Authentication → URL Configuration**
   - *Site URL*: je domein, bijv. `https://vrijstaan.nl`
   - *Redirect URLs*: voeg toe `https://vrijstaan.nl/admin`, `https://vrijstaan.nl/auth/callback`,
     `http://localhost:3000/admin` en `http://localhost:3000/auth/callback`
2. **Authentication → Emails → SMTP Settings** (aanbevolen): koppel een eigen mailprovider
   (bijv. Resend, Postmark of Brevo). De ingebouwde mail van Supabase verstuurt maar een paar mails per uur.

### Inloggen voor bezoekers (Google, Apple, Facebook, code per mail)

Bezoekers loggen in op `/inloggen`. Met hun e-mailadres krijgen ze een mail met een code die ze op dezelfde pagina
invullen; de link in die mail werkt ook. De eerste keer wordt daarmee meteen een account aangemaakt.

Zodat de mail de code toont: **Authentication → Emails → Templates**, bij zowel **Magic Link** als **Confirm signup**
de inhoud vervangen door (onderwerp: `Je inlogcode voor VrijStaan`):

```html
<h2>Je inlogcode</h2>
<p>Vul deze code in op VrijStaan:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Of tik op deze link: <a href="{{ .ConfirmationURL }}">inloggen bij VrijStaan</a></p>
<p>Heb je dit niet aangevraagd? Dan kun je deze mail negeren.</p>
```

De e-mailcode werkt meteen (wel eigen SMTP instellen, zie hierboven:
de ingebouwde mail haalt een drukke lancering niet). De drie diensten zet je aan in **Authentication → Sign In /
Providers**. Bij elke dienst vul je als *redirect/callback URL* in:
`https://qkrmthrhwmmmwswmfgwc.supabase.co/auth/v1/callback`

| Dienst | Waar maak je de sleutels | Wat vul je in bij Supabase |
|---|---|---|
| Google | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth client ID (type *Web application*) | Client ID en Client Secret |
| Apple | [Apple Developer](https://developer.apple.com/account/resources/identifiers) → Services ID met *Sign in with Apple* + een Key | Services ID, Team ID, Key ID en de .p8-sleutel |
| Facebook | [Meta for Developers](https://developers.facebook.com/apps) → app met *Facebook Login*, alleen `email` en `public_profile` | App ID en App Secret |

Staat een dienst nog niet aan, dan krijgt de bezoeker een nette melding en kan die met e-mail inloggen.
Zet bij Facebook de app op **Live** vóór de lancering, anders kunnen alleen testers inloggen.

Veiligheid: alleen een **bevestigd** e-mailadres uit `private.admin_invites` wordt beheerder. Gewone accounts
zien in `/admin` alleen "Geen beheertoegang".

### Je beheeraccount aanmaken

1. Ga naar `/admin` en kies **Nog geen account? Aanmaken met je uitgenodigde e-mailadres**.
2. Gebruik **patrickdereuver98@gmail.com** (dit adres is vooraf uitgenodigd) en kies een wachtwoord van minstens 10 tekens.
3. Klik op de bevestigingslink in je mail en log in. Je bent automatisch beheerder.

Een extra beheerder toevoegen (SQL-editor in Supabase):

```sql
insert into private.admin_invites (email, role) values ('collega@voorbeeld.nl', 'support');
-- 'admin' = alles, 'support' = support-rol
```

Daarna maakt die persoon zelf een account aan op `/admin`.

---

## 5. De beheeromgeving (`/admin`)

| Pagina | Wat je er doet |
|---|---|
| **Overzicht** | Aantal plekken online/concept, volledigheid per veld, scrape-voortgang, bezoekcijfers (alleen met toestemming), toestemmingen |
| **Plekken** | Zoeken, filteren, elke plek bewerken. Ja/Nee/Onbekend per voorziening. Status handmatig vastzetten. Wat je hier invult wordt nooit door de pipeline overschreven |
| **Support** | Berichten van het contactformulier. Antwoorden, interne notities, status en prioriteit, standaardantwoorden. De klant leest het antwoord via een persoonlijke link (knop "Mail de klant") |
| **Inzendingen** | Nieuwe plekken, correcties en eigenaarsclaims van bezoekers. Controleer ze en verwerk ze in Plekken |
| **Dubbelen** | Kaart en lijst van plekken die binnen 50/150/500 m van elkaar liggen, met een zekerheid (afstand + gelijkende naam). Kies per paar welke plek blijft, of selecteer alle "hoog" en voeg ze in één keer samen. Lege velden worden aangevuld, reviews en foto's verhuizen mee en de oude link stuurt permanent door. "Geen dubbel" verbergt een paar voorgoed |
| **Reviews** | Reviews goedkeuren, afwijzen of verwijderen. Alleen goedgekeurde reviews zijn zichtbaar |
| **Foto's** | Foto's van bezoekers goedkeuren of afwijzen, met per inzender hoeveel foto's eerder zijn goedgekeurd/afgewezen. Na 3 goedgekeurde en 0 afgewezen foto's (en een account van minstens een dag oud) is iemand "vertrouwd" en gaan diens foto's automatisch online. Aanpassen: `update site_settings set value = '{"auto_approve_min_approved": 5, "min_account_age_days": 7}' where key = 'trust';` |
| **FAQ** | Vragen toevoegen, bewerken, verbergen en ordenen. Verschijnt op `/veelgestelde-vragen` |
| **Logs** | Systeemfouten, alle wijzigingen door beheerders (auditlog), data-imports en cookietoestemmingen |
| **Statistieken** | Bezoeken per dag, populaire pagina's, zoekopdrachten en plekken (alleen bezoekers die toestemming gaven) |
| **Voorstellen** (Mission Control) | Triage Inbox: voorstellen van de scraper, AI-lezer, review-lezer en bezoekers, met citaat en bron; Kandidaten: nieuwe plekken |
| **Vertrektijden** | Vertrekregels per plek nalopen en bevestigen; bevestigd zet de plek op slot voor de scraper |
| **Datakwaliteit** | Waar gegevens ontbreken of verdacht zijn, per veld en per provincie |
| **Marketing** | Campagnes, content, kalender, studio en vindbaarheid (Search Console). Alleen beheer ziet dit |
| **Instellingen** | Contactadres, mededeling bovenaan de site, websitefoto's aan/uit en knoppen voor de pipeline. De publicatiedrempel staat er nog, maar telt niet meer mee (zie §6, punt 6) |

---

## 6. Hoe de data werkt

**Regel nummer één: er wordt niets verzonnen.** Elk veld komt uit een bron, en wat niet bekend is blijft leeg
(de site toont dan "onbekend" of laat het weg).

1. **OpenStreetMap** (wekelijks, per provincie): alle campings, camperplaatsen en camperparkeerplaatsen met
   naam, ligging, contact en voorzieningen zoals ze op de kaart staan, plus losse loos- en waterpunten.
2. **Website van de plek** (continu, ±30 sites per minuut): de scraper leest de homepage en tot 10 subpagina's,
   gekozen op adres én linktekst, vertrekpagina's eerst (aankomst en vertrek, huisregels, reglement, FAQ). Heeft de
   homepage geen bruikbare links (menu in JavaScript), dan gebruikt hij de sitemap of probeert hij vaste adressen
   (`/huisregels`, `/faq` …). Vanaf de FAQ en huisregels volgt hij nog één laag links over aankomst en vertrek.
   `www.` en zonder `www.` gelden als dezelfde site. Vindt hij geen vertrektijd, dan leest hij PDF's met het reglement
   of de tarieven, en als laatste de gestructureerde gegevens (`checkoutTime`) van de camping. Alleen letterlijk
   genoemde feiten: prijs per nacht, voorzieningen, aantal plekken, maximale lengte, seizoen, honden, reserveren, foto's.
   Ontkenningen ("geen honden") gaan altijd voor. Deze scraper volgt `robots.txt`; de stealth-lezer (workflow
   `stealth-lezer.yml`) doet dat niet en leest ook sites die automatische bezoekers weren (besluit 62, README 108).
   Daarnaast leest de **AI-lezer** (Gemini, besluit 20 november 2026, README 140) de tekst van websites en de
   **review-lezer** openbare Google-reviews (README 141). Beide maken alleen voorstellen met een letterlijk citaat; een
   mens beslist in Mission Control → Triage Inbox. Het ritme staat onder "Scraper uitrollen".
   **Diagnose:** `select private.call_pipeline('{"action":"inspect","url":"https://…"}')` en daarna het antwoord in
   `net._http_response`: gekozen pagina's, PDF's en de zinnen over vertrekken. Schrijft niets.
   **Zoekagenten** (handmatige ronde, bijvoorbeeld vanuit Claude Code): agents zoeken per plek op het web (eigen site,
   gidsen, reviews, fora) en leveren een letterlijke zin met de bron-URL. Die gaan naar
   `{"action":"verify","items":[{"id","url","departure","checkout","quote"}]}` (hoogstens 25 per aanroep). De pipeline
   haalt de URL zelf op en neemt alleen over wat letterlijk op de pagina staat. Staat het op de eigen website, dan wordt
   het een kandidaat zoals bij de scraper (bronzin eindigt met "(bron: …)"). Staat het elders, dan komt het als
   correctie in Beheer → Inzendingen, met citaat en bron: een gids of review is een aanwijzing, geen feit.
3. **Volgorde van gezag**: wat jij in beheer invult > de eigen website (voor prijs en seizoen) > OpenStreetMap.
   Komt een waarde van een website en staat die er bij een volgende controle niet meer, dan wordt hij gewist.
4. **Vertrektijden (de kern)**: de scraper leest ook aankomst- en vertrektijden, slagboomtijden en "per 24 uur".
   Een plek krijgt *Geen vaste vertrektijd* alleen als de website dat letterlijk zegt; de zin zelf wordt bewaard en op de
   site getoond met de datum. Tijden voor chalets, verhuur, arrangementen of de receptie tellen niet mee.
   De site verdeelt de plekken over twee pagina's (sinds 1 december 2026; `/zonder-vertrektijd` stuurt door): **Uitslapers**
   (geen vaste vertrektijd, per 24 uur of vertrek 12:00 of later, `/uitslapers`) en **Overige** (`/overige-plekken`: 11:00 tot 12:00, vóór 11:00 of
   onbekend). De zin van de website zie je in **Beheer → Plekken**; op de site staat alleen de datum van de laatste update.
5. **Prijzen**: de laagste nachtprijs voor een kampeerplek ("vanaf"), de hoogste genoemde prijs, en losse toeslagen
   (toeristenbelasting, stroom, per persoon, kind, hond, douche, water, lozen, extra auto) precies zoals de website ze noemt.
6. **Publiceren** (besluit 20 november 2026, migratie `20261120200000_publicatie_op_regels`): een plek gaat
   automatisch online als:
   - er een manier is om contact op te nemen: website, telefoon, e-mail of beheerder uit OSM, én
   - minstens 2 punten uit de beslisfeiten: vertrekregel (telt 2), openingsperiode, stroom en prijs (elk 1).
   Zonder vertrekregel staat de plek grijs online, op `noindex` en buiten de sitemap. De gewogen score bepaalt alleen
   nog de volgorde ("Aanbevolen"), niet of een plek online komt.
7. **Foto's**: foto's van de websites van plekken worden getoond, altijd met de bron ("website domein.nl"). Vraagt een
   rechthebbende via **Meld inhoud** om verwijdering, haal de foto dan weg bij de plek (Beheer → Plekken). Alles uitzetten
   kan in **Instellingen**; dan blijven alleen Wikimedia Commons, eigen uploads en foto's met toestemming over.

Automatische taken (pg_cron in Supabase):

| Taak | Wanneer |
|---|---|
| `osm-regions` / `osm-collect` / `osm-staging` | Elke paar minuten; elke provincie wordt eens per 7 dagen ververst |
| `scrape` | Eén taak die elke 15 seconden tien workers start, elk een batch van 8 websites op de achtergrond (`"background": true`: de functie antwoordt meteen, zodat pg_net niet op trage sites wacht; gemeten ±340 per minuut, een volledige run duurt ±10 minuten), zolang er werk in de wachtrij staat (`skip locked`: nooit twee keer dezelfde plek) |
| `scrape-enqueue` | Elk half uur: nieuwe plekken met een website worden ingepland |
| `scrape-refresh` | Elk half uur de 10 plekken die het langst (minstens 30 dagen) niet gelezen zijn; zo is elke website eens per maand opnieuw aan de beurt |

Rijtijden en afstanden zijn echt berekend over de weg, via OpenRouteService (met `ORS_API_KEY`) of de
openbare OSRM-server van de OpenStreetMap-gemeenschap.

---

### Inlogmail (code per mail)

De standaardmail van Supabase bevat alleen een Engelse link, geen code, terwijl de site om een code vraagt (gevonden
1 december 2026). Ons eigen sjabloon staat in `web/supabase/templates/inlogcode.html` (Nederlands, huisstijl, de code groot
en de link als reserve). Supabase accepteert eigen sjablonen pas met een eigen mailserver:

1. **Resend → Domains**: het afzenderdomein moet **Verified** zijn (zie "Uitgaande mail naar eigenaren", stap 2).
2. **Supabase → Authentication → Emails → SMTP Settings**: aanzetten, host `smtp.resend.com`, poort `465`, gebruiker
   `resend`, wachtwoord = de Resend-API-sleutel, afzender bijvoorbeeld `VrijStaan <inloggen@mail.jouwdomein.nl>`.
3. Daarna in een terminal: `SUPABASE_ACCESS_TOKEN=… web/scripts/inlogmail.sh`. Dat zet het sjabloon voor de inlogcode
   en de bevestiging, en de maillimiet op 30 per uur (de ingebouwde mailer: 2 per uur voor de hele site).

## 7. Checklist voordat je live gaat

- [ ] Domein koppelen en `NEXT_PUBLIC_SITE_URL` instellen (stap 3)
- [ ] Site URL en redirect-URL's in Supabase Auth (stap 4) en eigen SMTP
- [ ] Google, Apple en Facebook aanzetten in Supabase Auth (stap 4) en Facebook-app op Live
- [ ] Beheeraccount aanmaken (stap 4)
- [ ] In **Instellingen** het echte contactadres invullen (nu staat er `hallo@vrijstaan.nl`)
- [ ] Bedrijfsgegevens (naam, adres, KvK, btw) invullen in `web/src/lib/company.ts` (privacy, voorwaarden en
      disclaimer gebruiken die automatisch) en de teksten laten nalezen door een jurist
- [ ] Optioneel: OpenRouteService-sleutel voor eigen rijtijden-quotum

### Drukte op de eerste dag (verbindingen en caching)

De website opent zelf **geen** databaseverbindingen: alle data loopt via de Supabase REST-API (PostgREST), die
een eigen pool van verbindingen beheert. Bij veel bezoekers houden drie lagen de database rustig:

1. **Next.js-cache** (`"use cache"` in `web/src/lib/places.ts`): de lijst met plekken wordt hoogstens eens per
   paar minuten opgehaald, ongeacht het aantal bezoekers. Detailpagina's halen alleen hun eigen plek op.
2. **CDN-cache van Vercel** (`s-maxage` op `/api/places` en `/api/towns`): de kaart- en zoekdata komt van de edge.
3. **Vangnet**: bij een 429/5xx probeert de site het één keer opnieuw en valt daarna terug op de snapshot.

Heb je ooit een directe Postgres-verbinding nodig (scripts, migraties, eigen server-code), gebruik dan de
**Supavisor-pooler in transaction mode (poort 6543)**, nooit `db.<ref>.supabase.co:5432`. Het gratis project heeft
maar 60 verbindingen. Zie `web/.env.example` voor het formaat.

- [ ] Vóór de lancering in Supabase → Reports controleren dat het aantal verbindingen ruim onder de 60 blijft

---

## 8. Problemen oplossen

| Probleem | Oplossing |
|---|---|
| "Geen beheertoegang" na inloggen | Je e-mailadres staat niet in `private.admin_invites`, of het account bestond al vóór de uitnodiging. Voeg het toe met `insert into public.admins (user_id, email, role) select id, email, 'admin' from auth.users where email = '...';` |
| Bevestigingsmail komt niet aan | Controleer de spammap; stel eigen SMTP in (stap 4) |
| Rijtijden "niet beschikbaar" | De routeserver is tijdelijk onbereikbaar; de site valt terug op hemelsbrede afstand en zegt dat er eerlijk bij. Met `ORS_API_KEY` heb je een tweede bron |
| Pipeline lijkt stil te staan | **Admin → Logs → Systeem en fouten** en **Data-imports**. Knop **Nieuwe websites lezen** in Instellingen plant ze opnieuw in |
| Database opnieuw opzetten in een ander project | Voer de bestanden in `web/supabase/migrations/` op volgorde uit (nulmigratie eerst), daarna `web/supabase/seed.sql` (de cron-taken zitten in de migraties), deploy `web/supabase/functions/pipeline` (zonder JWT-controle), zet een geheime sleutel in `public.internal_secrets` (`name = 'pipeline_key'`) en pas de projectnaam in `private.call_pipeline` aan |


## Uitgaande mail naar eigenaren (README 135)

Staat gebouwd, maar **uit**. Niets wordt verstuurd tot je het zelf aanzet.

**Zonder eigen domein kan het niet.** Resend verstuurt alleen vanaf een domein dat jij kunt verifiëren; `gmail.com` is niet
van jou. Zonder geverifieerd domein stuurt Resend alleen naar het adres van je eigen Resend-account. Versturen vanaf je
persoonlijke Gmail (SMTP) doen we bewust niet: ~2.000 koude mails vanaf een privéaccount kan leiden tot een blokkade van je
hele Google-account. Een domein kost ongeveer € 5 tot 10 per jaar. Controleer eerst of je `vrijstaan.nl` al hebt: de site
verwijst daar al naar door (zie `COMPANY.email`, `hallo@vrijstaan.nl`). Dan hoef je niets te kopen.

Je Gmail-adres komt nergens in de mail of op de site. Eigenaren zien alleen het afzenderadres op je domein, bijvoorbeeld
`VrijStaan <plek@mail.jouwdomein.nl>`. Hun antwoorden gaan naar het inbound-adres van Resend (`OUTREACH_REPLY_TO`), niet naar
je Gmail.

### Stappen, in deze volgorde

1. **Domein.** Heb je er geen: registreer er een bij een registrar (bijvoorbeeld TransIP, Hostnet, Namecheap of Cloudflare).
   Zet WHOIS-privacy aan.
2. **Resend → Domains → Add Domain.** Vul een subdomein in, bijvoorbeeld `mail.jouwdomein.nl`. Resend toont drie of vier
   DNS-records (SPF, DKIM, soms DMARC). Zet die bij je registrar onder DNS-beheer en klik in Resend op **Verify**. Wacht tot de
   status **Verified** is (minuten tot een uur).
3. **Twee sleutels maken.** In een terminal: `openssl rand -hex 32`, twee keer. Eén wordt `OUTREACH_KEY`, de andere
   `OUTREACH_CRON_KEY`. Bewaar ze in je wachtwoordmanager; plak ze nergens openbaar (de repository is openbaar).
4. **Supabase → SQL Editor:** `insert into internal_secrets (name, value) values ('outreach_key', '<OUTREACH_KEY>') on
   conflict (name) do update set value = excluded.value;`. Dit werkt pas nadat de migratie is toegepast (stap 7).
5. **Vercel → project → Settings → Environment Variables** (Production):
   - `OUTREACH_KEY` (stap 3)
   - `OUTREACH_CRON_KEY` (stap 3)
   - `OUTREACH_FROM`, bijvoorbeeld `VrijStaan <plek@mail.jouwdomein.nl>`
   - `OUTREACH_REPLY_TO`, het inbound-adres uit Resend (Emails → Receiving), waar antwoorden binnenkomen
   - `OUTREACH_BASE_URL`: `https://camperdashboard-vrijstaan.vercel.app` (de afmeld- en privacylink in de mail; werkt ook als
     de site niet is aangekondigd; `vrijstaan.nl` stuurt met een 301 door en een één-klik-afmelding overleeft dat niet)
   - `RESEND_API_KEY`: de API-sleutel uit Resend (versturen en de inhoud van binnenkomende mail ophalen)
   - `RESEND_WEBHOOK_SECRET`: het geheim van de webhook voor binnenkomende mail (Resend → Webhooks)
   - `OWNER_INBOX_KEY`: sleutel waarmee de webhook antwoorden van eigenaren in de database zet
   Daarna **Redeploy**.
6. **GitHub → Settings → Secrets and variables → Actions → New repository secret:** `OUTREACH_CRON_KEY` (zelfde waarde) en
   `OUTREACH_PROEF_ADRES` (je eigen adres voor de proefmail; een geheim, want de repository is openbaar).
7. **Resend → Webhooks:** op de bestaande webhook (`…/api/webhooks/inbound-email`) ook de events `email.delivered`,
   `email.bounced` en `email.complained` aanvinken. Zonder die events merkt de noodrem een spamklacht niet.
8. **PR #141 samenvoegen.** Daarna past de agent de migratie `20261119200000_outreach.sql` toe (staat los van de website,
   dus de live site breekt niet).
9. **Proefmail.** GitHub → Actions → **Mail naar eigenaren** → Run workflow → vink **proef** aan. Er gaat één voorbeeldmail
   naar `OUTREACH_PROEF_ADRES`, met `[PROEF]` in het onderwerp, over een verzonnen plek; er wordt niets vastgelegd. Controleer:
   komt hij aan (niet in spam), staat de afzender goed, werken de privacylink en de afmeldlink?
   Antwoord erop en kijk of het antwoord in `owner_replies` verschijnt.
10. **Aanzetten.** Supabase → SQL Editor, ingelogd als beheerder in de site: `select public.admin_outreach_set(true);`. Uitzetten
    kan altijd: `select public.admin_outreach_set(false);`. Overzicht: `select public.admin_outreach_overview();`.

Het dagquotum begint op 25 en verdubbelt elke 3 dagen tot 200; verzenden gebeurt alleen op werkdagen van 08:00 tot 17:00. Een
spamklacht of meer dan 3% harde bounces zet de campagne zelf uit (`paused_reason`).

Voorbeelden bekijken zonder te versturen: `node --no-warnings --import ./tests/register.mjs scripts/outreach-preview.ts voorbeelden.json uitvoermap`
(in `web/`). Het bestand is een lijst plekken zoals `outreach_next` ze geeft; elke mail komt als tekst in beeld en als `.html`
in de uitvoermap.

## Scraper uitrollen (edge function `pipeline`)

De functie in Supabase bestaat uit één regel die de code uit GitHub haalt, vastgezet op een commit:

```ts
import "https://raw.githubusercontent.com/patrickdereuver98-lab/Camperdashboard/<commit>/web/supabase/functions/pipeline/index.ts";
```

Supabase bundelt die code bij het uitrollen; daarna hangt de functie niet meer van GitHub af. Nieuwe versie: commit en
push de wijziging in `web/supabase/functions/pipeline/`, zet de nieuwe commit in die regel en rol uit met
`verify_jwt` uit (de functie controleert zelf de `x-pipeline-key`).

Met de Supabase CLI doet een script dat in één keer (alleen commits die op `main` of `acceptatie` staan):

```bash
SUPABASE_ACCESS_TOKEN=… web/scripts/deploy-pipeline.sh origin/main
```

Geheimen: de functie gebruikt `SUPABASE_URL` en `SUPABASE_SERVICE_ROLE_KEY` (geeft Supabase zelf mee) en
`internal_secrets.pipeline_key` in de database. Alleen voor de AI-lezer (README 140) is één geheim nodig:

1. Kopieer `GEMINI_API_KEY` uit Vercel (Settings → Environment Variables), of maak een sleutel in Google AI Studio.
2. Supabase → project vrijstaan → Edge Functions → Secrets → Add new secret: naam `GEMINI_API_KEY`, de sleutel als
   waarde. Optioneel `GEMINI_MODEL` (standaard `gemini-2.5-flash`; aanpassen als Google dat model uitfaseert).
3. Klaar: cron `ai-lezer` draait (ritme hieronder). Voorstellen staan in Mission Control → Triage Inbox met
   bron "ai-lezer", citaat en bronlink. Zonder sleutel doet de cron niets.

Snelheid: cron `ai-lezer` leest elke minuut 20 plekken, 5 tegelijk (±1.200 per uur); cron `ai-tekst` haalt elke minuut voor 10 plekken zonder
opgeslagen tekst eerst de websitetekst op (alleen lezen, niets in de plek). Raakt de gratis limiet van Gemini op (429),
dan wacht de AI-lezer een uur en telt de poging niet. Sneller kan door `"n":4` hoger te zetten (hoogstens 10). Noteer elke nieuwe
versie in het implementatieplan en zet in de eerste regel van de stub welke versie het is.

Controle na het uitrollen (schrijft niets): `select private.call_pipeline('{"action":"promote"}'::jsonb);` en daarna
het antwoord in `net._http_response` (status 200).

## Dataketen: partnerdata naar places

Wekelijks (maandag 02:47 UTC) haalt de workflow **Dataketen** (`.github/workflows/data_pipeline.yml`) alle bronnen
uit `tools/data-collectors/bronnen.json` op, voegt ze samen in `geo_master` (`merge_master`) en zet wat aan de
bronregels voldoet in `places` (`promote`). Met de hand starten is standaard een proef.

1. **Bron toevoegen** in `bronnen.json` (Overpass, API of bestanden), sleutels als GitHub-secret met de naam uit het
   bestand. Zie `tools/data-collectors/README.md`. Alleen bronnen met `"status": "actief"` draaien. Een lijst uit een
   directory (Archies, SVR, ACSI en dergelijke) alleen met schriftelijke toestemming (bronnenbeleid, Databankenwet).
2. **Bron beoordelen.** Niets gaat naar `places` voordat een mens de bron toestaat. Kijk of het om legale plekken gaat
   (geen wildkampeerlijst) en hoe betrouwbaar de bron is (tier 1 = eigenaar of overheid, 2 = eigen lijst van een
   partner, 3–5 = gidsen, fora):

   ```sql
   insert into public.geo_bronnen (bron, naam, tier, status, soort, beoordeeld_op)
   values ('partner_x', 'Partner X', 2, 'toegestaan', 'camperplaats', now());
   ```

   Tier 3–5 komt pas door met twee verschillende toegestane bronnen voor dezelfde plek. Stoppen met een bron:
   `update public.geo_bronnen set status = 'geblokkeerd' where bron = 'partner_x';`
3. **Uitkomst bekijken**: `select promotie, promotie_reden, count(*) from public.geo_master group by 1, 2;`. Nieuwe
   plekken staan in `places` met `sources.geo_master` en zijn concept tot ze contact en kernfeiten hebben (zoals
   elke nieuwe OSM-plek); bestaande plekken worden alleen gekoppeld en niet aangepast.

## Meer plekken vinden

**Officiële bekendmakingen (sinds README 140).** Elke maandag haalt de pipeline de publicaties van gemeenten over
camperplaatsen op (vergunningen en besluiten, met adres en vaak coördinaten). Mission Control → Kandidaten toont de
publicaties zonder bekende plek binnen 300 m. Bekijk de link en de kaart; staat de plek er echt, voeg hem dan toe via
Beheer → Plekken en zet de kandidaat op "Toegevoegd". Een aanvraag is nog geen plek. Met de hand starten:
`select private.call_pipeline('{"action":"bekendmakingen","background":true}'::jsonb);`


- **Websites zoeken** (automatisch, cron `discover`, eigen edge function `discover`): voor plekken zonder website
  probeert de functie adressen uit de
  naam (zoals `campingdekraai.nl`). Een site telt alleen als de pagina de naam én de plaats, postcode of het
  telefoonnummer noemt. Gevonden sites worden daarna gewoon gescraped. Resultaat per plek: `places.sources->'discovery'`.
- **Doe mee** (`/doe-mee`): deel deze link in de Facebookgroep. Leden vullen de vertrektijd in van plekken waar die
  nog onbekend is. Alles komt binnen in **Beheer → Inzendingen**; pas de plek daarna aan in **Beheer → Plekken**.
