# Backlog voor de autopilot

> Onderhouden door de planner (dagelijks) en bijgewerkt door de bouwer en bewaker. Bron: [`LANCERING.md`](LANCERING.md),
> [review 16 november](review-2026-11-16.md), [`admin-redesign.md`](admin-redesign.md). Eerste versie 8 december 2026.
> Basisbranch voor alle taken: `acceptatie` (gelijk aan `main` sinds 8 december). Omvang: S tot een uur, M een paar
> uur, L meer. De bouwer pakt de eerste taak van boven die niet "in uitvoering" is en geen besluit van Patrick nodig heeft.
> De bewaker merget alleen PR's die geen auth, RLS, beveiligingsfuncties, workflows of instellingen raken.

## Wacht op Patrick

| # | Vraag | Waarom het blokkeert |
|---|---|---|
| P1 | Is `vrijstaan.nl` van jou en wijs je de DNS naar Vercel (en zet je `NEXT_PUBLIC_SITE_URL`)? | Canonicals, sitemap, mail en Search Console (LANCERING blokkade 1) |
| P2 | Wil je de geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` zetten in GitHub Actions? | Er is nog nooit een back-up gemaakt (blokkade 3); hersteloefening 3.4 hangt eraan |
| P3 | Welke bedrijfsnaam, welk adres, KvK en btw komen in `lib/company.ts`? (hobby zonder KvK mag, zeg dat dan) | Juridische pagina's tonen "[nog invullen]" (blokkade 4) |
| P4 | Zet je Dependabot-meldingen aan voor de repo? | Het draaiboek belooft directe beveiligingsupdates (R91) |
| P5 | De stealth-lezer omzeilt weringen van websites. Houden we dat, of beperken we het tot sites zonder `robots.txt`-verbod? Pas dan kan er een eerlijke `/bot`-pagina komen en kloppen de voorwaarden | R90: voorwaarden verbieden automatisch uitlezen, de lezer doet het zelf |
| P6 | Welke bronnen noemen we op de privacypagina met licentie (OSM, PDOK, Archies)? Archies staat op `toegestaan` in `geo_bronnen`; mag dat? | R90: de pagina noemt nu alleen OSM en de eigen website |
| P7 | Rol support: wat mag support wel en niet (README #1)? | Beheer-redesign fase 7 en R-rollen |
| P8 | R16 (uitvoering meer vertrektijden) en de 90%-eis voor prijzen (besluit 4): wat is het besluit? | LANCERING 1.1 en 1.2 |
| P9 | Eigen SMTP en OAuth-sleutels (Google, Apple, Facebook) in Supabase Auth | Inloggen en wachtwoord-reset (LANCERING 1.6) |
| P10 | Test jij 3.2 op een echte iPhone en Android op `camperdashboard.vercel.app`? | Testplan PRD, niet door een agent te doen |
| P11 | PR #239 (R76 limieten per afzender, migratie `20261208150000`) raakt beveiligingsfuncties en de privacyverklaring. Wil je hem nakijken en mergen? CI is groen, ook `herbouw` | De bewaker merget geen beveiligingsfuncties zelf |

## Taken voor de bouwer

| # | Taak | Waarom | Bestanden | Klaar als | Omvang |
|---|---|---|---|---|---|
| 1 | R75: contactvelden niet meer in bulk leesbaar voor `anon` (view `places_public` zonder `email`, `phone` en `sources`; adres server-side op de plekpagina) | `anon` leest 1.938 e-mailadressen via REST (review 16 november R75) | nieuwe migratie, `web/src/lib/places.ts`, plekpagina, herbouwtest | `anon` kan `places.email` en `phone` niet meer selecteren; plekpagina toont contact nog; security- en database-review gedaan. **Raakt RLS: de bewaker merget niet, Patrick beslist** | L |
| 2 | ~~R76~~ gebouwd 8 december (PR naar `acceptatie`, migratie `20261208150000_limieten_per_afzender`). Rest na samenvoegen: migratie live toepassen en controleren dat `rate_counter` emmers met `:ip:` krijgt (anders komt `cf-connecting-ip` niet aan en geldt alleen de globale grens) en met een vervalste `x-forwarded-for` dat de hash niet verandert | | | | |
| 3 | R90: privacyverklaring noemt alle bronnen en rechten (PDOK, Archies, foto's van websites met naamsvermelding) | Verklaring noemt alleen OSM en de eigen website; wacht op P5 en P6 voor de definitieve tekst | `web/src/app/(site)/privacy/page.tsx`, `docs/bronnenbeleid.md` | Elke bron in `geo_bronnen` met licentie staat erin; eerst P6 | S |
| 4 | C.2: crons als migratie en `baseline/cron.sql` laten kloppen met live (`discover` en `scrape` staan er op het oude ritme) | Een herbouw zet de oude cron-ritmes terug (R67) | `web/supabase/baseline/cron.sql`, migratie, `docs/draaiboek.md` | Herbouwtest vergelijkt cron met live; versies in `schema_migrations` gelijk aan de bestanden (zie LANCERING C.2) | M |
| 6 | 3.3 herhalen: dezelfde lab-meting (`web/scripts/lab-meting.mjs`) op een vaste machine (CI-runner) naast een oudere versie, zodat LCP-cijfers vergelijkbaar zijn | Eerste meting van 8 december wijkt af door de meetomgeving ([verslag](lab-meting-2026-12-08.md)) | `.github/workflows/` (raakt workflows: Patrick), `web/scripts/lab-meting.mjs` | Cijfers van twee versies op dezelfde machine | M |
| 7 | C.1 (R65): Mijn reis sneller (TBT 1.268 ms in het lab van 16 november) | Zwaarste pagina van de site | `web/src/app/(site)/mijn-reis/` | TBT onder 600 ms in hetzelfde lab, zonder functieverlies, tests groen | L |
| 8 | 2.3: Zoeken haalt het doel nog niet (TBT 594 ms, LCP 3,0 s) | R33 tot en met R36 deels | `web/src/app/(site)/zoeken/` | LCP onder 2,5 s in het lab | L |
| 10 | Admin-redesign fase 6 (kop, lege staten en h2 klaar op 8 dec; rest: grafieken volgens dataviz): Marketing en Statistieken met dezelfde kop en bouwstenen; grafieken volgens de dataviz-regels | [`admin-redesign.md`](admin-redesign.md) | `web/src/app/admin/marketing/`, `statistieken/` | Zelfde `PageTitle intro`, lege staten en `Loading`; axe 0 | M |
| 11 | 0.5 (R84): 13 stock-foto's nog in de data opruimen | Foute foto's bij plekken | live data via `web/scripts/sql.sh`, pipeline | Telling vóór en na vastgelegd; alleen verwijderen wat aantoonbaar stock is | S |
| 12 | D.1: tweede steekproef van 30 plekken (vertrekregel ≥ 90% juist, Zonder vertrektijd 100%) | Voorwaarde voor de livegang | `docs/data/` | Verslag met per plek bron, uitkomst en afwijking | M |
| 13 | R39: SEO-06 tot en met 15 per punt afmaken | 2.6 staat op deels | `web/src/app/(site)/camperplaatsen/`, `docs/review/` | Per punt afgevinkt met bewijs | M |
| 14 | 3.1 (vanaf 19 december): alleen fixes. Draai de volledige e2e en `sweep` op `main` en herstel wat rood is | Bevriezing voor de livegang | `web/e2e/` | Alles groen op de publieke site | M |
| 15 | Zoek zelf de kleinste zinvolle verbetering (snelheid, toegankelijkheid, SEO, UX, tests) met bewijs uit de code of een meting | Vult de uurslots als 1 t/m 14 geblokkeerd zijn | n.v.t. | Bewijs in de PR-beschrijving | S |

## Opgemerkt (nog niet ingepland)

- De bouwer-run op 8 december 08:03 ontdekte dat `acceptatie` 68 commits achterliep op `main`. Sindsdien gelijkgetrokken;
  houd ze gelijk door na elke release `main` terug te mergen in `acceptatie`.
- Geplande taken die als verse sessie starten kunnen niet pushen (403): de repo is geen bron van die sessies. Ze draaien
  daarom in de hoofdsessie. Duurzaam: de repo toevoegen aan de bronnen van de geplande taken (claude.ai, Routines).
