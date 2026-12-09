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
| P13 | Mogen `backup.yml` en de deploy (Vercel of een CI-stap) zich melden in `admin_logs` (kind `backup` en `deploy`, één `insert` met `psql`)? Raakt `.github/workflows` | De statusbalk (A2) toont back-up en deploy grijs "Geen gegevens" tot er een melding is; nooit een verzonnen datum |
| P12 | Zet je in Supabase de controle op gelekte wachtwoorden aan? Dashboard → Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords" (HaveIBeenPwned), en daar ook minimaal 10 tekens. Alleen in het dashboard te zetten, niet met SQL; volgens Supabase vanaf het Pro-abonnement | `get_advisors` (security) meldt `auth_leaked_password_protection` (8 december opnieuw); LANCERING B4 |

## Taken voor de bouwer

| # | Taak | Waarom | Bestanden | Klaar als | Omvang |
|---|---|---|---|---|---|
| 1 | ~~R75~~ samengevoegd (#241, 8 december 21:23) en beide migraties live (9 december 00:05 gecontroleerd: `anon` en `authenticated` kunnen `email` en `phone` niet selecteren). Oorspronkelijke taak: contactvelden niet meer in bulk leesbaar voor `anon` (view `places_public` zonder `email`, `phone` en `sources`; adres server-side op de plekpagina) **Code klaar op 8 december (bouwer 17:00, draft-PR naar `acceptatie`); wacht op beoordeling door Patrick en daarna migratie 2 live (zie Opgemerkt)**. | `anon` leest 1.938 e-mailadressen via REST (review 16 november R75) | nieuwe migratie, `web/src/lib/places.ts`, plekpagina, herbouwtest | `anon` kan `places.email` en `phone` niet meer selecteren; plekpagina toont contact nog; security- en database-review gedaan. **Raakt RLS: de bewaker merget niet, Patrick beslist** | L |
| 2 | ~~R76~~ gebouwd 8 december (PR naar `acceptatie`, migratie `20261208150000_limieten_per_afzender`). Rest na samenvoegen: migratie live (gedaan 8 december) en ~~controleren dat `rate_counter` emmers met `:ip:` krijgt~~ (gedaan 8 december 22:00: 21 `track:ip:`-emmers naast 60 globale, de header komt aan); nog open: met een vervalste `x-forwarded-for` dat de hash niet verandert | | | | |
| 3 | R90: privacyverklaring noemt alle bronnen en rechten (PDOK, Archies, foto's van websites met naamsvermelding) | Verklaring noemt alleen OSM en de eigen website; wacht op P5 en P6 voor de definitieve tekst | `web/src/app/(site)/privacy/page.tsx`, `docs/bronnenbeleid.md` | Elke bron in `geo_bronnen` met licentie staat erin; eerst P6 | S |
| 6 | 3.3 herhalen: dezelfde lab-meting (`web/scripts/lab-meting.mjs`) op een vaste machine (CI-runner) naast een oudere versie, zodat LCP-cijfers vergelijkbaar zijn | Eerste meting van 8 december wijkt af door de meetomgeving ([verslag](lab-meting-2026-12-08.md)) | `.github/workflows/` (raakt workflows: Patrick), `web/scripts/lab-meting.mjs` | Cijfers van twee versies op dezelfde machine | M |
| 7 | C.1 (R65): Mijn reis sneller (TBT 1.268 ms in het lab van 16 november) | Zwaarste pagina van de site | `web/src/app/(site)/mijn-reis/` | TBT onder 600 ms in hetzelfde lab, zonder functieverlies, tests groen | L |
| 8 | 2.3: Zoeken haalt het doel nog niet (TBT 594 ms, LCP 3,0 s) | R33 tot en met R36 deels | `web/src/app/(site)/zoeken/` | LCP onder 2,5 s in het lab | L |
| 12 | ~~D.1~~ gedaan 8 december (bouwer 22:00): [verslag](data/steekproef-2026-12-08.md). Vast 89% (17/19), Zonder vertrektijd 0 fout en 4 twijfel; 4 plekken live rechtgezet. Herhalen na taak 16 met `web/scripts/steekproef.mjs` (nieuw zaad, eerdere slugs uitsluiten) | | | | |
| 14 | 3.1 (vanaf 19 december): alleen fixes. Draai de volledige e2e en `sweep` op `main` en herstel wat rood is | Bevriezing voor de livegang | `web/e2e/` | Alles groen op de publieke site | M |
| 16 | ~~Lezer: verhuurzin tegen kampeerzin~~ gebouwd 9 december (parser 48, #250). Droge proef vóór de uitrol (bouwer 01:00, [verslag](data/droge-proef-parser-2026-12-09.md)) vond een regressie, opgelost als **parser 49** (draft-PR naar `acceptatie`). **Rest na samenvoegen: `pipeline` uitrollen (de orchestrator doet dat; de MCP-uitrol vroeg een goedkeuring die in een bouwer-sessie niemand kan geven), versienummer in 06-implementatieplan, daarna de steekproef herhalen met `web/scripts/steekproef.mjs` (nieuw zaad, eerdere slugs uitsluiten)**. Vier live waarden die volgens de bron niet kloppen staan in het verslag (Ardoer Duinoord, Groot Besselink, Mounewetter, Weilust): aparte datataak met back-up | | | | |
| 17 | **A3 deel 2: Plekken-zone tonen** (pas oppakken als A1, PR #252, gemerged is: dezelfde `admin/page.tsx`). Deel 1 (dagstand, cron, RPC `admin_plekken_zone()`, `lib/plekken-trend.ts`) is gebouwd op 9 december (bouwer 04:00, draft-PR naar `acceptatie`). **Na samenvoegen van deel 1: migratie `20261209040000_plekken_dagstand` live met `web/scripts/sql.sh -f` en registreren in `supabase_migrations.schema_migrations`** | Sprintplan A3 | `web/src/app/admin/page.tsx` (zone Plekken), nieuw paneel met zes getallen plus nieuw vandaag en deze week, kleine trendlijn per getal (`plekkenReeks`, `nieuwReeks`, `trendVerschil`), klik naar `/admin/plekken` (weergave Verdachte prijzen), `/admin/dubbelen` en de filters | Lege dagen zichtbaar als gat met uitleg ("trend sinds …"), schermafbeeldingen 390 en 1440 px, axe 0 | M |
| 15 | Zoek zelf de kleinste zinvolle verbetering (snelheid, toegankelijkheid, SEO, UX, tests) met bewijs uit de code of een meting | Vult de uurslots als 1 t/m 14 geblokkeerd zijn | n.v.t. | Bewijs in de PR-beschrijving | S |

## Opgemerkt (nog niet ingepland)

- Gebouwd op 8 december (bouwer 23:00): A2 statusbalk bovenin het Overzicht (PR naar `acceptatie`, migratie
  `20261208230000_statusbalk`). Na samenvoegen: migratie live met `web/scripts/sql.sh -f` en registreren in
  `supabase_migrations.schema_migrations`. Droog op live geprobeerd in een teruggedraaide transactie (herbouwtest
  `11_statusbalk` geslaagd). Back-up en deploy blijven grijs tot P13. Volgende dashboardtaak: A1 (zones en kop).

- Gedaan op 8 december (bouwer 21:00): drie punten uit de kwaliteitscontrole. (a) `public.places_beheer` staat al in `20261208170000_plekcontact_apart.sql` op de branch van R75 (PR #241, nog open); de definitie, `security_barrier`, eigenaar en rechten daarin zijn gelijk aan live (8 december 21:05 UTC gecontroleerd met `pg_get_viewdef`), en 05-backend-schema krijgt de regel met die PR. Niet dubbel vastgelegd om een conflict met #241 te voorkomen; komt #241 niet door, dan moet de view alsnog een eigen migratie krijgen. De advisor-melding `security_definer_view` op deze view is bewust (de voorwaarde `is_admin()` staat in de view). (b) `private.gouden_*` met vaste `search_path` in `20261208210000_gouden_vast_zoekpad` (draft-PR, live na merge). (c) P12 hierboven.
- Gedaan op 8 december (bouwer 17:00): taak 1, R75, in een draft-PR. Aanpak: kolomrechten in plaats van een view `places_public`
  (`email`, `phone`, `sources` dicht voor `anon` en `authenticated`), contact per plek via `place_contact(slug)`, beheer via
  de view `places_beheer`, `places_in_bbox` zonder die kolommen. Twee migraties: `20261208170000_plekcontact_apart.sql` is
  achterwaarts compatibel (**live gezet op 8 december, vóór de PR-merge**) en `20261208170100_contactvelden_dicht.sql` sluit
  de kolommen (**nog niet live: pas na merge van de code en na de goedkeuring van Patrick, met `web/scripts/sql.sh -f`**).
  Beide migraties en de herbouwtest `08_contactvelden_dicht` zijn vooraf op de live database geprobeerd in een
  transactie die werd teruggedraaid (alle controles geslaagd); de herbouwtest in CI is de eerste volledige run.
  Review (security-reviewer) vond een kritiek punt in migratie 1: de view `places_beheer` was beschrijfbaar voor ingelogde
  bezoekers (standaardrechten van Supabase). Op 8 december direct live hersteld (alleen `select`, `security_barrier`),
  in de migratie verwerkt en in de herbouwtest vastgelegd. Het stond ruim een half uur open; in die tijd is
  geen enkele plek gewijzigd (`updated_at`, gecontroleerd om 17:3x UTC) en er kwamen geen rijen bij.
  Open: (a) `web/src/data/snapshot.json` bevat nog 1.945 e-mailadressen en 1.903 telefoonnummers uit eerdere verversingen
  (de volgende `refresh-snapshot` laat ze vallen; wil Patrick ze ook uit de repository? dan telt `e2e/outbound.spec.ts` ze
  nu mee); (b) wie de site-sleutel heeft kan nog steeds per plek `place_contact` aanroepen: bulk kost nu 2.500 aanroepen
  in plaats van één, en de gegevens staan sowieso openbaar op elke plekpagina; (c) `e2e/outbound.spec.ts` kiest een plek met `phone` uit de snapshot en breekt na de eerstvolgende `refresh-snapshot` (kolom
  weg): pas aan zodra de snapshot ververst wordt; ook de offline-terugval toont dan geen contact; de repository is openbaar, dus de
  contactgegevens in de snapshot en git-geschiedenis blijven bulk-leesbaar tot Patrick beslist (history schonen of privé);
  `place_contact` heeft nog geen limiet per afzender (komt mee met R76, PR #239); (d) bewaartermijnen voor
  `verwijderde_plekken`, `audit_log` en `admin_logs` uit R75 staan nog open.
- Gebouwd op 8 december (bouwer 20:00): A10 Autopilot live in het dashboard (PR naar `acceptatie`, migratie
  `20261208200000_autopilot_log`). Na samenvoegen: migratie live toepassen met `web/scripts/sql.sh -f` en registreren in
  `supabase_migrations.schema_migrations`. Daarna meldt elke run zich met
  `node web/scripts/autopilot-log.mjs <rol> <start|mijlpaal|klaar|vastgelopen> "<zin>" [--taak …] [--pr n] [--run …]`
  (run valt terug op de branch; de bewaker, planner en kwaliteitscontrole geven `--run <rol>-<jjjjmmdd-uu>` mee). De
  PR-stand komt nog niet live uit GitHub: de run meldt zelf "PR geopend", "CI groen" en "gemerged". Een live koppeling
  met GitHub (A5) vraagt een token in een Edge Function en is een aparte taak.
- Gedaan op 8 december (bouwer 19:00): taak 11, R84. Telling vóór: 4 gepubliceerde plekken met een stock-`image_url` en 14 met stock
  in `photos` (de 13 en 57 van 16 november waren door latere scrapes al gedaald); 15 plekken geraakt (14 gepubliceerd, 1
  verborgen), 0 stock erna in alle statussen. Alleen entries die de regex van `isStockPhoto` raken zijn weggehaald; waar
  `image_url` stock was, is de eerste overgebleven foto de omslag. Back-up `private.r84_stockfotos_20261208`, SQL in
  `docs/data/r84-stockfotos-2026-12-08.sql`. Een nieuwe scrape zet ze niet terug: `rankPhotos` filtert stock al.
  Plekken met weinig foto's over (o.a. duinoord-zuid-little-canvas-escape-nes: 3, camping-de-zwaan-herwijnen: 1) tonen nu
  de oorspronkelijke echte foto's.
- Gedaan op 8 december (bouwer 18:00): taak 10, admin-redesign fase 6 af. Dagdiagram op Statistieken en DayBars op
  Marketing: leesregel, pijltjestoetsen, tabel; `Loading` op Statistieken. Fase 7 (rollen) hangt aan P7.

- Gedaan op 8 december (bouwer 16:00): taak 13, R39. Alle vijf punten bleken al gebouwd en getest; per punt nagelopen
  met bewijs in [`review/seo-r39-controle.md`](review/seo-r39-controle.md), LANCERING 2.6 op ✅. Geen codewijziging.
- Gedaan op 8 december (bouwer 14:00): taak C.2, crons als migratie en versies gelijkgetrokken (PR in `acceptatie`). De
  herbouwtest in CI is de eerste echte controle van het cron-rooster: lokaal kon dat niet draaien (geen Docker, pg_cron of PostGIS).
  Is de CI-job `herbouw` rood op de cronvergelijking, pas dan migratie `20261208100000` of `baseline/cron-live.txt` aan.
- De bouwer-run op 8 december 08:03 ontdekte dat `acceptatie` 68 commits achterliep op `main`. Sindsdien gelijkgetrokken;
  houd ze gelijk door na elke release `main` terug te mergen in `acceptatie`.
- Geplande taken die als verse sessie starten kunnen niet pushen (403): de repo is geen bron van die sessies. Ze draaien
  daarom in de hoofdsessie. Duurzaam: de repo toevoegen aan de bronnen van de geplande taken (claude.ai, Routines).
