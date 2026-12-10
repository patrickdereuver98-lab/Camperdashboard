# Herlees-portie 2 (10 december 2026)

> Bouwer 09:00, to-do T4, backlog 40 (sprintplan B1). Doel: gepubliceerde plekken met een website maar zonder prijs
> of vertrekregel die nog niet met parser 47 of hoger gelezen zijn, opnieuw laten lezen met parser 49 (pipeline v82),
> met een telling vooraf en achteraf. De herlees-rem bleef aan. Model: [portie 1](herlees-portie-2026-12-09.md).

## Uitgangspunt (live, 10 december 08:00 UTC)

- **1.514 gepubliceerde plekken** met website missen een prijs of een vertrekregel: 978 zonder prijs, 742 zonder
  vertrekregel.
- Gelezen met welke parser (`sources.website_parser`): 49 → 203 (bijna allemaal uit portie 1), 47 → 645, 45 → 252,
  43 → 398, 38 → 6, geen → 10. Parser 47, 48 en 49 verschillen op de 3.363 bewaarde teksten in 3 plekken
  ([droge proef 9 december](droge-proef-parser-2026-12-09.md)). Herlezen loont dus alleen bij **666 plekken** die met
  parser 45 of ouder gelezen zijn.
- De backlog ging uit van lege wachtrijen. Om 05:23 vulde de cron `stealth-enqueue` de stealth-wachtrij met 305
  plekken; de laatste stealth-run (9 december 21:37) was al klaar en het uurrooster van GitHub startte niets, dus om
  08:00 stonden er 305 open en was er sinds 21:48 niets gelezen.

## Portie en back-up

- [`portie.sql`](herlees-portie-2026-12-10/portie.sql), live uitgevoerd op 10 december om 08:04 UTC: **200
  gepubliceerde plekken**, parser 45 of ouder, niet uit portie 1. Volgorde: al in de wachtrij (96, parser 45 en 43),
  dan zonder vertrekregel, dan de oudste stealth-lezing (104 nieuw in de wachtrij: 91 met parser 43, 10 zonder parser,
  3 met parser 38).
- Stand vooraf per plek in `private.herlees_20261210` (zelfde kolommen als portie 1, RLS aan, geen rechten voor `anon`
  en `authenticated`, geen contactvelden). Herstel kan uit die tabel of uit `private.field_log`.
- Daarna de stealth-lezer met de hand gestart (`workflow_dispatch`, run 48501398171, 08:05, geslaagd); die startte
  zelf run 48509250982 (08:55, 7 van 8 lezers geslaagd, lezer 5 stopte met een fout).
- Telling: `node web/scripts/herlees-telling.mjs private.herlees_20261210`; per plek: `--per-plek` (nieuw, zie
  [bron en uitkomst per plek](herlees-portie-2026-12-10/per-plek.md)).

## Uitkomst

Telling op 10 december om 09:33 UTC: **182 van de 200 plekken gelezen**, 0 met een fout afgesloten. De 18 die open
staan, wachten op een nieuwe poging (15 keer "Startpagina niet te lezen", 1 keer HTTP 546, 2 nog in behandeling);
de volgende run leest ze, en hetzelfde commando geeft dan de eindstand.

| Uitkomst | Aantal | Van 182 gelezen |
|---|---|---|
| Plek met een nieuw kernfeit | 13 | 7,1% |
| waarvan nieuwe vertrekregel | 2 | Kleinbaest (Middelbeers) en Odahoeve (Reuver), beide vast tot 12:00 |
| waarvan nieuwe prijs | 11 | onder andere Odahoeve € 22, Erve Velpen € 11, De Grutte Earen € 14 |
| Plek met een gewist kernfeit (of voorstel om te wissen) | **13** | **7,1%** (lat 3%: **niet gehaald**) |
| Stil gewist kernfeit | **0** | de herlees-rem maakte van elk wissen een voorstel |
| Gepubliceerd → concept | **0** | geen plek viel uit de publicatie |

| Veld | Gevuld | Gewijzigd | Gewist | Voorstel wissen | Voorstel wijzigen |
|---|---|---|---|---|---|
| `departure` | 2 | 0 | 0 | 11 | 0 |
| `checkout_until` | 2 | 1 | 0 | 0 | 2 |
| `price_eur` | 11 | 3 | 0 | 0 | 2 |
| `season` | 3 | 12 | 0 | 0 | 0 |
| `open_all_year` | 3 | 0 | 0 | 2 | 0 |
| `price_extras` (niet in de lat) | 7 | 78 | 3 | 0 | 0 |

Live na de portie (09:33 UTC): gepubliceerd met website zonder prijs **969** (was 978), zonder vertrekregel **741**
(was 742). Alle gepubliceerde plekken: 2.506, waarvan 1.727 met vertrekregel en 1.503 met prijs.

## Waarom de lat niet gehaald is

De 13 plekken met een wis-voorstel zijn allemaal plekken die met **parser 43** gelezen waren en een vertrekregel
"vast" hadden (11 keer `departure`, 2 keer `open_all_year`). Ik heb de bronzin vooraf (`times_note`) naast de
bewaarde tekst van de nieuwe lezing (`private.page_texts`) en, bij De ReCreatie en 't Haller, de site zelf gelegd
(10 december, curl):

1. **De zin staat er, maar parser 49 laat het veld leeg (4 plekken).** De site noemt twee vertrektijden: één voor
   huuraccommodaties en één voor kampeerplekken. Parser 49 zegt dan "twee vertrektijden op de site: niet ingevuld";
   parser 43 koos de kampeertijd. Voorbeelden, nagespeeld met `arrivalDeparture` op de bewaarde tekst:
   - De ReCreatie (Leusden): "Uitchecken kan tot 12 uur 's ochtends" (kampeerplekkies) en 11 uur voor de hutjes.
   - Kallumaan (Vollenhove): "Uitchecken kan bij accomodaties tot 10:00 uur en voor kampeer-, camper- en tentplekken
     tot 12:00 uur".
   - 't Haller (Vorden): "uitchecken voor 12.00 uur" (kampeerplaats) en "uitchecken voor 10.30 uur" (vakantiewoning).
   - Tentindetuin (Groningen): de site noemt nu "uitchecken 11.00 (ivm schoonmaak)"; vooraf stond 12:00 voor de
     camping en 11:00 voor accommodaties. Hier is wijzigen naar 11:00 waarschijnlijk juister dan wissen.
2. **De lezer las de pagina met de zin niet (3 plekken).** Boscamping Appelscha ("de kampeerplek om 11:30u weer te
   verlaten"), Victoria (Middelburg, "uitchecken dient uiterlijk om 11:00 uur") en De Stamhoeve (Haaren, "vertrek voor
   12.00 uur"): die zin staat niet in de bewaarde tekst van de nieuwe lezing. De stealth-lezer leest 4 tot 7 pagina's
   per site; de scraper van parser 43 vond de zin op een andere pagina. Bij Appelscha las de lezer wel een regel over
   de accommodatie (10:30), en liet die terecht liggen.
3. **Het wissen is waarschijnlijk terecht (3 plekken).** De oude regel kwam uit een zin over huur, midweek of
   weekverhuur, die parser 48 en 49 bewust overslaan: Camping Vis (Terschelling, "Aankomst voor een midweek is
   maandagmiddag … vertrek op vrijdagmorgen om uiterlijk 10.00 uur", naast "de accommodatie weer te verlaten"),
   De Marsbelte (Wesepe, "vertrek voor 11.00 uur" direct na "keukenlinnen per verblijf") en De Kooi (Haastrecht,
   "Uiterlijk 10.30 uur vertrek op de zaterdag na aankomst").
4. **Niet zeker (3 plekken).** Prinsenhof (Ouddorp): de site is een vakantiepark met wisseldagen "afhankelijk van type
   woning"; of "Uitchecken vóór 10:00 uur" voor de camperplaats geldt, blijkt niet uit de tekst. Witterzomer (Assen) en
   Waleuk (Waalwijk): voorstel om "open hele jaar" te wissen; de nieuwe tekst noemt geen seizoen en ook niet dat de
   camping het hele jaar open is.

In alle gevallen blijft de waarde die er staat: de voorstellen staan `pending` in de Triage Inbox en veranderen niets
zolang niemand ze goedkeurt. Ik heb ze niet zelf beslist: dat is een beheerbesluit (R61). **Advies voor de inbox:**

| Voorstel | Plekken | Advies |
|---|---|---|
| Vertrekregel wissen, zin staat er wel | De ReCreatie, Kallumaan, 't Haller, Appelscha, Victoria, De Stamhoeve | afwijzen |
| Vertrekregel wissen, site noemt nu één tijd | Tentindetuin | afwijzen en vertrek tot 11:00 met de hand zetten (na een blik op de site) |
| Vertrekregel wissen, oude regel uit een huurzin | Camping Vis, De Marsbelte, De Kooi | goedkeuren na een blik op de site |
| Niet zeker | Prinsenhof, Witterzomer, Waleuk | site nakijken |

Telt alleen wat onterecht is (groep 1 en 2: 7 plekken), dan is het aandeel 3,8%: nog steeds boven de lat.

## Wat verder opviel

- **Seizoen 12 keer gewijzigd** (geen wissen, dus buiten de rem). De meeste zijn een nieuw jaar (bijvoorbeeld
  "3 april – 5 oktober" → "2 april – 11 oktober"). Twee lijken vreemd en zijn niet nagekeken: De Waterlelie
  (Harderwijk) "1 juli – 1 september" → "1 april – 30 juni" en De Boskreek (Vlissingen) "28 maart – 2 april" →
  "29 maart – 22 april". Ook de prijs van De Menmoerhoeve (Etten-Leur) € 19,50 → € 13,50 is niet nagekeken. Deze drie
  horen in steekproef 4 (backlog 41).
- **Toeslagen 78 keer anders**, 3 keer gewist (buiten de rem, zoals bij portie 1). Waarden vooraf in
  `private.herlees_20261210.price_extras`.
- De opbrengst is iets hoger dan bij portie 1 (7,1% tegen 4,1% met een nieuw kernfeit), vooral door prijzen: deze
  plekken waren nog nooit met een recente parser gelezen.

## Besluit en vervolg

- **Geen portie 3** tot backlog 51 af is: de resterende 466 plekken met parser 45 of ouder zouden bij dezelfde
  verhouding ongeveer 18 onterechte wis-voorstellen geven (7 van 182). Nieuwe taak **51**: bij twee vertrektijden de tijd uit de
  zin met kampeer-, camper- of tentplek kiezen, met de drie teksten hierboven als gouden test en een droge proef op
  alle `page_texts`. Het uitrollen van `pipeline` doet de orchestrator. Groep 2 (de lezer mist een pagina) staat in
  dezelfde taak als tweede punt: welke pagina's kiest de stealth-lezer, en waarom niet de FAQ of de tarievenpagina.
- De 18 open plekken leest de volgende stealth-run; de cron `stealth-enqueue` vult de wachtrij dagelijks aan.
- Back-up `private.herlees_20261210` mag weg na 10 maart 2027, net als die van portie 1.
