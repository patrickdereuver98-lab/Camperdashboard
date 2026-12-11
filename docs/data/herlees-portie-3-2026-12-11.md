# Herlees-portie 3 (11 december 2026)

> Bouwer 12:00, to-do T6, backlog 55 (sprintplan B1). Doel: 200 gepubliceerde plekken met een website die nog met
> parser 45 of ouder gelezen waren, opnieuw laten lezen met parser 50 (kampeertijd bij twee vertrektijden, #290) en de
> stealth-pagina's met de vertrekzin (#296, pipeline 84). Telling vooraf en achteraf; de herlees-rem bleef aan.
> Model: [portie 2](herlees-portie-2-2026-12-10.md).

## Uitgangspunt (live, 11 december 12:04 UTC)

- **969 gepubliceerde plekken** met website zonder prijs, **741** zonder vertrekregel. Alle gepubliceerde plekken:
  2.509, waarvan 1.730 met vertrekregel en 1.506 met prijs.
- Gelezen met parser 45 of ouder: 43 → 415 (305 zonder prijs), 45 → 267 (157), 38 → 6, geen → 10. Alle plekken met
  parser 43 en 45 hebben een vertrekregel; wat ze missen is de prijs.
- Stealth-wachtrij: 303 open (273 `herlezen` en 26 `weinig` van de cron `stealth-enqueue` van 05:23, 4 `kernfeit`).
  De laatste run (03:47) was klaar; lezer 6 faalde.
- Triage Inbox: 433 voorstellen `pending`. De 13 wis-voorstellen van portie 2 (11 vertrekregel, 2 open hele jaar)
  staan nog allemaal `pending`; niemand heeft ze beslist.

## Portie en back-up

- [`portie.sql`](herlees-portie-3-2026-12-11/portie.sql), live uitgevoerd om 12:05 UTC: **200 plekken, alle met
  parser 43 en zonder prijs** (114 stonden al in de wachtrij, 86 nieuw). Plekken uit portie 1 en 2 doen niet mee.
- Stand vooraf in `private.herlees_20261211` (zelfde kolommen als portie 1 en 2, RLS aan, geen rechten voor `anon`
  en `authenticated`, geen contactvelden). Herstel kan uit die tabel of uit `private.field_log`.
- Anders dan bij portie 2 kregen de 200 een `next_attempt_at` van een dag eerder, zodat de lezer ze vóór de rest van
  de wachtrij leest. De 114 die al open stonden, kregen reason `kernfeit` en 0 pogingen (hun oude reason staat niet in
  de back-up). Aan de andere plekken in de wachtrij veranderde niets.
- Stealth-lezer met de hand gestart (`workflow_dispatch`, run 48779093937, 12:05, lezer 7 faalde); die startte zelf
  run 48786966219 (12:55) voor wat overbleef.
- Telling: `node web/scripts/herlees-telling.mjs private.herlees_20261211`, per plek met `--per-plek`
  ([bron en uitkomst per plek](herlees-portie-3-2026-12-11/per-plek.md)). Het script hoefde niet te veranderen.

## Uitkomst

Telling op 11 december om 13:19 UTC: **198 van de 200 gelezen**, 0 met een fout afgesloten. De 2 open plekken hadden
een fout bij de eerste poging (1 keer HTTP 546, 1 keer "Startpagina niet te lezen") en krijgen nog twee pogingen;
hetzelfde commando geeft daarna de laatste stand.

| Uitkomst | Aantal | Van 198 gelezen |
|---|---|---|
| Plek met een nieuw kernfeit | 18 | 9,1% |
| waarvan nieuwe prijs | 14 | onder andere Blijer Wadden € 37,50, Kriekenboogerd € 33, Wilgenhoek € 32, Van Kempenhof € 24 |
| waarvan seizoen of open hele jaar erbij | 5 | Buitengoed De Boomgaard, Aan de Wijde Aa, Janse, 't Haasje, Het Hazenpad |
| waarvan nieuwe vertrekregel | 0 | alle 200 hadden er al een |
| Plek met een gewist kernfeit (of voorstel om te wissen) | **29** | **14,6%** (lat 3%: **niet gehaald**) |
| waarvan door de lezer | 28 | 1 telt mee door mijn correctie hieronder (Camperpark Amsterdam: seizoen leeg, open hele jaar) |
| Stil gewist kernfeit door de lezer | **0** | de herlees-rem maakte van elk wissen een voorstel |
| Gepubliceerd → concept | **0** | geen plek viel uit de publicatie, ook niet door de correcties |

| Veld | Gevuld | Gewijzigd | Gewist | Voorstel wissen | Voorstel wijzigen |
|---|---|---|---|---|---|
| `departure` | 0 | 0 | 0 | 24 | 1 |
| `checkout_until` | 0 | 0 | 0 | 0 | 8 |
| `price_eur` | 14 | 0 | 0 | 0 | 1 |
| `season` | 5 | 13 | 1 | 4 | 0 |
| `open_all_year` | 5 | 1 | 0 | 4 | 0 |
| `price_extras` (niet in de lat) | 13 | 77 | 0 | 8 | 0 |

Live na de portie (13:19 UTC, inclusief wat de lezer in dezelfde runs voor de rest van de wachtrij las): gepubliceerd
met website zonder prijs **945** (was 969), zonder vertrekregel **741** (gelijk). Met prijs 1.530 (was 1.506). Nog
met parser 45 of ouder gelezen: 373 (was 698). De portie zette 53 voorstellen in de Triage Inbox (24 vertrekregel
wissen, 8 toeslagen wissen, 8 vertrek-tot wijzigen bij een plek met slot, 4 seizoen en 4 open hele jaar wissen,
3 tijdnotitie, 1 prijs, 1 vertrekregel); de inbox staat nu op 524 (433 + 53 uit de portie + 38 uit de lezingen van de
rest van de wachtrij in dezelfde runs).

## Waarom de lat niet gehaald is

Parser 50 en de stealth-pagina's lossen het probleem van portie 2 maar deels op. Ik heb voor elk wis-voorstel de
pagina's die de lezer las opnieuw opgehaald (curl, de adressen staan in `private.page_texts`) en `extract()` van
parser 50 erop nagespeeld; voor sites die alleen met JavaScript tonen, de bewaarde tekst. Bij alle 8 plekken die ik zo
volledig naspeelde, gaf parser 50 dezelfde uitkomst als de lezer: het voorstel komt echt uit de parser, niet uit
`apply_scrape`. Indeling van de 29 plekken (24 met een wis-voorstel voor de vertrekregel, 5 voor een ander kernfeit):

1. **Twee vertrektijden, de kampeertijd staat er met naam, parser 50 kiest niet (5, onterecht).** De keuze per pagina
   (#290) werkt alleen als de twee tijden op verschillende pagina's staan; hier staan ze vaak op één pagina:
   - De Blauwe Lantaarn: "Kampeerplaatsen: vanaf 13.oo uur kun je inchecken, voor 11.00 graag uitchecken" naast
     "Heb je iets gehuurd bij ons? … voor 10.30 graag uitchecken".
   - Rollecate: "Op de dag van vertrek moet de kampeerplaats leeg … Vertrek voor 11.00 uur" naast "Bij huur van een
     caravan gelden andere tijden: … vertrek voor 10.00 uur".
   - De Hulsdonken: minicamping "Vertrek: voor 11:00u" naast blokhuizen "Vertrek: Voor 10:30u".
   - Lan-Mar: "Aankomst en vertrek hoogseizoen: Aankomst na 13:30 uur, vertrek voor 12:00 uur" naast chalet (10:30)
     en huisje (10:00).
   - Oldendiever: "Vertrek op de laatste dag graag tussen 11.00 en 12.00 uur zodat we … de plaats weer klaar te maken"
     naast "Vertrek vanaf de kooi vindt rond 9.30 uur plaats" (de schaapskudde, geen vertrektijd).
2. **Landal: de oude tijd was die van de huisjes (3, nakijken).** Wolfsven en Kustpark Egmond (10:00) en Rabbit Hill
   (10:30): "Uitchecken tot 10:00 uur" op de parkpagina, en op de algemene Landal-pagina "Camping: … Op de vertrekdag
   vragen we je om de plaats weer vóór 12.00 uur vrij te maken". Wissen is beter dan de oude tijd, maar de kampeertijd
   is waarschijnlijk 12:00; of elk park een camping heeft, moet iemand nakijken.
3. **Eén zin op de pagina, parser 50 leest hem niet (3, onterecht).** Rousant ("De aankomsttijd is na 14.00 uur en
   vertrektijd is voor 12.00 uur", door de opmaak van de site in stukken), Heide-Hof ("Vertrek na 08.00 uur en voor
   12:00 uur") en Bij de 3 Linden (voorwaarden, "7. Aankomst, vertrek en gebruik van de plaats … Uitchecken kan tot
   uiterlijk 11:00 uur"). Los getest leest parser 50 de eerste zin wel; in de pagina niet.
4. **De lezer las de pagina met de zin niet (3, onterecht).** Heumens Bos (oud: "Kampeerplaatsen Aankomst na 14:00
   Vertrek voor 12:00"), De Vuurtoren ("Check-out voor 10.00 uur") en Betuwestrand ("de kampeerplaats voor 12:00 uur
   vrij te maken", ook open hele jaar en seizoen): de nieuwe tekst is 1.300 tot 1.900 tekens en noemt geen vertrek.
5. **Wissen waarschijnlijk terecht: de oude regel kwam uit een huur- of groepszin (7).** Riva ("aanbetaling van 50%
   van huursom … vertrek vóór 10.30 uur. Een week loopt van vrijdag tot vrijdag"), De Wolfskuil (tijden per huisje),
   't Schuttenbelt (groepsaccommodaties en lodges), EuroParcs Noordwijkse Duinen ("Check-out Accommodaties: uitchecken
   vóór 10.00 uur"), In de Boogerd ("Vertrek op vrijdag is uiterlijk om 10.00 uur", na de midweek), De Roerdomp
   ("De slaapzalen moeten om 10.00u al leeg zijn") en Okkernoot (seizoen "20 februari – 28 februari" en open hele
   jaar; de site zegt "Uitchecktijd: voor 11.00u", het voorstel om vertrek tot 11:00 te zetten klopt).
6. **Niet zeker (8).** Scholtemeijer (de zin staat bij midweek en weekend), Aan de Wijde Aa (huurvoorwaarden),
   Austerlitz (zaterdagregel in de zomervakantie), De Koornmolen (oude notitie "Aankomst Vertrek" zonder tijd; de
   nieuwe tekst gaat over bungalows), De Haeghehorst en De Paal (open hele jaar of seizoen: de nieuwe tekst noemt het
   niet), Midicamping van der Burgh (seizoen; zie hieronder) en Camperpark Amsterdam (mijn correctie).

Telt alleen wat onterecht is (groep 1, 3 en 4: 11 plekken), dan is het aandeel 5,6%: nog steeds boven de lat. Alle
voorstellen staan `pending` en veranderen niets zolang niemand ze goedkeurt; ik heb ze niet beslist (R61).

**Advies voor de inbox:**

| Voorstel | Plekken | Advies |
|---|---|---|
| Vertrekregel wissen, kampeertijd staat er | De Blauwe Lantaarn, Rollecate, De Hulsdonken, Lan-Mar, Oldendiever, Rousant, Heide-Hof, Bij de 3 Linden, Heumens Bos, De Vuurtoren, Betuwestrand (ook open hele jaar en seizoen) | afwijzen |
| Vertrekregel wissen, oude tijd van de huisjes | Wolfsven, Kustpark Egmond, Rabbit Hill | site nakijken; waarschijnlijk afwijzen en vertrek tot 12:00 met de hand |
| Wissen, oude regel uit een huur- of groepszin | Riva, De Wolfskuil, 't Schuttenbelt, EuroParcs Noordwijkse Duinen, In de Boogerd, De Roerdomp, Okkernoot (en vertrek tot 11:00 goedkeuren) | goedkeuren na een blik op de site |
| Niet zeker | Scholtemeijer, Aan de Wijde Aa, Austerlitz, De Koornmolen, De Haeghehorst, De Paal, Midicamping van der Burgh (seizoen wissen: afwijzen, de site noemt laag- en hoogseizoen) | site nakijken |

## Leesfouten die direct live stonden (rechtgezet)

Wijzigen valt buiten de herlees-rem: een nieuwe waarde gaat meteen live. Zes plekken kregen zo een waarde die de site
niet zegt. Een bezoeker zou bijvoorbeeld lezen dat Camperpark Amsterdam alleen van november tot maart open is. Ik heb
ze teruggezet met [`correcties.sql`](herlees-portie-3-2026-12-11/correcties.sql): elke update controleert dat het
citaat in de bewaarde tekst staat en dat de foute waarde er nog staat, elk veld kreeg een slot in `sources.beheer`
(R61), back-up in `private.herlees3_correcties_20261211`. Alle zes blijven gepubliceerd.

| Plek | Lezing parser 50 | Waarom fout | Nu |
|---|---|---|---|
| De Oase (Renesse), Siblu Lauwersoog | seizoen "29 augustus – 3 juli", "30 augustus – 3 juli" | uit "In het hoogseizoen (juli t/m eind augustus)" | 27 maart – 2 november (de waarde van vóór de lezing) |
| Camperpark Amsterdam | seizoen "1 november – 22 maart" | dat is de winterperiode zonder receptie; "Ook in de herfst en winter ben je welkom met je camper" | open hele jaar, geen seizoen |
| De Maiskolf (Dalfsen) | seizoen "april – 2 oktober" | "Camping open: 01 - April t/m 02 Oktober": de dag viel weg | 1 april – 2 oktober |
| Midicamping van der Burgh | open hele jaar | "Onze sanitairgebouwen zijn verwarmd en het hele jaar geopend" | niet het hele jaar (zoals vóór de lezing) |
| Bij Ons (Groesbeek) | vertrek tot 14:00, seizoen "16 april – 8 juli" | "Je kunt dan uitchecken om 14u ipv 11u" is laat vertrekken tegen betaling; het seizoen is alleen het eerste stuk laagseizoen | vertrek tot 11:00 met de oude bronzin, seizoen 16 april – 27 september ("LS = laagseizoen 16 april t/m 8 juli & 23 augustus t/m 27 september 2027") |

## Wat verder opviel

- **Toeslagen 77 keer anders** (buiten de lat). Bij 48 kwamen er regels bij (vaak "Bezoek" of "Extra persoon"); bij
  40 verdween een label, waarvan 10 keer de persoonstoeslag zonder "Per persoon" of "Extra persoon" ervoor in de plaats
  (bijvoorbeeld Alberthoeve: "Per persoon € 7" weg, alleen "Stroom € 0,55" over). Deze plekken hebben geen prijs, dus
  de persoonstoeslag staat niet bij een nachtprijs. Waarden vooraf in `private.herlees_20261211.price_extras`.
- **Seizoen 13 keer gewijzigd** (na de correcties; De Maiskolf en Bij Ons tellen mee); de meeste zijn een nieuw jaar
  (bijvoorbeeld "27 maart – 5 oktober" → "27 maart – 8 oktober"). Niet nagekeken: De Finne (3 april – 30 juni →
  2 april – 9 juli), Zeevangshoeve (6 maart – 25 oktober → 19 maart – 31 oktober) en het nieuwe seizoen van Het
  Hazenpad (1 april – 30 juni). Die horen in steekproef 4 (backlog 41).
- De opbrengst is vergelijkbaar met portie 2 (9,1% tegen 7,1% met een nieuw kernfeit), weer vooral door prijzen.

## Besluit en vervolg

- **Geen portie 4** tot de nieuwe taak hieronder af is. De 373 plekken die nog met parser 45 of ouder gelezen zijn,
  zouden bij dezelfde verhouding ongeveer 21 onterechte wis-voorstellen en 11 directe leesfouten geven.
- Nieuwe taak **63** (parser 51): (a) bij twee tijden op één pagina de tijd uit de zin met kampeerplaats, kampeerplek,
  camping of minicamping kiezen, met de vijf plekken van groep 1 als gouden test; (b) de drie zinnen van groep 3;
  (c) seizoen niet uit "juli t/m eind augustus", niet uit een winterperiode zonder receptie, en "01 - April"; (d) "het
  hele jaar geopend" alleen als het over de camping gaat; (e) "uitchecken om 14u ipv 11u" is laat vertrekken. Droge
  proef op alle `page_texts`; het uitrollen van `pipeline` doet de orchestrator.
- Groep 4 (de lezer mist een pagina) en de Landal-plekken zijn kleiner; die staan bij taak 63 als tweede punt.
- Back-ups `private.herlees_20261211` en `private.herlees3_correcties_20261211` mogen weg na 11 maart 2027.
