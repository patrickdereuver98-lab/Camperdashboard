# Gerichte herlees-portie (9 december 2026)

> Bouwer 06:00, backlog taak 19 (sprintplan B1). Doel: plekken met een website maar zonder prijs of vertrekregel
> opnieuw laten lezen met parser 49 (pipeline v82, live sinds 9 december 03:34), met een telling vooraf en achteraf.
> De herlees-rem bleef aan.

## Uitgangspunt

- De backlog ging uit van lege wachtrijen (`health()` 04:44: `stealth_open` 0, `scrape_open` 1). Om 05:23 vulde de
  cron `stealth-enqueue` (`private.enqueue_stealth(30, 300)`) de stealth-wachtrij zelf met **296 plekken**, allemaal
  met reden `kernfeit`. Om 06:06 waren er daarvan nog **288** open: 143 gepubliceerd, 145 concept (een plek zonder
  vertrekregel kan niet gepubliceerd zijn, zie trigger `places_before_write`). Alle 288 missen een prijs of een
  vertrekregel (274 zonder vertrekregel, 176 zonder prijs).
- Om op 200 gepubliceerde plekken te komen zijn er **57 gepubliceerde plekken bij gezet**
  ([`aanvulling.sql`](herlees-portie-2026-12-09/aanvulling.sql)). Grootste kans eerst: nooit door de stealth-lezer
  gelezen, dan zonder vertrekregel, dan de oudste stealth-lezing. Van de 1.366 gepubliceerde kandidaten buiten de
  wachtrij waren er 1.359 voor het laatst gelezen met een parser ouder dan 48, dus parser 49 kan iets nieuws vinden.
- Totaal in de portie: **345 plekken** (200 gepubliceerd, 145 concept).
- Alleen de stealth-lezer, niet ook de scraper: `private.enqueue_stale_scrape` slaat plekken met een geslaagde
  stealth-lezing bewust over, en dezelfde site twee keer laten lezen belast kleine sites dubbel. Beide gaan door
  dezelfde uitlezer (`pipeline`, parser 49) en hetzelfde `apply_scrape`.

## Back-up en telling

- Stand vooraf per plek (status en de velden `departure`, `checkout_until`, `price_eur`, `price_extras`, `season`,
  `open_all_year`, `times_note`, `checkin_from`) in `private.herlees_20261209`, RLS aan, geen rechten voor `anon` en
  `authenticated`. Geen contactvelden.
- Telling: `node web/scripts/herlees-telling.mjs private.herlees_20261209` (test: `web/tests/herlees-telling.test.ts`).
  Een plek telt als gelezen als haar wachtrijregel na de back-up is afgerond. Een **gewist kernfeit** is een kernveld
  van `apply_scrape` (`departure`, `checkout_until`, `price_eur`, `season`, `open_all_year`) dat leeg werd, of een
  nieuw voorstel van de pipeline in de Triage Inbox om het te wissen. Gewiste toeslagen staan apart in de tabel.
- Herstel: een veld terugzetten kan uit `private.herlees_20261209` of uit `private.field_log` (oude waarde per wijziging).

## Uitkomst

UITKOMST

## Wat dit betekent

BETEKENIS
