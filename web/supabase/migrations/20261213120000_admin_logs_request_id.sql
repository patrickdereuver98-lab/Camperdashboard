-- Backlog 97 (13 december 2026): public.health() was soms te traag voor de anonieme rol (grens 8 s) en gaf HTTP 500.
--
-- `alarm.mjs` meldde om 06:33 en 08:33 UTC "health() antwoordde met HTTP 500"; een directe REST-aanroep gaf 500 na
-- 7,97 s. Het onderdeel dat de tijd kost is de telling van mislukte net-aanroepen: `net._http_response` met
-- `not exists (... public.admin_logs l where l.kind = 'api' and l.request_id = r.id)`. Op `admin_logs.request_id`
-- stond alleen de deelindex `admin_logs_pending` (status = 'pending'). Zolang de statistieken van
-- `net._http_response` vers zijn kiest Postgres een hash-join (16 ms); zijn ze oud, dan wordt het een nested loop die
-- voor elke respons heel `admin_logs` leest. Gemeten op live, 13 december 12:15 UTC, met die nested loop afgedwongen:
--   zonder index: 628 ms, 4.325.443 rijen vergeleken (191 responsen x 23.217 logregels; 1,55 s gemeten door de bewaker)
--   met index:      4 ms, één index-opzoeking per respons (index in een teruggedraaide transactie)
-- Met deze index is de anti-join snel welk plan er ook gekozen wordt.
--
-- Alleen een index: geen data, geen functies, geen rechten. Achterwaarts compatibel. `admin_logs` is klein
-- (±23.000 rijen, 9 MB); het bouwen duurt tientallen milliseconden, maar `create index` wacht op een SHARE-lock en
-- schrijvers (net-callbacks, cron-logs) wachten dan achter de migratie. Daarom een lock_timeout van 5 s binnen de
-- transactie van de migratie: lukt de lock niet, dan faalt de migratie en draai je hem gewoon opnieuw.
-- `admin_logs_pending` blijft: die dient de afhandeling van openstaande aanroepen (review database-reviewer).
select set_config('lock_timeout', '5s', true);
create index if not exists admin_logs_request_id on public.admin_logs (request_id) where request_id is not null;
