# Herlees-portie 3 (11 december 2026)

> Bouwer 12:08 en 14:08 UTC, to-do T6, backlog 55. Doel: 200 gepubliceerde plekken met een website die met een oudere
> parser gelezen zijn, opnieuw laten lezen met parser 50 en de stealth-pagina's (pipeline 84), met een telling vooraf en
> achteraf. De herlees-rem bleef aan. Model: [portie 2](herlees-portie-2-2026-12-10.md).

## Uitgangspunt en portie

- Live 11 december 12:10 UTC: 2.467 gepubliceerde plekken met website, 967 zonder prijs, 741 zonder vertrekregel, 1.506 met
  een van beide ontbrekend. Parser: 47 → 1.361, 49 → 404, 43 → 401, 45 → 267, 50 → 18, geen → 10, 38 → 6.
- [`portie.sql`](herlees-portie-3-2026-12-11/portie.sql), live uitgevoerd om 12:15 UTC: 200 plekken met parser 49 of
  ouder die geen deel van portie 1 of 2 zijn; eerst wie al in de wachtrij stond (114), dan zonder vertrekregel, dan de
  oudste stealth-lezing (86). Alle 200 hadden parser 43 en geen prijs. Stand vooraf in `private.herlees_20261211` (RLS
  aan, geen rechten voor `anon` en `authenticated`, geen contactvelden).
- De stealth-lezer liep al (run 48779093937, 12:05) en las de portie zelf; ik startte niets met de hand.

## Uitkomst (14:10 UTC)

`node web/scripts/herlees-telling.mjs private.herlees_20261211`: **199 van 200 gelezen**, 0 met een fout, 1 nog open.

| Uitkomst | Aantal | Aandeel |
|---|---|---|
| Plek met een nieuw kernfeit | 18 | 9,0% |
| waarvan nieuwe prijs | 14 | |
| waarvan nieuwe vertrekregel | 0 | |
| Plek met een gewist kernfeit of een voorstel om te wissen | **29** | **14,6%** (lat B1: 3%, **niet gehaald**) |
| Stil gewist kernfeit | **1** | Camperpark Amsterdam: seizoen "1 april – 31 oktober" gewist omdat "open hele jaar" van onwaar naar waar ging; de site bepaalt dat, zie hieronder |
| Gepubliceerd → concept | 0 | |

| Veld | Gevuld | Gewijzigd | Gewist | Voorstel wissen | Voorstel wijzigen |
|---|---|---|---|---|---|
| `departure` | 0 | 0 | 0 | 24 | 1 |
| `checkout_until` | 0 | 0 | 0 | 0 | 8 |
| `price_eur` | 14 | 0 | 0 | 0 | 1 |
| `season` | 5 | 13 | 1 | 4 | 0 |
| `open_all_year` | 5 | 1 | 0 | 4 | 0 |
| `price_extras` | 13 | 77 | 0 | 8 | 0 |

Live na de portie: zonder prijs **942** (was 967), zonder vertrekregel 741 (was 741), een van beide 1.481 (was 1.506).
Per plek: [per-plek.md](herlees-portie-3-2026-12-11/per-plek.md).

## Waarom de lat niet gehaald is

Het gaat vooral om **24 voorstellen om de vertrekregel te wissen** (alle 24 hadden "vast" met een tijd). Ik legde de
bronzin vooraf (`times_note`) naast de bewaarde tekst van de nieuwe lezing (`private.page_texts`) en liet `arrivalDeparture`
(parser 50) op die tekst los:

| Groep | Plekken | Wat er zichtbaar is |
|---|---|---|
| Zin staat in de nieuwe tekst en `arrivalDeparture` geeft er een tijd bij | 11 | o.a. Riva Recreatie ("vertrek vóór 10.30 uur"), Vakantiecentrum 't Schuttenbelt ("Vertrek voor 10:00 uur"), De Rousant, De Hulsdonken, Europarcs Noordwijkse Duinen, Landal Rabbit Hill. Let op: bij Bospark 't Wolfsven en Kustpark Egmond geeft de functie 12:00 waar de oude regel 10:00 zei, en bij De Roerdomp komt de tijd uit een zin over slaapzalen; die drie zijn niet goed. Bij Riva zette de live lezer toch een wis-voorstel (12:30 UTC) terwijl de afzonderlijke functie op dezelfde tekst "vast 10:30" geeft; de plek heeft nog `vast` 10:30 |
| Twee vertrektijden op de site, niets ingevuld | 5 | Blauwe Lantaarn (10:30 en 11:00), Oldendiever (09:30 en 12:00), De Wolfskuil (10:00 en 11:00), Lan Mar (10:00 en 10:30), Rollecate (10:00 en 11:00): de tweede tijd hoort bij verhuur; parser 50 mist hier het kampeerwoord |
| Geen vertrektijd gevonden in de nieuwe tekst | 8 | Betuwestrand, Bij de 3 Linden, Scholtemeijer, Koornmolen, Heumens Bos, Vuurtoren, Wellerlooi, PBC Austerlitz: in vier komt het woord "vertrek" of "uitchecken" in de tekst voor (Bij de 3 Linden, Scholtemeijer, Wellerlooi, PBC Austerlitz), in vier staat het er niet in |

Wat dit zegt: de oorzaak van portie 2 (twee vertrektijden) is maar voor een deel opgelost. Er is een tweede oorzaak
die ik niet heb kunnen vaststellen: de live lezing geeft een wis-voorstel waar de afzonderlijke functie op dezelfde
bewaarde tekst een tijd geeft (11 plekken). Mogelijk gebruikt de pipeline bij de lezing meer pagina's of de ruwe HTML
in plaats van de bewaarde tekst. Dat is een onderzoek, geen aanname.

**Niets is stil gewist:** de herlees-rem maakte van elk wissen een voorstel. De 24 voorstellen staan `pending` in de
Triage Inbox, naast de 13 van portie 2 (11 `departure`, 2 `open_all_year`) en 1 `price_eur`. Ik heb geen enkel voorstel
goedgekeurd of afgewezen (R61: dat is een beheerbesluit). **Advies:** de 11 van de eerste groep afwijzen (de tekst
noemt de tijd), de rest bij de plek nakijken.

Camperpark Amsterdam: de lezer zet `open_all_year` naar waar en wist daarom het seizoen; dat past bij de bewaarde tekst
van de site maar ik heb dat niet op de site zelf nagekeken.

## Besluit en vervolg

- **Geen portie 4** tot de oorzaak hierboven is gevonden (nieuwe taak 64). Bij dezelfde verhouding geven de resterende
  ±270 plekken met parser 45 of ouder ±40 onterechte wis-voorstellen.
- Seizoen en toeslagen veranderden zoals bij portie 1 en 2 vaak (13 en 77): buiten de rem en buiten de lat. Niet nagekeken
  op afwijkende waarden; steekproef 4 (backlog 41) is daarvoor.
