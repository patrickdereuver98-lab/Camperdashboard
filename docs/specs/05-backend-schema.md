# 5. Backend Schema

> Doel: vastleggen welke data we opslaan, hoe die samenhangt en wie wat mag.
> Bron: live database `qkrmthrhwmmmwswmfgwc` op 11 oktober 2026. Het volledige, actuele schema staat sinds
> 8 november 2026 in de nulmigratie `web/supabase/migrations/20261102132558_baseline.sql` (zie "Herbouwen");
> het oude `schema.sql` staat in `web/supabase/archief/` en wordt niet meer bijgewerkt.

## Entiteiten

| Entiteit | Wat het is |
|---|---|
| `places` | Een plek om met de camper te staan (camperplaats, camping, camperparkeerplaats, boerderij, jachthaven) |
| `reviews` | Ervaring van een bezoeker met een plek, gemodereerd |
| `submissions` | Aanmelding van een nieuwe plek, correctie of eigenaarsclaim |
| `tickets` + `ticket_messages` | Supportvraag of DSA-melding, met berichten tussen klant en support |
| `faq` | Veelgestelde vraag met antwoord |
| `site_settings` | Instellingen als sleutel/waarde (contact, mededeling, `publish_threshold`, `website_photos`, `departure_mode`) |
| `admins` | Beheerder of supportmedewerker (gekoppeld aan Supabase Auth) |
| `events` | Anonieme gebeurtenis voor statistieken (alleen met toestemming) |
| `consent_log` | Bewijs van cookiekeuze |
| `audit_log` | Wie heeft wat veranderd in beheer |
| `place_history` | Geschiedenis per plek per kernveld: oud, nieuw, bron, wanneer (ook wat de pipeline veranderde) |
| `app_logs` | Systeem- en pipelinemeldingen, clientfouten |
| `private.github_stand` | Momentopname van GitHub voor de Updates-zone (A5): per rij `opgehaald_at` en `data` (open PR's met CI- en merge-stand en regels, laatste deploys naar productie, Dependabot-meldingen of de reden waarom niet, `fouten`). Geen GitHub-namen; check weigert e-mailadressen en sleutelvormen, vorm en grootte (≤ 200 kB). Schrijven alleen als `postgres` via `private.github_stand_schrijf` (`web/scripts/github-stand.mjs`, elk uur door de bewaker), lezen via `admin_github_stand()`. Migratie `20261211140000_github_stand` |
| `private.alarm_run` en `private.alarm_instelling` | Alarm per mail (D2, backlog 48). `alarm_run`: per run van `web/scripts/alarm.mjs` (elk uur door de bewaker) de uitkomst van `health()`, de open alarmen (`sleutel`, `bericht`), wat er met de mail gebeurde (`verstuurd`, `niets_nieuw`, `geen_adres`, `mislukt`) en de reden; check weigert e-mailadressen en sleutelvormen. `alarm_instelling`: één rij met het adres voor alarmmails (leeg = geen mail; nooit in de repo). Lezen en schrijven alleen als `postgres` via `private.alarm_lees()` en `private.alarm_schrijf(jsonb)`. Migratie `20261212040000_alarmmail` |
| `private.autopilot_log` | Wat de autopilot (bouwer, bewaker, planner, kwaliteitscontrole, briefing) doet: run, rol, stap (`start`, `mijlpaal`, `klaar`, `vastgelopen`), taak, branch, PR-nummer, korte zin. Geen persoonsgegevens of geheimen (check weigert e-mailadressen en sleutelvormen). Schrijven alleen als `postgres` via `private.autopilot_meld` (`web/scripts/autopilot-log.mjs`), lezen via `admin_autopilot()`. Migratie `20261208200000_autopilot_log` (A10) |
| `private.plekken_dagstand` | Eén rij per Nederlandse dag met de stand van de plekken: gepubliceerd, concept, met vertrekregel, zonder prijs, verdachte prijs, dubbelen (zelfde regels als `private.plekken_tellen()`; verdachte prijs zonder de prijzen die beheer heeft vastgezet, migratie `20261209080000_verdachte_prijs_nagekeken`, B6). Gevuld door cron `plekken-dagstand` (21:50 UTC) via `private.plekken_dagstand_meten()` (upsert per dag); een dag zonder meting ontbreekt, er wordt niets teruggerekend. Lezen via `admin_plekken_zone()`. Geen persoonsgegevens. Migratie `20261209040000_plekken_dagstand` (A3) |
| `private.field_log` | Elke wijziging van een kernfeit door `apply_scrape`: plek, veld, oude en nieuwe waarde, parser, tijd. 180 dagen bewaard (cron `veldlog-opschonen`). Migratie `20261118200000_wislog_en_kanalen` (review 16 november 2026, R62) |
| `ingest_runs` | Verloop van data-imports |
| `nl_towns` | Woonplaatsen met coördinaten (zoeken en dichtstbijzijnde plaats) |
| `route_cache` | Gecachete routes en rijtijden |
| `osm_regions`, `osm_queries`, `osm_staging` | OSM-import per provincie: planning, queries en wachtrij |
| `geo_master` | Masterlijst uit partnerdata en open data na ontdubbelen (tussenlaag, niet op de site) |
| `geo_bronnen` | Bronnen van de dataketen en of ze naar `places` mogen (een mens beoordeelt) |
| `internal_secrets` | Sleutel waarmee de database de edge function aanroept |
| `private.scrape_queue` | Wachtrij van websites die de scraper moet lezen |
| `private.stealth_queue` | Wachtrij van de stealth-lezer (Scrapling, [bronnenbeleid §3a](../bronnenbeleid.md)) |
| `private.outreach_config`, `private.outreach_log`, `private.outreach_suppressions` | Uitgaande mail naar eigenaren (README 135): instellingen en noodrem, wat naar wie ging (alleen een hash van het adres) en de afmeldlijst |
| `private.verwijderde_plekken` | Kopie van opgeruimde onbereikbare plekken; een trigger houdt hetzelfde OSM-nummer tegen bij een nieuwe import |
| `private.admin_invites` | E-mailadressen die een beheeraccount mogen aanmaken |
| `profiles` | Profiel van een bezoekersaccount (naam en foto van Google/Apple/Facebook) |
| `user_trips` | Mijn reis van een ingelogde bezoeker (`stops` jsonb, ≤ 200) |
| `place_photos` | Foto van een bezoeker bij een plek, met moderatiestatus; goedgekeurd → `places.photos` |
| `duplicate_dismissals` | Paren plekken die beheer als "geen dubbel" heeft gemarkeerd |
| `crowd_reports` | Drukte-melding van een ingelogde camperaar (rustig, druk, vol); de site toont alleen de laatste 3 uur |
| `push_subscriptions` | Push-abonnement van een browser, gekoppeld aan een account |
| `user_vehicles` | Camperprofiel van een account (naam, maten, brandstof, verbruik) |
| `user_expenses` | Uitgaven onderweg van een account (kosten- en brandstoftracker) |
| `shared_trips` + `shared_trip_members` | Gedeelde reis (samen plannen) en wie meedoet |
| Storage `vehicle-docs` | Privé-map per account voor papieren van de camper (PDF of foto, max. 5 MB) |
| `crowd_watches` | Een ingelogde camperaar volgt een plek 24 uur en krijgt één pushmelding als het rustig wordt |
| `bron.sources` | Bronnenregister: per bron of domein de tier (1 open data/overheid tot 5 reviews) en wat mag ([bronnenbeleid](../bronnenbeleid.md)) |
| `bron.documents` | Een opgehaalde pagina (platte tekst, max. 60.000 tekens) met bron, adres en datum |
| `bron.candidates` | Een gevonden plek die nog niet of wel aan een bestaande plek is gekoppeld |
| `bron.claims` | Eén bewering over één veld van een plek, met letterlijk citaat uit een document |
| `bron.work_items` | Werkverdeling over sessies (per provincie en soort werk), met lease |

## Tabellen

### `places`

| Veld | Type | Verplicht | Standaard | Opmerking |
|---|---|---|---|---|
| `id` | uuid | ja | `gen_random_uuid()` | |
| `slug` | text | ja | | uniek, URL `/plek/<slug>` |
| `osm_type`, `osm_id` | text, bigint | | | samen uniek; leeg voor handmatige plekken |
| `name`, `name_is_generic` | text, boolean | ja | `false` | generiek = "Camperplaats Leek" omdat OSM geen naam had |
| `kind` | text | | | `camperplaats`, `camping`, `parkeerplaats`, `boerderij`, `jachthaven` |
| `lat`, `lng` | double | ja | | |
| `street`, `postcode`, `town`, `province` | text | | | |
| `description`, `description_source` | text | | | bron `website` of `openstreetmap` |
| `price_eur` | numeric | | | ≥ 0; laagste nachtprijs voor een kampeerplek |
| `price_note` | text | | | "vanaf € x per nacht; hoogste genoemde tarief € y" |
| `price_extras` | jsonb | | | `[{label, amount, unit?}]`, bv. Toeristenbelasting, Stroom, Per persoon, Kind, Hond, Douche, Water, Lozen, Extra auto |
| `tourist_tax_included` | boolean | | | |
| `power`, `water`, `dump_station`, `toilet`, `shower`, `wifi`, `dogs` | boolean | | | `null` = onbekend |
| `power_note` | text | | | |
| `capacity` | integer | | | 1–1.999 |
| `max_length_m` | numeric | | | |
| `surface` | text | | | `verhard`, `gras`, `gemengd`, `grind` |
| `open_all_year`, `season` | boolean, text | | | seizoen als "1 april – 31 oktober" |
| `reservation` | boolean | | | |
| `max_stay_nights` | integer | | | Uit OSM `maxstay` of letterlijk van de website (parser 46, dataplan november 2026) |
| `max_height_m` | numeric(3,1) | | | Maximale hoogte uit OSM `maxheight` (migratie `20261120100000`) |
| `max_weight_t` | numeric(4,1) | | | Maximaal gewicht uit OSM `maxweight` |
| `payment` | text[] | | | Betaalwijzen uit OSM `payment:*`: contant, pin, creditcard, contactloos, app |
| `departure` | text | | | `vrij`, `per24`, `vast`; `null` = onbekend |
| `departure_check` | text | | | menselijke controle: `bevestigd`, `voorwaardelijk`, `afgewezen`; `null` = nog niet gecontroleerd. `null` en `bevestigd` staan allebei op Zonder vertrektijd zonder zichtbaar verschil (een bron is genoeg, besluit 18 oktober 2026); `bevestigd` sorteert alleen eerder bij gelijke stand; `voorwaardelijk` en `afgewezen` staan bij Overige. Wordt automatisch leeg als `departure`, `checkout_until` of `times_note` verandert, en na een jaar (cron `departure-recheck`). Uitzondering (backlog 75, migratie `20261212060000`): keurt beheer in de inbox alleen een voorstel voor `times_note` goed en blijven regel en tijd gelijk, dan zet `admin_apply_update` de controle terug zoals hij was (zelfde oordeel, datum en wie; ook `voorwaardelijk` en `afgewezen`, want leegmaken zou de plek naar Zonder vertrektijd schuiven) |
| `departure_checked_at`, `departure_checked_by` | timestamptz, text | | | wanneer en door wie (`beheer`, `eigenaar`); te zetten via RPC `check_departure` (alleen beheer) |
| `checkout_until`, `checkin_from` | text | | | formaat `uu:mm` |
| `checkin_until` | text | | | laatste aankomsttijd, `uu:mm` (scraper vanaf parser 41) |
| `reservation_rule` | text | | | `verplicht`, `mogelijk` of `niet_nodig`; leeg = onbekend. Het oude ja/nee-veld `reservation` blijft als terugval |
| `access_hours` | text | | | slagboom of poort, bv. `07:30–23:00` |
| `access_24h` | boolean | | | |
| `times_note` | text | | | letterlijke zin(nen) van de bron, of "Volgens OpenStreetMap" |
| `website`, `phone`, `email` | text | | | `phone` en `email` (en `sources`) zijn sinds R75 niet meer leesbaar voor `anon` en `authenticated` (kolomrechten, migratie `20261208170100`). De plekpagina haalt ze per plek via `place_contact(slug)`; beheer leest ze via de view `places_beheer`; `service_role` ongewijzigd |
| `operator` | text | | | Beheerder uit OSM (gemeente, ondernemer); telt als contact voor publicatie (besluit 19 oktober 2026) |
| `image_url`, `image_credit`, `photos` | text, text, jsonb | | `[]` | foto's: `[{url, credit, permission?, license?, source?}]` |
| `rating_avg`, `rating_count` | numeric, integer | | `0` | bijgewerkt bij goedgekeurde reviews |
| `completeness` | numeric | ja | `0` | gewogen score 0–1, berekend door trigger |
| `status` | text | ja | `draft` | `draft`, `published`, `hidden` |
| `status_locked` | boolean | ja | `false` | handmatig vastgezet; trigger verandert de status dan niet |
| `geom` | geometry(Point, 4326) | | gegenereerd | uit `lng`/`lat`; GIST-indexen voor `places_in_bbox` en de dubbelen-zoektocht |
| `merged_into` | uuid | | | samengevoegd in deze plek; de oude slug stuurt door (`place_redirect`) |
| `sources` | jsonb | ja | `{}` | `osm`, `website` (tijdstip), `website_fields`, `beheer` (velden die beheer invulde), `duplicate_of`, `website_error` (`at`, `error`: website na drie pogingen niet te lezen; verdwijnt bij de volgende geslaagde scrape), `pdok` (`at`, `afstand`, `velden`: adres aangevuld via PDOK, ook vastgelegd als er niets binnen 75 m lag), `toeristenbelasting` (`url`, `geraadpleegd`, `jaar`: tarief overgenomen uit de gemeentelijke verordening, alleen door `docs/data/toeristenbelasting-2027-2026-12-12/doorvoer-2027-01-01.sql`, backlog 64), `website_parser` (versie van de extractor bij de laatste scrape; een nieuwe versie wist kernvelden die ze niet meer vindt), `vertrekzin_niet_gelezen` (tijdstip van de laatste lezing die geen vertrekregel vond en de oude bronzin nergens las, dus geen wis-voorstel maakte; backlog 82), `stealth` (stealth-lezer: `at`, `pages`, `robots_disallows`, `proxy`, of bij een fout `at`, `error`, `blocked`; zonder fout plant de gewone scraper de plek niet meer in) |
| `last_scraped_at`, `verified_at`, `created_at`, `updated_at` | timestamptz | | | `verified_at`: laatste scrape waarin de website iets over de plek zei |

Indexen: `slug` (uniek), `(osm_type, osm_id)` (uniek), `status`, `province`, trigram op `name`, `(lat, lng)` voor niet-samengevoegde plekken (koppelen in de dataketen, migratie `20261031210000_places_lat_lng.sql`).

### Overige tabellen

**`place_google`** (README 141, migratie `20261121100000`): per plek `google_place_id` (onbeperkt bewaard), `rating` (1 tot 5), `rating_count`, `business_status` en `checked_at`. Geen reviewteksten of namen. Alleen de job `scripts/google-ratings.mjs` schrijft (rol postgres); bezoekers en ingelogde gebruikers mogen lezen. De site toont cijfer en aantal alleen als `checked_at` jonger is dan 30 dagen; plekken met een oudere check komen in de dagelijkse job weer aan bod. Gescheiden van `places`, omdat een update van `places` `updated_at` en het logboek raakt.

**`place_google` (aanvulling 22 november)**: extra kolommen `primary_type`, `types`, `reviews_sampled`, `reviews_recent` (laatste 12 maanden) en `newest_review_at`, voor `lib/google-quality.ts`. `business_status` wordt nu gevuld (OPERATIONAL, CLOSED_TEMPORARILY, CLOSED_PERMANENTLY).

**`updates_queue`** krijgt bron `google-api` en **`discovery_candidates`** bron `google` (migratie `20261122120000`); functies `public.google_aanvullen(dry_run, limit)`, `public.google_kandidaten(dry_run)` (alleen Nederlandse adressen) en `public.google_kandidaten_naar_plekken(dry_run, limit)` (migratie `20261122130000`: concepten met `status_locked`, `sources.google`, in de scrapewachtrij), alleen voor `service_role`.

**`private.place_google_details`** (migratie `20261122110000`): per plek alle overige velden van Google als `jsonb` (zonder reviews en namen), alleen intern. **`private.google_found`**: plekken die Google kent bij het zoeken op camperplaats en camping (`google_place_id`, naam, coördinaten, type, status, cijfer, adres, website, `matched_place_id` en afstand), met de match tegen al onze plekken; alleen intern, een aanwijzing voor Beheer.

**`private.place_google_reviews`** (bronnenbeleid §3c, migratie `20261121110000`): per plek de reviews die de Places API teruggeeft (hoogstens vijf per ophaalronde): `review_ref`, `rating`, `body`, `language`, `published_at`, `fetched_at`. Geen naam van de schrijver. Alleen intern: private schema, RLS aan, geen leesrechten voor bezoekers en ingelogde gebruikers; de job schrijft. Cascade bij verwijderen van de plek. Kolommen `analysed_at` en `ai_result` (review-lezer, migratie `20261121120000`). Voorstellen uit reviews komen in `updates_queue` met bron `google-review`; RPC's `next_review_batch` en `apply_review_reading` zijn alleen voor `service_role`. Bewaartermijn (migratie `20261201100100`, cron `google-reviews-retention`, dagelijks 03:43): weg zodra de review 24 maanden oud is, zonder datum na 30 dagen; dezelfde grens als de review-lezer.

| Tabel | Velden (verplicht met *) | Standaarden en indexen |
|---|---|---|
| `profiles` | id* (= auth.users.id), display_name (≤ 80), avatar_url (https), created_at*, updated_at* | alleen eigen rij lezen/wijzigen |
| `user_trips` | user_id* (pk), stops* (jsonb-array ≤ 200: `{ slug, nights 0–21, notes?: [{ id, text ≤ 500, shared? }] (≤ 10 privé + 10 gedeeld per stop, ≤ 60.000 tekens per reis), point?: { name ≤ 60, lat, lng, kind adres\|kaart } }`; 0 nachten = tussenstop, sinds 19 november 2026; `notes` en `point` sinds 19 november 2026 (README 137), de oude losse `note` wordt bij lezen een privénotitie), updated_at* | alleen eigen rij; de eerste reis op het toestel, met privénotities en eigen punten; andere reizen, begin- en eindpunt en routevoorkeuren staan alleen op het toestel |
| `place_photos` | id*, place_id*, user_id, storage_path* (`<user_id>/<uuid>.webp|jpg`), width/height (200–4.000), caption (≤ 140), credit (≤ 80), status* (`pending`, `approved`, `rejected`), reviewed_by, reviewed_at, created_at* | status `pending`; max. 20 per gebruiker per dag; vertrouwde gebruikers (`site_settings.trust`) worden automatisch goedgekeurd |
| `duplicate_dismissals` | a*, b* (a < b), dismissed_by, created_at* | alleen beheer |
| `shared_trips` | id*, owner_id*, name* (1–60), stops* (≤ 200; zelfde vorm als `user_trips.stops`, maar alleen notities met `shared: true`: de app stuurt privénotities nooit mee; een oude losse `note` geldt als gedeeld; geen migratie nodig, README 137), invite_code* (uniek, 18 hex), updated_by, updated_at*, created_at* | lezen en `stops`/`name` wijzigen alleen voor leden (`is_trip_member`); in de Realtime-publicatie; maken via `create_shared_trip`, meedoen via `join_shared_trip` (max. 6) |
| `shared_trip_members` | trip_id* + user_id* (pk), display_name, joined_at*, left_at | verlaten via `leave_shared_trip` (zet left_at) |
| `user_expenses` | user_id* (pk), entries* (jsonb-array ≤ 1.000: id, date, category, amountEur, liters?, placeSlug?, note?), updated_at* | alleen eigen rij; samenvoegen op id via `mergeExpenses` |
| `user_vehicles` | user_id* (pk), data* (jsonb, < 2 kB), updated_at* | alleen eigen rij; waarden gecontroleerd door `cleanVehicle` |
| Storage `vehicle-docs` | `<user_id>/<tijd>-<naam>` | niet openbaar; lezen, uploaden en weghalen alleen in je eigen map; openen via een ondertekende link van 60 seconden |
| `push_subscriptions` | id*, user_id*, endpoint* (uniek, https), p256dh*, auth*, created_at*, disabled_at | alleen via `push_subscribe`; uitgezet bij 404/410 van de pushdienst |
| `crowd_watches` | user_id* + place_id* (pk), created_at*, expires_at* (+24 uur), notified_at | via `watch_place` (max. 10 tegelijk); trigger op `crowd_reports` roept edge function `push` aan als de stand "rustig" wordt. VAPID-sleutels in `private.secrets` (alleen service_role) |
| `crowd_reports` | id*, place_id*, user_id*, level* (`rustig`, `druk`, `vol`), created_at* | melden via `report_crowd` (1 per persoon per plek per 30 min, max. 30 per dag); lezen via `crowd_status` (geaggregeerd, zonder persoonsgegevens); cron `crowd-retention` wist na 30 dagen |
| `reviews` | id*, place_id*, author_name*, author_email, rating* (1–10), score_location/quiet/facilities/value (1–10), title (≤120), body* (20–3.000), vehicle (`camper`, `buscamper`, `caravan`, `overig`), visited_month, status*, admin_note, user_id (→ `auth.users`, `ON DELETE SET NULL`), created_at* | status `pending`; index op place_id en op user_id. `author_email` komt uit het account van de schrijver (sinds migratie `20261022100000_reviews_met_account.sql`) |
| `submissions` | id*, kind* (`nieuw`, `correctie`, `eigenaar`), place_id, payload* (jsonb), contact_name, contact_email, status*, admin_note, user_id (→ `auth.users`, `ON DELETE SET NULL`; gezet door `submit_place` als je ingelogd bent), created_at* | status `nieuw`. Payload bij voorzieningen: `voorzieningen` = { kolom: { was, nieuw } } met kolommen power, water, dump_station, toilet, shower, wifi, dogs (`src/lib/facility-update.ts`); overnemen zet ook het merkteken van beheer (`admin_mark_beheer`) |
| `tickets` | id*, number* (uniek), access_token* (uniek, willekeurig), name* (2–80), email*, subject* (3–140), category*, status*, priority*, place_id, assignee, created_at*, updated_at* | category `vraag`, status `open`, priority `normaal` |
| `ticket_messages` | id*, ticket_id*, author* (`klant`, `support`), admin_id, body* (1–5.000), internal* | internal `false`; index op ticket_id |
| `faq` | id*, category*, question*, answer*, position*, published*, updated_at* | published `true` |
| `site_settings` | key*, value* (jsonb) | |
| `admins` | user_id* (→ auth.users), email*, role* (`admin`, `support`), created_at* | role `admin` |
| `admin_logs` | id*, ts*, kind* (`cron`, `api`, `scraper`, `sync`, `deploy`, `security`, `backup`; `backup` sinds migratie `20261208230000_statusbalk`, A2), source*, status* (`ok`, `failed`, `warn`, `pending`), message (≤ 1.000), http_status, duration_ms, request_id (pg_net), details* | Migratie `20261101130000_mission_control.sql` (live sinds 2 november 2026, README 107). Indexen: `ts`, (`kind`, `source`, `ts`), `request_id` bij `pending` en sinds `20261213120000` (backlog 97) `request_id` waar gevuld, voor de anti-join in `health()` die mislukte net-aanroepen telt. Gevuld door `private.ops_probe()` (cron `ops-probe`, elke 10 min: API-checks via pg_net op PDOK, OSRM, Overpass, OpenFreeMap, wsrv en de eigen site, plus mislukte cron-runs), trigger op `ingest_runs` en `log_dependency`. `ok` 30 dagen bewaard, de rest 180 dagen. Alleen `role = 'admin'` |
| `updates_queue` | id*, place_id* (→ places, `CASCADE`), field_changed*, old_value, new_value* (jsonb), source* (`doe-mee`, `plekpuls`, `beheer`, `pipeline`, `eigenaar`, `mail (onbevestigd)`, `ai-lezer`), quote (≤ 500), source_url (≤ 500), reading_id, owner_reply_id (→ owner_replies), submission_id (→ submissions), user_id, status* (`pending`, `approved`, `rejected`), ai_score (0–100), ai_advice (≤ 300), ai_model, ai_checked_at, decided_by, decided_at, created_at* | Zelfde migratie. Trigger `submissions_to_queue` splitst elke correctie (voorzieningen, `veld`/`voorstel`, vertrektijd) in rijen per veld; een vertrektijd wordt `departure` (regel) en `checkout_until` (tijd), alleen bij verschil (migratie `20261102140000_vertrektijd_wachtrij.sql`); ook een voorstel uit het bronnenonderzoek (`veld` = `vertrektijd`, tekst als "vast, uiterlijk 12:00"). Andere velden komen alleen in de wachtrij als ze in `private.queue_fields()` staan (migratie `20261102160000_vertrektijd_voorstel.sql`). Accepteren via `admin_apply_update(id)` (schrijft `places`, merkteken beheer, `audit_log`; alleen velden uit `private.queue_fields()`; lockt sinds `20261213160000` (backlog 91) eerst de plek en dan de voorstelrijen op `id`, zoals `apply_scrape`, zodat goedkeuren en lezen geen deadlock geven), afwijzen via `admin_reject_update(id, notitie)` (rij blijft, status `rejected`). Inzending gaat naar `verwerkt` of `afgewezen` als al haar velden beoordeeld zijn. Alleen `role = 'admin'`. Het advies per voorstel (backlog 68) komt uit `admin_triage_teksten()` (migratie `20261212100000_triage_teksten.sql`: `security definer`, `is_admin()`, geeft de bewaarde tekst uit `private.page_texts` van plekken met een wachtend voorstel, wijzigt niets, niet voor `anon`); de route `/api/admin/triage-advies` rekent het advies uit en stuurt de browser alleen advies, reden en een kort bewijs |
| `discovery_candidates` | id*, source* (`officielebekendmakingen`), external_id* (uniek per bron), title* (≤ 600), url* (https), authority, doc_type, street, postcode, town, published_on, lat/lng (binnen Nederland), nearest_place_id (→ places, `SET NULL`), nearest_m, status* (`nieuw`, `bekend`, `toegevoegd`, `geen_plek`), created_at*, decided_at | Migratie `20261120300000_ai_lezer_en_bekendmakingen.sql` (README 140). Gevuld door `store_discovery_candidates(items)` (alleen service_role) vanuit de pipeline (actie `bekendmakingen`, cron maandag 04:47); geen bekende plek binnen 300 m = `nieuw`. Lezen en status wijzigen alleen `role = 'admin'` |
| `private.page_texts` | place_id* (pk, → places, `CASCADE`), text* (≤ 12.000, ingekorte websitetekst met per pagina een kopregel `### <adres>`), hash* (SHA-256 van versie en tekst), source* (`scrape`, `stealth`), stored_at*, ai_hash, ai_model, ai_at (lease van een uur), ai_tries (hoogstens 3 per tekst; een 429 telt niet), ai_error (≤ 300), ai_result (antwoord en afgewezen feiten) | Zelfde migratie. Schrijven via `store_page_text`, lezen via `next_ai_batch`, resultaat via `apply_ai_reading` (alle drie alleen service_role). Geen toegang voor `anon` of `authenticated` |
| `owner_replies` | id*, email_id* (uniek, id van Resend), received_at*, from_email*, subject, place_id (→ places, `SET NULL`), matched_by (`id`, `email`), sender_matches*, intent* (`confirm`, `update`, `unsubscribe`, `unknown`), price_eur (0–500), departure_time (`HH:MM`), checkin_from (`HH:MM`), departure_rule (`vast`, `vrij`, `per24`), power, water, dump_station, open_all_year (boolean), season (≤ 60), summary (≤ 500), ai_model, outcome* (`queued`, `verified`, `logged`, `no_place`, `ambiguous`, `unsubscribed`), queued* | Migratie `20261102120000_eigenaar_inbox.sql` (README 94). Gevuld door `public.log_owner_reply(geheim, antwoord)` vanuit `/api/webhooks/inbound-email`; geheim in `internal_secrets.owner_inbox_key`. Plek via id in het onderwerp, anders e-mailadres (alleen bij precies één plek). `update` → rijen in `updates_queue` (bron `eigenaar`); `confirm` vanaf het bekende adres → `places.verified_at`. Bewaartermijn 12 maanden (cron `owner-replies-retention`). Alleen `role = 'admin'` |
| `dependency_updates` | id*, package_name*, version_from, version_to, update_type, ecosystem, category* (`kritiek`, `aanbevolen`, `uitstellen`), ai_advice (≤ 600), ai_model, status* (`auto-merged`, `pending_review`, `rejected`), pr_number, pr_url (alleen github.com), created_at*, updated_at*; uniek op (pr_number, package_name) | Zelfde migratie. Geschreven door `log_dependency(geheim, update)` (anon mag aanroepen; het geheim moet gelijk zijn aan `internal_secrets.dependency_log_key`), via `/api/admin/log-dependency`. Alleen `role = 'admin'` leest |
| `events` | id*, ts*, name* (page_view, search, place_view, outbound, route, save, review, ticket), path, props*, session_id | index op ts. `outbound` = doorklik naar website of telefoon (`props.soort` `website` of `telefoon`, `props.slug`); `route` = route geopend in een navigatie-app (`props.slug`, `props.app`). Oude events: `outbound` met soort `route` telt als route, `route` zonder `app` (rijtijd berekend) telt niet; `admin_stats` geeft `websites`, `phones`, `outbound` (samen) en `routes` (migratie `20261107120000_doorkliks_website_telefoon.sql`, review R45). `props.bron` en `props.campagne` bij een page_view als de bezoeker via een link met `?bron=` kwam (marketingdashboard, alleen met toestemming) |
| `seo_daily` | date*, query*, page* (pk samen), clicks*, impressions*, position | Migratie `20261102180000_marketing_dashboard.sql` (marketingdashboard, [plan](../marketing/plan.md)). Alle marketingtabellen: RLS, alleen `has_admin_role()`. Gevuld door de nachtelijke GitHub Action `marketing.yml` (Search Console) via `SUPABASE_DB_URL`. Samengevat door `marketing_seo_rows(dagen, 'query'/'page', limiet)` |
| `seo_totals` | date*, device* (`alle`, `mobile`, `desktop`, `tablet`), clicks*, impressions*, position | Totalen per dag; Search Console laat zeldzame zoekvragen weg uit `seo_daily` |
| `seo_pages` | url* (pk), indexed, verdict, coverage, last_crawl, checked_at* | URL Inspection, hoogstens 60 per nacht |
| `seo_status` | key* (pk: `sitemaps`, `pagespeed:<pad>`, `laatste-run`), value*, checked_at* | |
| `content_items` | id*, pillar* (`app`, `cijfers`, `hoe`, `regio`, `doe-mee`, `nieuw`), channel* (`instagram`, `tiktok`, `facebook`, `google-ads`), title*, body*, hashtags*, link, status* (`idee`, `in-de-maak`, `klaar`, `geplaatst`), planned_on, posted_url, posted_at, facts_snapshot, created_by, created_at*, updated_at* | Contentstudio en kalender |
| `marketing_jobs` | id*, kind* (`video`, `schermopnames`), template, format, props* (feiten van dat moment), status* (`wacht`, `bezig`, `klaar`, `fout`), error, created_by, created_at*, started_at, finished_at | Opgepakt door de Action met `private.marketing_claim_job()`, afgemeld met `private.marketing_finish_job(id, assets, fout)` |
| `marketing_assets` | id*, kind* (`video`, `afbeelding`, `schermopname`), template, format, title, storage_path* (bucket `marketing`), job_id, content_item_id, facts_snapshot, created_at* | Bestanden in de privé bucket `marketing` (100 MB, mp4/png/jpeg/webp): admin leest en verwijdert; anon mag alleen uploaden naar `jobs/<id>/` van een job die nu `bezig` is (`marketing_upload_allowed`) |
| `campaigns` | id*, name*, channel*, bron* en campagne* (a-z 0-9 -, uniek samen), budget_eur*, spent_eur*, starts_on, ends_on, notes, created_at* | Resultaat per campagne uit `events` via `marketing_traffic(dagen)` |
| `social_stats` | id*, platform* (`instagram`, `tiktok`, `facebook`), post_url*, content_item_id, measured_on*, views, reach, likes, comments, shares, saves, source* (`handmatig`, `api`); uniek op (post_url, measured_on) | Instagram via de Graph API in de nachtrun (optioneel), de rest handmatig |
| `consent_log` | id*, ts*, consent_id*, analytics*, marketing*, version* | |
| `audit_log` | id*, ts*, actor, actor_email, action*, entity*, entity_id, details* | Bewaartermijn 24 maanden (`private.apply_retention()`, migratie `20261210050000_bewaartermijnen_beheer`, taak 32) |
| `place_history` | id*, ts*, place_id* (→ places, `CASCADE`), field*, old_value (jsonb), new_value (jsonb), source* (`beheer`, `osm`, `website`, `pdok`, `ontdekken`, `samenvoegen`, `eigenaar`, `doe-mee`, `pipeline`, `systeem`), actor, actor_email (alleen bij beheer), revert_of (→ place_history) | Migratie `20261118400000_plekgeschiedenis.sql` (nog niet live). Trigger `place_history` op `places` (na elke update, elke schrijver) legt per gewijzigd veld uit `private.place_history_fields()` een rij vast: naam, soort, status, adres en coördinaten (verschil kleiner dan ±1 m telt niet), beschrijving, prijs en toeslagen, voorzieningen, tijden, contact. Niet: tijdstempels, `completeness`, `sources`, foto's, beoordelingen. Bron: `vrijstaan.bron` (als een functie die zet) > ingelogde beheerder > het deel van `sources` dat in dezelfde update veranderde (`website`/`stealth` → website, `pdok`, `osm`, `discovery` → ontdekken, `merged` → samenvoegen) > `service_role` → pipeline > systeem. Van een bezoeker wordt geen id bewaard. Terugzetten via `admin_revert_place_change(id)`: alleen als het veld sindsdien niet veranderde; zet het merkteken van beheer (bij status: `status_locked`). Index op (place_id, ts) en ts |
| `app_logs` | id*, ts*, level* (debug, info, warn, error), source*, message*, context* | index op ts. Serverfouten (`[server]`) alleen vanaf Vercel, met `context.omgeving` (`production` of `preview`) sinds 10 december 2026 (T3); browserfouten niet vanaf localhost |
| `ingest_runs` | id*, kind*, started_at*, finished_at, status* (running, ok, error), stats* | |
| `nl_towns` | id*, name*, province*, lat*, lng* | |
| `route_cache` | key*, distance_m*, duration_s*, geometry, provider*, created_at* | |
| `osm_regions` | code*, name*, last_run_at, places_req, points_req, places_done_at, attempt* | attempt `0`; plekken en servicepunten na elkaar, hooguit één verzoek tegelijk; `places_done_at` bewaart een gelukt plekkendeel (`20261118120000`); elke mislukte poging wisselt tussen overpass-api.de en maps.mail.ru (`20261203300000`, README 160) |
| `osm_staging` | id*, kind* (`place`, `point`), row*, created_at*, processed_at | index op onverwerkte rijen |
| `service_points` | id*, osm_type*, osm_id*, type* (`dump`, `water`), water, name, fee, opening_hours, lat*, lng*, updated_at* | Los- en waterpunten uit OSM, ook als ze niet bij een plek liggen; iedereen mag lezen (open data). Migratie `20261120100000` |
| `private.osm_tags` | osm_type*, osm_id*, tags*, check_date, updated_at* | Ruwe OSM-tags per object, zodat een nieuw veld geen nieuwe ophaalronde nodig heeft; alleen de keten. Migratie `20261120100000` |
| `geo_master` | master_id* (pk, bron_id van het anker), geohash* (9 tekens), naam, namen*, lat*, lon*, bron_ids* (≥ 1), faciliteiten* (jsonb-object), conflicten* (jsonb-object), match_score* (0–1), aangemaakt_op*, bijgewerkt_op* | Migratie `20261030120000_geo_master.sql`. Alleen `service_role` (RLS aan, geen policies). GIN-index op bron_ids, index op geohash. Gevuld door pipeline-actie `merge_master` (`merge_master.ts`, [tools/data-collectors](../../tools/data-collectors/README.md)): binnen 100 m (haversine) en score ≥ 0,75 (0,8 × naam via Levenshtein + 0,2 × nabijheid) samen; faciliteit alleen als alle bronnen het eens zijn, anders in conflicten. Schrijft niet in `places`. Promotie (migratie `20261031090000_promote_geo_master.sql`): place_id (→ places, `SET NULL`), promotie (`nieuw`, `gekoppeld`, `geweigerd`), promotie_reden (bij `gekoppeld` gevuld = alleen gekoppeld, niet door de bronregels), gepromoveerd_op |
| `geo_bronnen` | bron* (pk, a-z 0-9 _, gelijk aan het voorvoegsel van bron_id), naam*, tier* (1–5), status* (`toegestaan`, `te_beoordelen`, `geblokkeerd`; standaard te beoordelen), soort (soort plek voor de hele bron), notitie, beoordeeld_op, aangemaakt_op* | Alleen `service_role`. Alleen een mens zet een bron op toegestaan (HANDLEIDING, Dataketen). Tier 1–2 is genoeg voor promotie, tier 3–5 vraagt twee toegestane bronnen; geblokkeerd telt nooit. `pdok` en `gemeenten_nl`: tier 2, toegestaan (migraties `20261031220000_geo_bronnen_pdok.sql` en `20261031230000_pdok_toegestaan.sql`) |
| `private.scrape_queue` | place_id*, attempts*, last_error, next_attempt_at*, done_at | |
| `private.stealth_queue` | place_id*, reason* (`onleesbaar`, `weinig`, `kernfeit`, `herlezen`), attempts*, next_attempt_at*, done_at, last_error, created_at* | Lease van een uur (`next_stealth_batch`); wegschrijven via `apply_stealth` → `apply_scrape` |
| `private.outreach_config` | id* (altijd true), enabled* (standaard **false**), per_day_start* (25), per_day_max* (200), ramp_days* (3), window_start* (8), window_end* (17), weekdays_only* (true), paused_reason, updated_at* | Migratie `20261119200000_outreach.sql`. Eén rij. Aan- en uitzetten via `admin_outreach_set(bool)` (alleen `role = 'admin'`); een klacht of te veel bounces zet hem zelf uit met een reden |
| `private.outreach_log` | place_id* (pk, → places, `CASCADE`), email_hash* (SHA-256 van het adres, uniek), token* (uniek, uuid, staat in de afmeldlink), status* (`claimed`, `sent`, `delivered`, `bounced`, `complained`, `replied`, `unsubscribed`, `failed`), resend_id, error, claimed_at*, offered_at*, sent_at, updated_at* | Eén mail per plek en per adres, ooit. Geen e-mailadres in het logboek. Bewaartermijn 24 maanden (cron `outreach-retention`) |
| `private.outreach_suppressions` | email_hash* (pk), reason* (`afgemeld`, `bounce`, `klacht`, `geweigerd`), created_at* | Nooit meer mailen; blijft bewaard (ook na het verwijderen van de plek) |
| `private.verwijderde_plekken` | id*, osm_type, osm_id (uniek met osm_type), slug, name, website, reden*, gegevens* (hele rij), removed_at* | Gevuld door `private.verwijder_onbereikbare_plekken()` (cron `onbereikbaar-opruimen`, 06:13): niet gepubliceerd, niet vastgezet, geen prijs of vertrektijd, geen Beheer-velden, en geen website of een website die ook de stealth-lezer niet kon lezen. Trigger `weiger_verwijderde_plek` slaat een nieuwe rij met hetzelfde OSM-nummer over. Terugzetten: rij hier weghalen en de plek uit `gegevens` opnieuw invoegen. Bewaartermijn (migratie `20261210050000_bewaartermijnen_beheer`, taak 32): na 6 maanden, als de blokkade vervalt, houdt `gegevens` alleen `kind`, `lat`, `lng`, `town`, `province`, `status` en `created_at` (geen e-mail, telefoon, adres, beheerder, foto's of bronnen meer; terugzetten uit `gegevens` kan dan niet meer volledig); na 24 maanden is de rij weg |
| `manual_review` | place_id* (pk, → places, cascade), requires_manual_review* (standaard true), reden*, sinds* | Migratie `20261031180000_kernfeit_booster.sql` (B3). Alleen `service_role`; beheer leest via `admin_manual_review()`. Gevuld door `private.markeer_handmatig()` (cron `handmatig-markeren`, 06:23): website ook met de stealth-lezer onleesbaar en nog geen Beheer-velden. Eigen tabel, want een update van `places` zet `updated_at` en de status |

### Bronnenlaag (schema `bron`, dataplan Fase 0)

Migratie `20261108100000_bronnen_en_claims.sql` (eerder `20261018233000`, nog niet live). Het schema staat niet open via de API: geen enkele rol behalve
`service_role` mag erin, en alles loopt via de functies hieronder. Niets in deze laag schrijft in `places`;
overnemen is taak W4.1 van het dataplan.

| Tabel | Velden (verplicht met *) | Regels |
|---|---|---|
| `bron.sources` | id* (slug), name*, domain (uniek), kind* (`open_data`, `overheid`, `eigen_site`, `eigenaar`, `directory`, `forum`, `reviews`, `api`), tier* (1–5), status* (`toegestaan`, `alleen_aanwijzing`, `te_beoordelen`, `geblokkeerd`), robots_ok, robots_checked_at, min_delay_s* (1–3600), terms_note, auto_registered*, reviewed_at | Onbekende domeinen worden bij het eerste gebruik geregistreerd met tier 3–5; tier 1 zet alleen een mens; tier 2 alleen voor het domein (bij gedeelde hosts het pad) uit `places.website` van de opgegeven plek; geblokkeerd gaat altijd voor |
| `bron.host_throttle` | host* (pk), last_fetch_at* | Wachttijd per host |
| `bron.documents` | id*, source_id*, url*, place_id, fetched_at*, fetched_by* (`server`, `agent`), http_status, content_hash*, published_on, extract* (1–60.000), submitted_by* | Uniek op (url, content_hash); na 30 dagen alleen de citaten (`bron.prune`) |
| `bron.candidates` | id*, source_id*, document_id, external_ref, name*, lat/lng (binnen Nederland, samen of geen van beide), town, province, website, phone, kind_hint, matched_place_id, match_score, match_reason, status* (`nieuw`, `gekoppeld`, `nieuwe_plek`, `afgewezen`, `dubbel`), submitted_by* | Uniek op (source_id, external_ref); gekoppeld bij dezelfde website, ≤ 60 m, ≤ 150 m met naam ≥ 30% gelijk, of naam ≥ 60% gelijk binnen 400 m |
| `bron.claims` | id*, place_id of candidate_id* (één van beide), field*, value* (jsonb, gecontroleerd door `bron.check_value`), document_id*, evidence* (≥ 15 genormaliseerde tekens, letterlijk in het document, met het getal of de tijd van de waarde; bij een eigen-site-document alleen voor die plek; bij tier 4–5 een datum verplicht), mention_ref, observed_on, method* (`regel`, `agent`, `mens`), status* (`open`, `afgewezen`, `ingehaald`), submitted_by* | Uniek op (plek, kandidaat, veld, document, vermelding, waarde) |
| `bron.work_items` | id*, kind*, scope* (jsonb), instructions, priority*, status* (`open`, `bezig`, `klaar`, `mislukt`, `geblokkeerd`), leased_by, lease_until, attempts*, result, note | Uniek op (kind, scope); lease van een uur, vrij na een dag |

**Beslisregel** (`bron.decisions`, per plek en veld, alleen vermeldingen van de laatste 24 maanden en bronnen die
niet geblokkeerd zijn): tier 1 of 2 is genoeg; tier 3 tot 5 vraagt twee losse vermeldingen met dezelfde waarde
(besluit 18 oktober 2026); los betekent een ander document of vermeldingsnummer én een ander citaat. Een nieuwere vermelding met een andere waarde maakt er een `conflict` van. Steunt het
besluit alleen op tekst die een sessie zelf instuurde, dan wordt het `controle`. Eén vermelding uit tier 3–5 is
`onvoldoende`. `bron.preview_changes` zet het besluit naast de huidige waarde in `places`.

**Functies (alleen `service_role`, voor de MCP-server `bronnen-mcp` en sessies):** `bron_resolve_source`,
`bron_fetch_slot`, `bron_set_robots`, `bron_store_document`, `bron_submit_claims`, `bron_submit_candidates`,
`bron_lease_work`, `bron_finish_work`, `bron_block_source`, `bron_decisions`. `bron_overview` mag ook beheer.

## Relaties

- `places` 1 → n `reviews` (`ON DELETE CASCADE`)
- `places` 1 → n `submissions`, `tickets` (`ON DELETE SET NULL`)
- `tickets` 1 → n `ticket_messages` (`CASCADE`)
- `admins` 1 → n `tickets.assignee`, `ticket_messages.admin_id` (`SET NULL`)
- `auth.users` 1 → 1 `admins` (`CASCADE`)
- `places` 1 → 1 `private.scrape_queue` (`CASCADE`)
- `places` 1 → 1 `private.stealth_queue` (`CASCADE`)

## Eigendom van records

- Bezoekers hebben geen account en bezitten geen records in de database. Bewaarde plekken, reis, cookiekeuze en een eigen
  themakeuze (`vrijstaan:thema`) staan alleen op het apparaat (`localStorage`).
- Een ticket is van wie het `access_token` heeft (de persoonlijke link).
- Reviews en inzendingen zijn na indienen van VrijStaan (licentie via de voorwaarden); de indiener kan verwijdering
  vragen via contact.
- Alle beheerdata is van de beheerders samen; er is geen scheiding per team.

## Authenticatie

1. **Aanmelden:** `/admin` → "Nog geen account? Aanmaken" met een e-mailadres uit `private.admin_invites`.
2. Supabase stuurt een bevestigingsmail; na bevestigen maakt een trigger de rij in `admins` (rol uit de uitnodiging).
3. **Inloggen:** e-mail en wachtwoord (minstens 10 tekens). Sessie via Supabase Auth in de browser.
4. **Wachtwoord vergeten:** Supabase-resetmail (eigen SMTP aanbevolen, de ingebouwde mail is beperkt).
5. **Uitloggen:** knop in beheer; de sessie verloopt volgens de Supabase-instellingen.

## Autorisatie (Row Level Security)

| Tabel | Lezen | Aanmaken | Wijzigen | Verwijderen |
|---|---|---|---|---|
| `places` | iedereen: alleen `published`; beheer: alles | beheer | beheer | beheer |
| `reviews` | iedereen: alleen `approved`; beheer: alles | via `submit_review` (alleen ingelogd, bevestigd e-mailadres) | beheer | beheer |
| `faq` | iedereen: alleen `published`; beheer: alles | beheer | beheer | beheer |
| `site_settings`, `nl_towns`, `route_cache` | iedereen | beheer (instellingen), `cache_route` | beheer | — |
| `submissions` | beheer | via `submit_place` | beheer | beheer |
| `tickets`, `ticket_messages` | beheer; klant via `get_ticket(token)` | via `create_ticket`, `reply_ticket` | beheer | beheer |
| `events`, `consent_log` | beheer | via `track`, `log_consent` | — | — |
| `admins`, `audit_log`, `app_logs`, `ingest_runs` | beheer | systeem | — | — |
| `place_history` | beheer (`is_admin()`) | trigger op `places` | — | bewaartermijn |
| `admin_logs`, `updates_queue`, `dependency_updates`, `owner_replies` | `role = 'admin'` (`has_admin_role()`) | `role = 'admin'`, triggers en definer-functies | `role = 'admin'` | `role = 'admin'` |
| `profiles.role` | eigen rij | trigger vanuit `admins` | nooit door de gebruiker (kolomrechten: alleen `display_name`, `avatar_url`) | — |
| `internal_secrets`, `private.*` | niemand via de API | systeem | systeem | systeem |

"Beheer" = `public.is_admin()`: elke gebruiker in `admins`, ongeacht rol. Met migratie `20261124100000_beheer_alleen_met_tweestap` (audit H2, nog niet live) geven `is_admin()` en `has_admin_role()` alleen true bij een sessie op niveau aal2 (`aal` in `request.jwt.claims`): wachtwoord plus TOTP-code.

**Functies (RPC):**

| Functie | Wie | Wat |
|---|---|---|
| `submit_place`, `create_ticket`, `reply_ticket`, `get_ticket` | iedereen | Invoer met validatie |
| `departure_visitors(p_place_id)` | iedereen | Aantal accounts dat de huidige vertrekregel van een gepubliceerde plek doorgaf (onderwerp `vertrektijd`, alleen verwerkt (R77, 7 dec 2026), laatste 2 jaar); alleen een getal, geen namen |
| `submit_review` | ingelogd (`authenticated`) met `email_confirmed_at`; anon heeft geen `EXECUTE` | Review indienen; `user_id` = `auth.uid()`, e-mailadres uit `auth.users`. Inloggen met de code per mail (`verifyOtp`) bevestigt het adres. Moderatie blijft: status `pending` |
| `track`, `log_consent`, `report_client_error` | iedereen | Statistieken (na toestemming), cookiekeuze, clientfouten |
| `cache_route` | server | Routecache vullen |
| `admin_revert_place_change(p_id)` | beheer | Eén wijziging uit `place_history` terugzetten (weigert als het veld sindsdien veranderde) |
| `admin_overview`, `admin_stats(p_days)`, `admin_pipeline(p_action)` | beheer | Dashboard, statistieken, pipeline-knoppen (`scrape-missing`, `scrape-all`, `osm-refresh`, `apply-threshold`) |
| `admin_github_stand()` | beheer | De nieuwste momentopname uit `private.github_stand` met `opgehaald_at` en `generated_at`, of `stand: null` als er nog geen is. Migratie `20261211140000` (A5). Alleen lezen |
| `admin_autopilot()` | beheer | Runs van de autopilot van de laatste 7 dagen (hoogstens 40, nieuwste eerst) uit `private.autopilot_log`: rol, laatst bekende taak, branch en PR, start, laatste stap en bericht, uitkomst en de laatste 12 stappen. Migratie `20261208200000` (A10). Alleen lezen |
| `admin_dashboard()` | beheer | Beheerdashboard (migratie `20261126100000`): werkvoorraad per wachtrij met de oudste, binnenkomende items, kernbelofte, laatste API-meting van `ops_probe` per bron, geplande taken uit `cron.job` en `cron.job_run_details`, fouten van 24 uur, besluiten uit `audit_log` (zonder de automatische update-regels) en open `dependency_updates`. Sinds `20261208230000_statusbalk` (A2) ook `status`: laatste geslaagde lezing per kanaal (`scrape_queue`, `stealth_queue`; sinds `20261210040000_leeskanalen` ook het klaarstaande werk per kanaal, zie onder), `scrape_paused`, `rem_paused_at` (herlees-rem in `app_logs`) en de laatste afgeronde `admin_logs`-melding van kind `backup` en `deploy` (anders null). Alleen lezen Sinds backlog 72 (migratie `20261212120000`) staat onder `status.alarm` of er een alarmadres is (ja of nee, nooit het adres), de laatste run van de bewaking en de laatste verstuurde mail (`private.alarm_status()`) |
| `admin_plekken_zone()` | beheer | Plekken-zone van de beheer-startpagina (A3, migratie `20261209040000`): `nu` uit `private.plekken_tellen()` (gepubliceerd, concept, met vertrekregel en zonder prijs van de gepubliceerde, verdachte prijzen volgens `price-check.ts` op niet-verborgen plekken behalve een prijs met slot in `sources.beheer` (migratie `20261209080000`), dubbelparen binnen 150 m zoals `/admin/dubbelen`), `nieuw_vandaag`, `nieuw_week` en `nieuw_per_dag` (14 dagen, uit `created_at` van plekken die nog bestaan, Nederlandse datum), `dagstand` (14 dagen) en `eerste_meting`. Alleen lezen |
| `admin_groei(p_days)` | beheer | Groei-zone van de beheer-startpagina (A7, migratie `20261210030000`): over de laatste `p_days` dagen (1 tot 180, standaard 7) en de `p_days` dagen daarvoor (`nu` en `vorige`) bezoeken (verschillende `session_id`), paginaweergaven, zoekopdrachten, doorkliks naar website en telefoon (`private.is_contact_click`) en geopende routes (`private.is_route_open`), dezelfde regels als `admin_stats`; plus `eerste_meting` (oudste event) en `toestemming` (laatste keuze per bezoeker in `consent_log` in deze periode). Alleen `events` en `consent_log`, geen nieuwe tracking. Alleen lezen |
| `apply_scrape`, `next_scrape_batch`, `enqueue_scrape`, `ingest_osm`, `ingest_osm_points`, `process_osm_staging`, `osm_response`, `export_snapshot` | pipeline/systeem | Data-import |
| `place_completeness(p)`, `place_meets_must_haves(p)` | trigger | Score en harde eisen voor publicatie |
| `promote_geo_master(p_dry_run, p_limit)` | `service_role` (pipeline-actie `promote`) | `geo_master` → `places`: alleen bij een toegestane bron (tier 1–2, of twee uit 3–5), binnen Nederland (rechthoek en ≤ 16 km van `nl_towns`), een echte naam en geen wild- of paalkamperen. Bestaande plek (≤ 60 m, of ≤ 150 m met lijkende naam) → alleen koppelen, ook als de master niet door de bronregels komt (migratie `20261031170000_koppelen_zonder_promotie.sql`, besluit 31 okt: dan `gekoppeld` met het bezwaar als reden, `places` blijft gelijk); niets nieuws op een plek uit `private.verwijderde_plekken`; anders een nieuwe plek met alleen de waarden die de bron noemt (status via de trigger, meestal concept). Standaard een proef |
| `outreach_next`, `outreach_sent`, `outreach_failed`, `outreach_event` | route met `OUTREACH_KEY` (anon + geheim, `internal_secrets.outreach_key`) | Uitgaande mail naar eigenaren (README 135): volgende plekken claimen (met dagquotum, verzendvenster en noodrem), uitkomst melden, bounce/klacht/bezorgd van Resend verwerken |
| `outreach_unsubscribe(token)` | iedereen | Afmelden met het token uit de mail; antwoordt altijd hetzelfde |
| `admin_outreach_overview()`, `admin_outreach_set(bool)` | `role = 'admin'` | Aantallen per status, afmeldlijst, wachtenden; campagne aan- of uitzetten |
| `place_contact(slug)` | iedereen | Telefoon en e-mail van één gepubliceerde plek (R75, migratie `20261208170000`); geen lijst. Concepten geven niets terug |
| `places_beheer` (view) | beheerder, `service_role` | Alle plekkolommen, ook concepten en contactvelden; leeg voor wie geen beheerder is. Bewust een view met eigenaarsrechten (`is_admin()` zit in de view). Nieuwe kolommen op `places` komen niet vanzelf mee |
| `places_in_bbox(…)` | iedereen | Sinds R75 met eigenaarsrechten en zonder `email`, `phone` en `sources` in het antwoord; sinds `20261213090000` een lus in plpgsql die elke rij één keer leest, want de rij per kolom opbouwen liep hij als anon tegen de time-out van 3 s aan |
| `admin_manual_review()` | beheerder | Plekken voor handmatig nakijken (B3), bovenaan in Beheer, Plekken |
| `admin_concept_redenen()` | beheerder, `service_role` | Concepten per hoofdreden (C1): geen contact, te weinig kernfeiten (met of zonder vertrekregel), onder de drempel, vastgezet. Regel in `private.concept_reden(p)`, gelijk aan `places_before_write` |
| `next_scrape_batch(n)`, `next_stealth_batch(…)` | `service_role` | Geven sinds 31 okt ook `focus` (= geen vertrekregel): de scraper leest dan eerst huisregels, FAQ, reglement, praktisch en voorwaarden, en tot 4 PDF's (B1, B2). `enqueue_stale_scrape` en `enqueue_stealth` lezen plekken zonder vertrekregel na 14 in plaats van 30 dagen, en eerst. `private.forceer_kernfeit_scrape()` zet concepten met website en zonder regel eenmalig in de wachtrij (C2). `ingest_osm_points` koppelt een servicepunt alleen aan de dichtstbijzijnde plek binnen 150 m (D3) |
| `private.gouden_tekst(h)`, `private.gouden_kaal(h)`, `private.gouden_venster(t)` | `postgres`, `service_role` (handmatig onderzoek met `web/scripts/sql.sh`) | Hulpfuncties voor de gouden set: HTML naar leesbare tekst, naar kale opmaak, en alleen de regels rond vertrektijden en prijzen. Niets in de site, pipeline of cron roept ze aan. Vaste lege `search_path` en geen uitvoerrecht voor `PUBLIC`, `anon` en `authenticated` (migratie `20261208210000_gouden_vast_zoekpad`, herbouwtest `10_gouden_vast_zoekpad`). Let op: `\b` is in Postgres-regex een backspace, geen woordgrens; de tagpatronen met `\b` vangen daardoor niets (bewust ongewijzigd gelaten, gebruik `\y` bij een herziening) |

## Datavalidatie en bedrijfsregels

Constraints op `places` sinds migratie `20261120100000` (R79, dataplan november 2026): tijden als `HH:MM` binnen de dag (`places_tijden_geldig`), coördinaten binnen Nederland (`places_in_nederland`), bereiken voor nachten, lengte, hoogte, gewicht en betaalwijze (`places_bereik`), en `price_extras` als lijst en `sources` als object (`places_json_vorm`). Een vaste regel zonder tijd (of andersom) is bewust geen constraint: Beheer en de inbox schrijven regel en tijd in twee stappen. `health()` telt zulke plekken (`vast_zonder_tijd`). `ingest_osm` maakt ongeldige OSM-waarden eerst schoon en slaat een rij die toch faalt over (logregel in `app_logs`), zodat één tag geen hele ronde stopt.

- CHECK-constraints zoals in de tabellen hierboven (kind, surface, departure, status, scores, lengtes, e-mailformaat).
- `checkout_until`, `checkin_from` en `checkin_until` in `uu:mm`; `reservation_rule` alleen `verplicht`, `mogelijk` of `niet_nodig`.
- **Publicatie** (trigger `places_before_write`): een plek wordt `published` als
  1. er een website, telefoonnummer, e-mailadres of beheerder (OSM `operator`) is (besluit eigenaar 19 oktober 2026), én
  2. minstens 2 van 4 beslisfeiten bekend zijn: vertrekregel, openingsperiode, stroom, prijs; de vertrekregel telt
     dubbel, dus contact plus een vertrekregel is genoeg (besluit eigenaar 29 oktober 2026), én
  3. ~~`completeness` ≥ `site_settings.publish_threshold` (0,45)~~ vervalt met migratie `20261120200000_publicatie_op_regels` (besluit 20 november 2026, README 139): de score bepaalt alleen nog de volgorde.
  Gewichten (20 punten): vertrekregel 4, seizoen 3, prijs 2, stroom 2, contact 2, foto 1,5, water 1, lozen 1, toilet 1,
  honden 1, beschrijving 0,5, echte naam 0,5, douche 0,25, aantal plekken 0,25. `status_locked` slaat dit over.
  Een plek waar een camper geen nacht kan staan (alleen huurverblijven, groepen of jaarplaatsen) of die het hele jaar
  dicht is, zet beheer op `draft` met `status_locked`, ook als ze de regels haalt (backlog 67e, 13 december 2026; nog
  geen automatische regel, controle met `web/scripts/alleen-huur.mjs`).
- **Gezag:** velden in `sources.beheer` worden nooit door de pipeline overschreven; websitewaarden gaan voor OSM bij
  prijs, seizoen en tijden; een websitewaarde die verdwijnt wordt gewist.
- **Niets verzinnen:** een veld zonder letterlijke bron blijft `null`.

## Bewaren en verwijderen

| Data | Termijn | Geautomatiseerd? |
|---|---|---|
| `events` | 13 maanden | Ja: `private.apply_retention()`, cron `retention` (03:17), live (gecontroleerd 8 november 2026) |
| `consent_log` | 24 maanden | Idem |
| `app_logs` | 90 dagen; level `error` 12 maanden | Idem |
| Afgewezen `reviews` | 3 maanden | Idem |
| `tickets` (met berichten) | 12 maanden na `opgelost` of `gesloten` | Idem |
| Naam en e-mail bij inzendingen | 12 maanden na verwerking, daarna leeggemaakt | Idem |
| `private.rate_counter` | 2 dagen | Idem; bevat per afzender alleen een dagelijks wisselende hash (R76), nooit een adres |
| `cron.job_run_details` | 7 dagen | Idem |
| `audit_log` | 24 maanden | Ja: `private.apply_retention()`, cron `retention`, na migratie `20261210050000_bewaartermijnen_beheer` (taak 32, R75 deel d) |
| `private.verwijderde_plekken` | 6 maanden volledig (zolang de blokkade loopt), daarna `gegevens` alleen met soort, ligging, plaats, provincie, status en datum (geen telefoon, e-mail, adres, beheerder of bronnen); de kolommen naam, slug, website en reden blijven als spoor; na 24 maanden weg | Idem |
| `admin_logs` | `ok` 30 dagen, de rest 180 dagen | Ja: `public.ops_probe()` (cron `ops-probe`, elke 10 minuten), sinds migratie `20261101130000_mission_control` (op 10 december gecontroleerd: oudste `ok`-regel 30 dagen oud) |
| `private.github_stand` | 7 dagen | Ja: elke nieuwe momentopname (`private.github_stand_schrijf`) ruimt de oude op (migratie `20261211140000`); stopt de bewaker, dan blijven de laatste rijen staan (geen persoonsgegevens) |
| `private.alarm_run` | 30 dagen | Ja: elke nieuwe run (`private.alarm_schrijf`) ruimt de oude op (migratie `20261212040000`). `private.alarm_instelling` houdt één adres zolang de beheerder het nodig heeft; leegmaken met `update private.alarm_instelling set adres = null` |
| `private.autopilot_log` | 90 dagen | Ja: elke nieuwe melding (`private.autopilot_meld`) ruimt de oude op, geen eigen cron (migratie `20261208200000`) |
| `private.plekken_dagstand` | Onbeperkt (één rij per dag, geen persoonsgegevens) | n.v.t. (migratie `20261209040000`) |
| `osm_staging` (verwerkt) | 14 dagen | Ja, na migratie `20261106200100` (live na samenvoegen PR #143, review R7) |
| `places` | Zolang relevant; verwijderen op verzoek van de eigenaar | Handmatig |
| `place_history` | 24 maanden; weg met de plek | Ja: `private.place_history_prune()`, cron `plekgeschiedenis-opschonen` (03:29), na migratie `20261118100000` |
| `bron.documents` (tekst) | 30 dagen volledig, daarna alleen de citaten; zonder claims of kandidaten weg | Ja: `bron.prune()`, cron `bron-opschonen` (04:43) |
| `bron.host_throttle` | 7 dagen | Idem |
| `marketing_jobs` (afgerond) | 30 dagen | Ja: `private.marketing_cleanup()`, cron `marketing-opruimen` (03:41) |
| `seo_daily` | 3 jaar | Idem |
| `marketing_assets` en bestanden in bucket `marketing` | Tot beheer ze verwijdert (Bibliotheek) | Handmatig |

Het deel "Bewaartermijnen" van `web/supabase/migrations/20261015090000_misbruik_en_bewaartermijnen.sql` staat live;
de cron `retention` slaagde op 8 november 2026 (README 103).

## Misbruik beperken

Publieke functies tellen per tijdvak in `private.rate_counter` via `private.rate_take(emmer, limiet, tijdvak)` (globaal,
voor de hele site) en, sinds migratie `20261208150000_limieten_per_afzender` (R76), eerst per afzender via
`private.rate_take_client(emmer, limiet, tijdvak)`. De afzender is het adres uit de header `cf-connecting-ip`
(Cloudflare overschrijft die; `x-forwarded-for` en `x-real-ip` tellen niet, die zijn te vervalsen), IPv6 per /56.
Opgeslagen wordt nooit het adres: alleen de eerste 24 tekens van een sha256 over een zout van de dag
(`private.rate_salt`, één rij per dag; het zout van gisteren wordt bij de eerste hash van de dag gewist) en het adres, in
de emmernaam (`submit:uur:ip:<hash>`). Een hash van een eerdere dag is daarmee niet meer terug te rekenen of aan een
andere dag te koppelen; de teller verdwijnt na 2 dagen met de rest van `rate_counter`. Ontbreekt de header, dan geldt
alleen de globale grens. Live gecontroleerd op 11 december 2026 (backlog 2, `web/scripts/afzender-proef.mjs`): een
vervalste `x-forwarded-for`, `x-real-ip`, `true-client-ip` of `forwarded` verandert de emmer niet, een vervalste
`cf-connecting-ip` weigert Cloudflare met 403, en de emmer is de hash van het adres dat Cloudflare ziet
([verslag](../beveiliging/afzenderlimiet-2026-12-11.md)). Een afzender die over zijn eigen grens is, verbruikt niets van de globale ruimte, en bij `track`
maakt een aanroep geen rij per afzender aan als de globale emmer al vol is (`private.rate_full`). Een waarschuwing in
`app_logs` (bron `limiet`, zonder hash) komt alleen bij `track`: bij `submit_place` en `create_ticket` draait de
fout de schrijfactie terug.

| Functie | Limiet | Bij overschrijding |
|---|---|---|
| `track` | Per afzender 120 per minuut en 5.000 per dag; globaal 300 per minuut, 20.000 per dag; `p_props` maximaal 600 bytes | Stil overslaan |
| `log_consent` | 60 per minuut, 3.000 per dag | Stil overslaan |
| `report_client_error` | 30 per minuut, 1.000 per dag | Stil overslaan |
| `submit_place` | Per afzender 10 per uur en 30 per dag (vertrektijden 30 en 100); globaal 60 per uur, 300 per dag (vertrektijden 200 en 1.000); plus 10 per uur per e-mailadres | Eigen grens: "Je hebt veel ingestuurd"; globaal: "even erg druk" |
| `create_ticket` | Per afzender 5 per uur en 15 per dag; globaal 30 per uur, 150 per dag; plus 5 per uur per e-mailadres; bericht maximaal 5.000 tekens | Idem |
| `submit_review` | 5 per uur per plek, 400 per dag (plus 5 per uur per account) | Idem |

Paden onder `/support/` gaan via `private.safe_path()` als `/support/[token]` de database in, in `track` en
`report_client_error`. De API-routes `/api/route` en `/api/distances` hebben een limiet van 30 per minuut per
bezoeker, in het werkgeheugen van de server.

Beheer markeert handmatig gewijzigde velden met `admin_mark_beheer(plek, velden[])`, dat ze server-side toevoegt aan
`sources.beheer` zonder de rest van `sources` te overschrijven. Sinds migratie `20261118100000_beheerslot` (review 16 november 2026, R61) zetten
ook `check_departure` (bevestigd of voorwaardelijk, niet bij afwijzen) en `mark_departure_checked` (vertrektijd uit de
inbox) een slot op `departure`, `checkout_until` en `times_note`, en hebben de 40 prijzen uit de nacontrole van 8 november
een slot op `price_eur`. Zegt een nieuwe lezing iets anders bij een vastgezet kernfeit (prijs, vertrekregel, tijd,
seizoen, jaarrond, bronzin), dan zet `apply_scrape` dat als voorstel met bron `pipeline` in `updates_queue` (één open
voorstel per plek, veld en waarde). Het slot zelf zetten gebeurt via `private.lock_fields` (alleen voor functies).
Een kernfeit verdwijnt nooit stil: vindt een nieuwe lezing geen vertrekregel (migratie `20261120500000`) of geen prijs,
seizoen of open hele jaar (migratie `20261203100000`, README 151) terwijl de vorige lezing die wel vond, dan blijft de
waarde staan en zet `apply_scrape` het wissen als voorstel (bron `pipeline`, nieuw = leeg) in `updates_queue`.
Ook toeslagen verdwijnen niet stil bij een blijvende prijs: noemt een nieuwe lezing nog een prijs (of blijft de prijs
staan) maar geen enkele toeslag meer, dan blijft `price_extras` staan met een voorstel om te wissen (migratie
`20261209110000`, backlog 35). `private.apply_queue_row` accepteert `price_extras` alleen voor dat voorstel; het staat
bewust niet in `private.queue_fields()`. Goedkeuren zet een slot op `price_extras` (latere toeslagen van de site worden
genegeerd); na afwijzen komt het voorstel bij een nieuwe parserversie terug, net als bij prijs, seizoen en vertrekregel.
Sinds migratie `20261211060000` (backlog 56) geldt dat ook voor toeslagen zonder nachtprijs (alleen een lezing die de
prijs zelf wist, neemt de toeslagen mee) en voor de tijdnotitie `times_note` (behalve als de lezing een bestaande
vertrekregel verandert: dan gaat de oude notitie mee weg). `private.apply_queue_row`
aanvaardt daarom ook `times_note` (wis-voorstellen en R61-voorstellen bij een slot); ook dat veld staat niet in
`private.queue_fields()`.
Sinds migratie `20261212120000_vertrekzin_niet_gelezen` (backlog 82) maakt `apply_scrape` geen voorstel om de
vertrekregel te wissen als de lezing `_vertrekzin_niet_gelezen` meestuurt: de pipeline (`vertrekzin.ts`) zet dat als
geen enkel citaat uit de oude `times_note` in de gelezen pagina's staat (de lezing had de pagina met de zin niet; in
herlees-portie 4 was dat 33 van de 36 wis-voorstellen). Regel, tijd en notitie blijven staan zoals sinds
`20261120500000`; `sources.vertrekzin_niet_gelezen` krijgt het tijdstip, zodat die plekken te tellen zijn, en verdwijnt
bij de volgende lezing zonder de vlag (een haperende lezing laat het staan). Staat de zin er wel, of is er niets te
controleren (geen notitie, of alleen een eigen zin van de pipeline), dan blijft het voorstel zoals voorheen.
Sinds migratie `20261213200000_vertrekzin_bronpagina` (backlog 95) bewaart `apply_scrape` bij een gelezen vertrekregel
`sources.vertrekzin_bron` = `{url, notitie, at}`: het adres van de pagina met de bronzin (`_vertrekzin_url` van de
pipeline), de eerste 120 tekens van de notitie waar het bij hoort en het tijdstip. Alleen als de notitie van die
lezing ook opgeslagen wordt (niet bij een notitie onder beheer of een regel die bleef staan). Mist een latere lezing de
zin, dan haalt de pipeline die pagina gericht op (alleen op de eigen site, binnen de 45 s; de stealth-lezer haalt
niets): gelezen betekent geen vlag, dus een wis-voorstel als de zin weg is, of de regel weer gelezen; niet te halen of
een notitie die niet meer zo begint betekent de vlag zoals bij 82.
Staat de scraper stil, dan zegt `health()` waarom: `scrape_paused` (taken `scrape` en `scrape-refresh` uit) en
`rem_paused_at` (laatste pauze door de herlees-rem in `app_logs`), migratie `20261203200000`, README 155.
Per leeskanaal (migratie `20261210040000_leeskanalen`, sprintplan D2): `private.leeskanalen()` geeft `web_last` (laatste
eigen lezing van de gewone lezer; een lezing die `apply_stealth` via `apply_scrape` ook in `scrape_queue` afvinkt telt
niet mee), `stealth_last`, en per kanaal het werk dat klaarstaat (`done_at` leeg, `attempts` < 3, `next_attempt_at`
voorbij, net als bij het oppakken) als `web_ready` en `stealth_ready` met de oudste `next_attempt_at` als
`web_ready_since` en `stealth_ready_since`, plus `web_stuck` en `stealth_stuck` (drie keer opgepakt, nooit afgerond;
de bewaking waarschuwt). `health()` en `admin_dashboard()` (`status`) nemen die sleutels over; alleen
de eigenaar kan de hulpfunctie aanroepen. Drempels: `web/scripts/check-health.mjs` en `web/src/lib/admin-status.ts`.
Een rij die drie keer is opgepakt en nooit afgerond (de worker stopte, bijvoorbeeld op de CPU-grens) sluit
`private.enqueue_stale_scrape()` een uur na de laatste poging af met 'Afgebroken zonder resultaat'; sinds migratie
`20261212220000_afgebroken_lezing_niet_herhalen` krijgt de plek dan ook `last_scraped_at` en `sources.website_error`,
net als na drie fouten in `apply_scrape`, zodat dezelfde aanroep hem niet meteen opnieuw in de wachtrij zet.

Exporteren: `export_snapshot()` geeft alle gepubliceerde plekken, woonplaatsen, FAQ en reviews als JSON.

## Migraties en startdata

- Wijzigingen via Supabase-migraties (MCP `apply_migration` of de SQL-editor), en dezelfde SQL als bestand in
  `web/supabase/migrations/` met de live versie als naam (`list_migrations`). Daarna de TypeScript-types in
  `web/src/lib/database.types.ts` (MCP `generate_typescript_types`). Wijzigingen via `execute_sql` zonder
  migratiebestand maken de repo onvolledig: de herbouwtest vangt dat pas bij een nieuwe nulmigratie.
- Startdata: `web/supabase/seed.sql` (instellingen, FAQ, woonplaatsen, OSM-queries en provincies).
- Nieuw project opzetten: alle bestanden in `web/supabase/migrations/` op volgorde (nulmigratie eerst) → `seed.sql`
  → edge function `pipeline` deployen (zonder JWT) → sleutel in
  `public.internal_secrets` (`pipeline_key`) → projectnaam aanpassen in `private.call_pipeline`.

### Herbouwen (review november 2026, R5)

Live en repo liepen uiteen: 32 live migraties stonden niet als bestand in de repo, en een deel van het schema is
ooit met losse SQL gezet (bijvoorbeeld `osm_regions`, nodig vanaf live migratie `20261011075857`). De oude
migraties opnieuw afspelen geeft dus niet het live schema. Daarom:

| Wat | Waar |
|---|---|
| Nulmigratie (baseline): het live schema van 8 november 2026, tot en met live migratie `20261102132558` plus wat via SQL is gezet. Extensies, schema `private`, 63 tabellen, 117 functies, standaardwaarden, 246 constraints, indexen, 21 triggers (ook op `auth.users`), RLS, 59 policies (ook op `storage.objects`), rechten op tabellen, kolommen, reeksen, functies en schema's, standaardrechten van `postgres`, de realtime-publicatie en de drie buckets. Geen rijen, geen geheimen, geen eigenaren | `web/supabase/migrations/20261102132558_baseline.sql` |
| Maker (alleen lezen, via de Management API met `SUPABASE_ACCESS_TOKEN` of via `SUPABASE_DB_URL`) | `web/scripts/baseline/maak-baseline.py`, `ddl.sql`, `vingerafdruk.sql` |
| Vingerafdruk van live (één regel per object, 1.512 regels) | `web/supabase/baseline/vingerafdruk.txt` |
| Cron-taken: sinds 8 december 2026 een migratie (`20261208100000_cron_gelijk_aan_live`, 27 taken, op live een no-op); daarna `plekken-dagstand` in `20261209040000_plekken_dagstand` (28 taken zodra die live staat; `cron-live.txt` heeft hem al, zodat de herbouwtest groen blijft). De herbouwtest vergelijkt het rooster met `baseline/cron-live.txt` (naam, ritme, opdracht); `cron.sql` is een leesbaar overzicht. Verversen: `web/scripts/baseline/cron-live.sh` | `web/supabase/migrations/`, `web/supabase/baseline/cron-live.txt`, `cron.sql` |
| Live migratieversies op het moment van de nulmigratie (77) | `web/supabase/baseline/migraties.txt` |
| Geschiedenis: de 77 live migraties (45 bestaande bestanden, 32 letterlijk uit `supabase_migrations.schema_migrations.statements`, waarvan 2 live zonder statements) en `20261019070000_contact_beheerder` (live via SQL gezet), plus het oude `schema.sql` | `web/supabase/archief/` |
| Herbouwtest | `web/supabase/tests/herbouw.sh`, CI-job `herbouw` |

De nulmigratie vervangt alle migraties tot en met `20261102132558`. Ze heeft de versie van de laatste live migratie
(zoals `supabase migration squash`), zodat ze op live nooit draait. Wie de Supabase-CLI tegen live gebruikt
(`supabase db push`), moet eerst de oude versies als teruggedraaid markeren (`supabase migration repair --status
reverted <versie>` voor de 76 andere versies in `baseline/migraties.txt`); met `apply_migration` via MCP is dat niet
nodig. Migraties die nog niet live zijn, staan ná de nulmigratie (`20261106…` en later). De bronnenlaag
(`bronnen_en_claims`, nooit live) is daarom hernummerd van `20261018233000` naar `20261108100000`.

De herbouwtest start een schone `supabase/postgres:17.6.1.054` (Docker of service-container in CI), vult de stub van
`auth` en `storage` aan met de kolommen die de app gebruikt (`tests/herbouw/platform.sql`, als `supabase_admin`),
past alle migraties op volgorde toe, vergelijkt het schema direct na de nulmigratie met `vingerafdruk.txt` (elk
verschil in kolom, constraint, index, functie, trigger, policy of recht laat de test falen), voert `seed.sql` uit
en draait `tests/herbouw/*.test.sql` op het volledige schema: anon en ingelogde bezoekers zien geen concepten, geen
`author_email`, `admin_note` of `user_id` van reviews en niets in `private`; `apply_scrape` wist niets bij een halve
lezing, beheer gaat voor en de controledatum komt alleen bij een kernveld. De oudere SQL-tests op stubs
(`tests/run.sh`) blijven daarnaast draaien.

Een nieuwe nulmigratie maken (bijvoorbeeld na een reeks live migraties): `python3 web/scripts/baseline/maak-baseline.py`
schrijft een nieuwe `<laatste live versie>_baseline.sql` en ververst de bestanden in `baseline/`; verplaats daarna de
vorige nulmigratie en de migraties die erin opgaan naar `archief/migrations/`. `web/scripts/dump-schema.sh` maakt
met `pg_dump` een controledump om ernaast te leggen (niet vastleggen).

Open: in `private` staan werktabellen met een datum in de naam (`scrape_baseline_20261023`,
`nacontrole_20261108` en dergelijke); die komen als lege tabellen mee in de nulmigratie. Opruimen kan met een gewone
migratie.
- De testtabellen `private.probe` en `private.probe2` zijn weg (live migratie `20261102070235_probe_tabellen_weg`).

**Account verwijderen** (migratie `20261201100000_account_verwijderen`, live 1 december 2026): `public.delete_my_account(p_confirm text)`,
alleen `authenticated`, vraagt het woord VERWIJDEREN. Maakt eerst `reviews.author_email` en de contactgegevens in
`submissions` van die gebruiker leeg en verwijdert dan `auth.users`. Cascade: profiel, reizen, camper, uitgaven, drukte,
volgers, pushabonnementen, gedeelde reizen als eigenaar en lidmaatschappen; `SET NULL` op reviews, foto's, inzendingen
en `updates_queue`. De papieren in storage (`vehicle-docs`) haalt de browser vooraf weg.
