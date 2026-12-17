# Draaiboek: als er iets misgaat

> Voor Patrick en voor agents. Wat je doet bij een kapotte uitrol, hoe je de database terugzet, wat er bewaakt wordt
> en welke instellingen buiten de code liggen. Bijgewerkt: 16 oktober 2026.

## 1. Een uitrol terugdraaien

**De site (Vercel).** Elke push naar `main` is een nieuwe deployment. Is de site kapot:

1. Vercel → project → **Deployments** → de laatste deployment die wel werkte → **⋯ → Instant Rollback**. Binnen een
   minuut staat de oude versie weer live. De database verandert hierdoor niet.
2. Daarna de oorzaak terugdraaien in git, zodat de volgende push hem niet terugbrengt:
   `git revert <commit>` op een branch, PR naar `acceptatie`, dan naar `main`. Nooit force-pushen op `main`.
3. Na de revert staat de rollback in Vercel niet meer vast: de nieuwe deployment van `main` neemt het over.

**De database (migraties).** Een migratie op de live database draai je niet terug met Vercel. Daarom:

- Schrijf bij elke migratie in `web/supabase/migrations/` onderaan als commentaar de omgekeerde SQL (`drop function`,
  `alter table ... drop column`, de oude versie van een functie).
- Ging er data verloren, zet dan de tabel terug uit de laatste back-up (§2), niet de hele database.

**Edge functions (scraper).** De functie `pipeline` haalt zijn code uit een vaste commit op GitHub (zie
`HANDLEIDING.md`, "Scraper uitrollen"). Terugdraaien betekent de vorige commit in de importregel zetten en opnieuw
uitrollen.

## 2. Back-up en database terugzetten

Het gratis Supabase-plan heeft geen back-ups die je zelf kunt terugzetten. Daarom draait elke zondag de
workflow **Back-up** (`.github/workflows/backup.yml`):

- een dump van de schema's `public` en `private`;
- een **hersteltest**: de dump gaat in een lege Postgres met PostGIS en per tabel wordt het aantal rijen vergeleken
  met de bron. Wijkt iets af, dan faalt de workflow en krijg je een mail van GitHub;
- de dump wordt versleuteld (AES-256) en 30 dagen bewaard als artifact. De repository is openbaar en de dump bevat
  e-mailadressen, dus nooit onversleuteld opslaan.

**Eenmalig instellen** (GitHub → Settings → Secrets and variables → Actions → **Secrets**):

| Geheim | Waar vandaan |
|---|---|
| `SUPABASE_DB_URL` | Supabase → **Connect** → *Session pooler* (de regel met `postgresql://postgres.<project>:<wachtwoord>@...:5432/postgres`) |
| `BACKUP_PASSPHRASE` | Zelf verzinnen: een lange willekeurige zin. Bewaar hem ook in je wachtwoordmanager; zonder deze zin is de back-up waardeloos |

Daarna één keer handmatig starten: Actions → **Back-up** → *Run workflow*, en kijken of hij groen wordt.

**Terugzetten.**

1. Actions → Back-up → de run van de gewenste datum → artifact downloaden en uitpakken.
2. De back-up is één versleuteld archief (`vrijstaan-<datum>.tar.gpg`). Ontsleutel en pak uit (het eerste commando vraagt om de zin):
   `gpg --decrypt vrijstaan-<datum>.tar.gpg > vrijstaan.tar && tar -xf vrijstaan.tar`.
   Dat geeft `vrijstaan-<datum>.dump` (de schema's `public` en `private`) en de map `extra/` met vier CSV-bestanden:
   `auth_users.csv` (id, e-mail, aanmaakdatum), `storage_buckets.csv`, `storage_objects.csv` (alleen de metadata, niet
   de bestanden zelf) en `cron_job.csv` (de cron-taken). Niet in de back-up: de wachtwoorden en `auth.identities` van
   accounts, en de foto's en documenten zelf in storage (review november, R67).
3. Eén tabel terugzetten (bijvoorbeeld reviews), eerst in een tijdelijk schema om te vergelijken:
   `pg_restore --no-owner --no-privileges --data-only --table=reviews --dbname="$SUPABASE_DB_URL" vrijstaan-<datum>.dump`.
   Leeg de tabel vooraf alleen als je zeker weet dat de back-up beter is dan wat er nu staat.
4. Alles terugzetten in een **nieuw** Supabase-project: eerst de migraties uit `web/supabase/migrations/` (zodat rollen,
   rechten en extensies kloppen), daarna `pg_restore --no-owner --no-privileges --data-only` met hetzelfde `.dump`-bestand.
   De cron-taken komen mee met de migraties (sinds 8 december de migratie `20261208100000_cron_gelijk_aan_live`); het bestand
   `web/supabase/baseline/cron.sql` is alleen nog een leesbaar overzicht. Controle in het nieuwe project:
   `select jobname, schedule from cron.job order by jobname;` geeft dezelfde 27 taken als `web/supabase/baseline/cron-live.txt`.
   Migratieversies live naast de bestanden leggen: `web/scripts/baseline/migraties-vergelijk.sh`.

## 3. Bewaking

| Wat | Hoe | Wie krijgt bericht |
|---|---|---|
| Site online | `.github/workflows/monitor.yml`, elk uur `/`, `/zonder-vertrektijd` en `/sitemap.xml` | GitHub mailt bij een mislukte run |
| Database en data | Zelfde workflow: Supabase antwoordt en er staan minstens 1.000 plekken online | Idem |
| Database actief houden | `keepalive.yml`, dagelijks | Idem |
| Back-up en hersteltest | `backup.yml`, wekelijks | Idem |
| Fouten in de site | Tabel `app_logs`, te zien in **Beheer → Logs** | Nog niemand automatisch; kijk wekelijks |
| Pipeline | **Beheer → Overzicht** en **Logs → Data-imports** | Nog niemand automatisch |
| Alarm per mail | `web/scripts/alarm.mjs`, elk uur door de bewaker-run: `health()` (ook een stil leeskanaal), de laatste drie sitecontroles van `ops_probe`, de laatste back-up en de geschatte Supabase-egress van de laatste 24 uur (`web/scripts/egress.mjs`, alarm boven 4 GB per 30 dagen, backlog 98) | Het adres in `private.alarm_instelling`, alleen bij een nieuw of opgelost alarm (via Resend) |

Alarmadres zetten of wijzigen (één regel SQL, het adres staat nooit in de repo):
`update private.alarm_instelling set adres = 'jij@voorbeeld.nl', gewijzigd_at = now();`. Zonder eigen domein bij
Resend komt een alarmmail alleen aan op het adres waarmee het Resend-account is aangemaakt. Proef:
`node web/scripts/alarm.mjs --proef <adres>`; wat de laatste runs zagen:
`select gedraaid_at, mail, nieuw, opgelost, reden from private.alarm_run order by gedraaid_at desc limit 10;`.
Egress los nakijken: `node web/scripts/egress.mjs` (verzoeken, rijen per soort, schatting en prognose per 30 dagen;
nodig: `SUPABASE_ACCESS_TOKEN`). Het is een schatting uit de gateway-logs (rijen maal gemeten gzip-bytes per rij); de
echte teller staat in Supabase, Settings, Usage, Egress.

Om de site mee te bewaken: GitHub → Settings → Secrets and variables → Actions → **Variables** → `SITE_URL` met het
adres zonder `/` aan het eind (bijvoorbeeld `https://vrijstaan.nl`). Zorg dat je in GitHub onder *Settings →
Notifications → Actions* "Notify on failed workflows only" aan hebt staan.

## 4. Kosten en limieten

| Dienst | Plan | Wat er gebeurt bij de limiet | Actie |
|---|---|---|---|
| Vercel | Hobby (gratis) | Geen rekening; bij overschrijding pauzeert Vercel functies of vraagt om een upgrade | Bij inkomsten naar Pro (Hobby is niet-commercieel, open punt 6) en daar meteen **Spend Management** met een maximum en mail instellen |
| Supabase | Free | Geen rekening; boven 500 MB database gaat het project alleen-lezen. Nu 52 MB | Bij overstap naar Pro de **Spend Cap** aan laten staan en in *Organization → Billing* een budgetmelding zetten |
| OpenRouteService | Gratis sleutel | Rijtijden vallen terug op OSRM, daarna op hemelsbreed | Niets; de site zegt het eerlijk |
| GitHub Actions | Openbare repository | Gratis | Niets |

Zet ook nu al een tweestapsverificatie aan op GitHub, Vercel en Supabase: wie daar binnenkomt, heeft de hele site.

## 5. E-mail en domein

Zodra er een eigen domein en een mailprovider zijn (nodig voor inlogmails, wachtwoord-reset en antwoorden op
tickets), zet je in de DNS van het domein:

| Record | Doel | Voorbeeld |
|---|---|---|
| SPF (`TXT` op het domein) | Welke servers mogen mailen namens het domein | `v=spf1 include:<van je mailprovider> -all` |
| DKIM (`TXT` of `CNAME`, door de provider gegeven) | Handtekening onder elke mail | Kopieer letterlijk uit de provider |
| DMARC (`TXT` op `_dmarc`) | Wat ontvangers doen met mail die SPF of DKIM niet haalt | Begin met `v=DMARC1; p=none; rua=mailto:<jouw adres>`, na twee weken zonder problemen `p=quarantine` |

Kies een provider met servers in de EU (bijvoorbeeld Postmark of Resend in de EU-regio) en vul hem in bij Supabase →
Authentication → **SMTP Settings**. Test daarna: account aanmaken, inloglink, wachtwoord vergeten.

## 6. Beveiligingsheaders

`web/next.config.ts` zet onder andere een Content-Security-Policy. Laadt de site iets van een nieuw domein (een
script, een kaartdienst, een API die de browser zelf aanroept), dan blokkeert de browser dat tot het domein in de
CSP staat. Foto's mogen van elk `https:`-adres. Controleer na een wijziging de console van de browser op meldingen
met "Content Security Policy".

## 7. Afhankelijkheden

- Dependabot (`.github/dependabot.yml`) opent elke maandag PR's naar `acceptatie`; beveiligingsupdates komen direct.
- `npm audit --omit=dev` moet 0 meldingen geven. Bekend en geaccepteerd: een melding over `braces` in de lint-tooling
  (`eslint-config-next`), alleen bij ontwikkelen, zonder oplossing van de makers.
- De kaartworker staat niet in git: `web/scripts/copy-maplibre-worker.mjs` zet hem vóór elke build en dev-start in
  `web/public/`. Na een update van `maplibre-gl` gaat dat vanzelf.

## 8. Scenario's

Vier situaties waarvoor het draaiboek tot 8 december geen stappen had (review november R89). Alle SQL loopt via
`web/scripts/sql.sh "<sql>"` (Management API, token uit de omgeving). Noteer bij elk incident wat je zag, wat je deed en
hoe laat, in `docs/incidenten/<datum>.md`.

### 8.1 De lezer is stilgevallen

Teken: **Beheer → Datakwaliteit** of **Mission Control → Logboeken** toont dagen geen nieuwe lezingen, of de run van
`stealth-lezer.yml` of `data_pipeline.yml` is rood.

1. Actions → de workflow → laatste run: lees de foutregel. Geen run in de laatste dagen? Dan is de workflow uitgeschakeld
   of de cron-trigger is gestopt (GitHub zet geplande workflows uit na 60 dagen zonder activiteit in de repo).
2. Start hem handmatig: Actions → de workflow → **Run workflow** (beide hebben `workflow_dispatch`). `data_pipeline.yml`
   heeft een proefstand (`--dry-run`) voor als je eerst wilt kijken.
3. Staan de cron-taken in de database nog aan? `select jobname, schedule, active from cron.job order by jobname;`
   De taken `scrape`, `scrape-refresh`, `scrape-enqueue` en `stealth-enqueue` horen actief te zijn.
4. Lopen de runs wel maar vindt de lezer niets? Controleer de proxy's (`STEALTH_PROXIES`, zie 8.3) en of de sites
   de lezer weigeren. Dat is een bronnenbeleid-vraag, geen storing (zie `docs/bronnenbeleid.md`).

### 8.2 Massaal foute vertrektijden

Teken: de teller van wijzigingen in **Mission Control → Voorstellen** springt omhoog, of een steekproef toont foute
tijden. Het kernfeit is de vertrektijd; een foute tijd is erger dan een lege.

1. Stop de bron eerst. Zet de cron-taak die schrijft uit: `select cron.alter_job((select jobid from cron.job where
   jobname = 'scrape'), active := false);` (idem `scrape-refresh`) en schakel zo nodig de workflow uit in Actions.
2. Bepaal de omvang in **Beheer → Plekken → Geschiedenis** (tabel `place_history`: oud, nieuw en bron per kernveld).
3. Zet terug met **Zet terug** per plek (nieuwste wijziging per veld), of in bulk met een SQL-script dat uit
   `place_history` de oude waarde terugschrijft. Test dat eerst op één plek.
4. Een vertrekregel wordt nooit stil gewist: een wissen is een voorstel. Zie je toch gewiste regels, dan is dat zelf
   een fout; meld hem in het incident.
5. Hervat de bron pas na een fix van de parser en een steekproef (zie `docs/dataplan-2026-11.md`).

### 8.3 Een geheim is verlopen of gelekt

Wat waarvoor dient (Actions → Secrets and variables; de kolom Vervalt is voor jou om in te vullen):

| Geheim | Gebruikt door | Wat valt uit | Vervalt |
|---|---|---|---|
| `SUPABASE_DB_URL` | back-up, marketing, Google-cijfers | Back-up en dataketen falen | |
| `BACKUP_PASSPHRASE` | back-up | Back-up is niet te openen; bewaar hem ook buiten GitHub | |
| `STEALTH_PROXIES` | stealth-lezer | Lezer ziet geweerde sites niet meer | |
| `GOOGLE_PLACES_API_KEY` | Google-cijfers | Geen Google-cijfers | |
| `GEMINI_API_KEY` | triage van afhankelijkheden (Dependabot-secret) | Geen AI-advies: een vaste regel, gemarkeerd als "regel, geen AI" | |
| `DEPENDENCY_LOG_KEY` | triage van afhankelijkheden (Dependabot-secret); zelfde waarde als `internal_secrets.dependency_log_key` in Supabase | Niets gemeld in Mission Control (waarschuwing in de run) | |
| `GSC_SERVICE_ACCOUNT_JSON`, `PAGESPEED_API_KEY`, `IG_ACCESS_TOKEN`, `IG_USER_ID` | marketing | Geen cijfers uit Google en Instagram | |
| `OUTREACH_CRON_KEY`, `OUTREACH_PROEF_ADRES` | `owner-outreach.yml` | De workflow kan niet draaien; de mail staat sowieso op pauze tot het domein er is | |
| `AANLEVERING_SLEUTEL` | `data_pipeline.yml`, ontsleutelt `tools/data-collectors/aanlevering/*.enc` | Versleutelde aanleveringen blijven dicht (de run meldt het en gaat door); bronnen zonder bestand staan op "wacht op bestand" | |
| Sleutels van partner-API's | `data_pipeline.yml`, onder de naam uit `bronnen.json` | Nu gebruikt geen enkele bron een sleutel; `NAAM` in de workflow is een voorbeeld | |

Stappen: vervang het geheim bij de dienst zelf (nieuwe sleutel, oude intrekken), zet de nieuwe waarde in GitHub, start
de workflow handmatig en kijk of hij groen wordt. Is een geheim **gelekt** (bijvoorbeeld per ongeluk in een commit of
log)? Trek hem eerst in bij de dienst, daarna pas ruim je de geschiedenis op. Een geheim dat ontbreekt laat sommige
workflows groen overslaan (marketing, triage); controleer dus na een wijziging dat er echt iets gelezen is.

### 8.4 Datalek

Persoonsgegevens in de database: e-mailadressen van accounts, inzendingen, tickets en reviews. De privacyverklaring
belooft een melding binnen 72 uur bij de Autoriteit Persoonsgegevens als dat verplicht is, en een bericht aan de
betrokkenen bij een hoog risico.

1. **Dicht eerst** wat openstaat: trek sleutels in (8.3), zet een gelekte functie of tabel dicht, publiceer niets.
2. **Leg vast** wat, wanneer, hoeveel mensen en welke gegevens: `audit_log` en `app_logs` (Beheer → Logs) en de
   Supabase-logs. Schrijf de tijd op waarop je het lek ontdekte: de 72 uur lopen vanaf dat moment.
3. **Beoordeel** het risico voor de betrokkenen (alleen e-mailadressen is anders dan wachtwoorden of tickettekst).
4. **Meld** bij de Autoriteit Persoonsgegevens (meldloket datalekken) als er een risico is, binnen 72 uur, en informeer
   de betrokkenen bij een hoog risico. Bij twijfel: melden.
5. **Herstel en leer**: fix de oorzaak met een test, werk dit draaiboek en de privacyverklaring bij.
