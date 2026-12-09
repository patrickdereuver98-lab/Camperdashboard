# Gerichte herlees-portie (9 december 2026)

> Bouwer 06:00, backlog taak 19 (sprintplan B1). Doel: plekken met een website maar zonder prijs of vertrekregel
> opnieuw laten lezen met parser 49 (pipeline v82, live sinds 9 december 03:34), met een telling vooraf en achteraf.
> De herlees-rem bleef aan.

## Uitgangspunt

- De backlog ging uit van lege wachtrijen (`health()` 04:44: `stealth_open` 0, `scrape_open` 1). Om 05:23 vulde de
  cron `stealth-enqueue` (`private.enqueue_stealth(30, 300)`) de stealth-wachtrij zelf met **296 plekken**, allemaal
  met reden `kernfeit`. Om 06:06 waren er daarvan nog **288** open: 143 gepubliceerd, 145 concept (`places_before_write` publiceert
  alleen een plek met contact en minstens 2 punten uit `place_meets_must_haves`: vertrekregel telt 2, seizoen, stroom
  en prijs elk 1). Alle 288 missen een prijs of een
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

Telling op 9 december om 06:57 UTC, na de stealth-run van 06:04 (run 48240837835, geslaagd): **270 van de 345
plekken gelezen**, 0 met een fout afgesloten. De 75 die nog open staan (67 nog niet aan de beurt, 8 met "Startpagina
niet te lezen") leest de volgende run; daarna geeft hetzelfde commando de eindstand.

| Uitkomst | Aantal | Van 270 gelezen of toelichting |
|---|---|---|
| Plek met een nieuw kernfeit | 11 | 4,1% |
| waarvan nieuwe vertrekregel | 4 | |
| waarvan nieuwe prijs | 9 | |
| Plek met een gewist kernfeit (of voorstel om te wissen) | **4** | **1,5%** (lat 3%: gehaald) |
| Concept → gepubliceerd | 4 | 2 door een vertrekregel (Hiddema State, De Norgerberg), 2 door een prijs (`camping-den-borg-eibergen` € 17, `camping-lentemaheerd-appingedam-2` € 57) |
| Gepubliceerd → concept | **0** | |

| Veld | Gevuld | Gewijzigd | Gewist | Voorstel wissen | Voorstel wijzigen |
|---|---|---|---|---|---|
| `departure` | 4 | 0 | 0 | 1 | 1 |
| `checkout_until` | 4 | 0 | 0 | 0 | 1 |
| `price_eur` | 9 | 3 | 0 | 1 | 10 |
| `season` | 0 | 3 | 0 | 2 | 0 |
| `open_all_year` | 2 | 0 | 0 | 2 | 0 |
| `price_extras` (niet in de lat) | 8 | 74 | 3 | 0 | 0 |

Geen enkel kernfeit is stil gewist: de herlees-rem en `apply_scrape` maakten van elk wissen een voorstel.

### Nieuwe vertrekregels (citaat uit de bronzin op de eigen site)

| Plek | Regel | Citaat (`times_note`) |
|---|---|---|
| Camping Hiddema State (Wergea), was concept | vast, 13:00 | "Uitchecken kan tot 13:00 uur" |
| De Norgerberg (Norg), was concept | vast, 12:00 | "Uitchecken van een kampeerpaats kan tot 12.00 uur" |
| Camping Boerderij Jonker (Egmond aan Zee) | vast, 12:00 | "Vertrek na 12.00 uur, indien mogelijk in overleg € 7,50" |
| De Hollandse Boerderij (Bodegraven) | vast, 11:00 | "Inchecken vanaf 15:00, uitchecken voor 11:00" |

### Voorstellen in de Triage Inbox (21, alle `pending`)

- **Wissen (4 plekken):** `het-grote-bos-driebergen-rijsenburg` (vertrekregel), `camping-73-opmeer` (prijs € 27,50),
  `de-zeester-scharendijke` en `minicamping-de-kiekendief-vlissingen` (seizoen en open hele jaar).
- **Wijzigen of invullen (15):** vooral prijzen (10), onder andere `familiecamping-hendriks-wijkje-elim` € 21 → € 69 en
  `keijser-den-burg` € 31 → € 50 (beide waarschijnlijk een ander tarief dan de camperplaats: met de hand nakijken).
- **Let op:** `camping-bruinsbergen-escharen` krijgt een voorstel "vast, 10:30". Steekproef 3 (#255) heeft dat veld
  juist leeggemaakt omdat 10:30 alleen voor stacaravans geldt; beheer gaat voor (R61), dus het voorstel overschrijft
  niets. Afwijzen.

### Toeslagen: 10 plekken kwijt of omgezet

Bij 77 plekken veranderden de toeslagen. Bij 42 verdween het etiket "Per persoon"; in 32 gevallen is dat de bedoelde
regel van parser 46 (een bedrag per persoon bovenop een prijs voor twee personen heet nu "Extra persoon"). Bij **10
plekken** is de persoonstoeslag echt weg of anders genoemd, en bij 3 zijn alle toeslagen weg (toeslagen vallen buiten
de herlees-rem):

| Plek | Vooraf | Nu |
|---|---|---|
| `keijser-den-burg` | Toeristenbelasting 2,65, Kind 4,50, Per persoon 6, Hond 2 | Toeristenbelasting 2,65, Kind 6, Hond 2 |
| `minicamping-bijsterveld-middelburg` | Toeristenbelasting 1,68, Per persoon 3,75, Hond 1 | Toeristenbelasting 1,68, Bezoek 1, Hond 1 |
| `de-horizon-kloosterburen` | Per persoon 2 | Toeristenbelasting 2, Hond 10 |
| `camping-de-wijde-blik-garderen` | Kind 1,35, Per persoon 3 | (geen) |
| `boerderijcamping-de-kluijthoek-middelburg` | … Per persoon 10 … | … Bezoek 2 … |
| `minicamping-de-kiekendief-vlissingen` | Toeristenbelasting 1,68, Per persoon 3,18, Douche 2, Extra auto 1,5 | (geen) |
| `slagershof-scharendijke` | … Per persoon 2 … | … Bezoek 2 … |
| `camperplaats-hoeve-konstance-hulst` | Per persoon 1,25, Douche 0,5 | Toeristenbelasting 1,25, Douche 0,5 |
| `hof-van-moeder-aarde-neede` | Stroom 0,60, Per persoon 2,50 | Stroom 2,50 |
| `landgoed-de-wildert-rucphen` | Per persoon 1,35 | Stroom 0,58 |

Een deel kan een verbetering zijn (een bedrag dat eerst als "Per persoon" werd gelezen is volgens de site
toeristenbelasting), een deel is een verlies (alle toeslagen weg terwijl de prijs blijft). Zonder de site te lezen
weet ik het niet, dus ik heb niets teruggezet; de oude waarden staan in `private.herlees_20261209.price_extras`.
Vervolg: nieuwe backlog-taak (toeslagen nakijken en zo nodig het wissen van toeslagen onder de rem brengen).

## Wat dit betekent

- **De herlees-rem werkt:** 1,5% van de gelezen plekken met een gewist kernfeit, en dat zijn allemaal voorstellen in
  de inbox. Geen gepubliceerde plek viel uit de publicatie.
- **De opbrengst van herlezen is klein:** 11 van 270 plekken (4,1%) kregen een kernfeit erbij. Deze plekken waren al
  eerder door de stealth-lezer gelezen; parser 49 vindt op dezelfde sites weinig nieuws. Meer vertrekregels komen
  eerder uit andere bronnen (eigenaren, B9) of uit plekken die nog nooit gelezen zijn (16 gepubliceerde kandidaten, nu
  in deze portie).
- **Toeslagen zijn kwetsbaar:** 10 plekken met een verdwenen of omgezette persoonstoeslag, 3 zonder enige toeslag
  meer. Prijzen moeten met alle toeslagen; dit vraagt een eigen taak.
- **Stand daarna (live, 9 december 06:58 UTC):** 2.503 gepubliceerd, 1.720 met vertrekregel (68,7%), 1.499 met prijs
  (59,9%). P8 noemde vóór de portie 1.717 en 1.491.
