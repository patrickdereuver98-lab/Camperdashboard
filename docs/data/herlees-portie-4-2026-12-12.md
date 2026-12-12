# Herlees-portie 4 (12 december 2026)

> Bouwer 10:00 UTC, to-do T3, backlog 66 (sprintplan B1). Doel: 200 gepubliceerde plekken met een website die nog met
> parser 45 of ouder gelezen waren, opnieuw laten lezen met parser 51 (#324, pipeline 85; kampeertijd bij twee tijden
> op één pagina en de leesfouten van portie 3). Telling vooraf en achteraf; de herlees-rem bleef aan.
> Model: [portie 3](herlees-portie-3-2026-12-11.md).

## Uitgangspunt (live, 12 december 10:04 UTC)

- **2.507 gepubliceerde plekken**; met website zonder prijs **940**, zonder vertrekregel **748**. Met prijs 1.533,
  met vertrekregel 1.721.
- Gelezen met parser 45 of ouder (gepubliceerd, met website): 38 → 6, 43 → 91, 45 → 239, geen → 10.
- Stealth-wachtrij: 110 open (103 `herlezen`, 6 `kernfeit`, 1 `weinig`). De laatste lezing was van 11 december
  21:26 UTC: het uurrooster van de stealth-lezer startte sinds 21:20 geen run meer (GitHub start geplande runs bij
  openbare repositories vaak te laat of niet, zie de kop van `stealth-lezer.yml`).
- Triage Inbox: **537** voorstellen `pending`.

## Portie en back-up

- [`portie.sql`](herlees-portie-4-2026-12-12/portie.sql), live uitgevoerd om 10:05 UTC: **200 plekken**, 181 zonder
  prijs; alle 200 hadden een vertrekregel. Parser vooraf: 38 → 3, 43 → 56, 45 → 141 (`wachtrij` 60 die al open
  stonden, `portie` 140 nieuw).
- Niet gekozen: plekken uit portie 1 tot en met 3 en de 31 kandidaten die sinds 11 december met de hand zijn
  nagelopen of rechtgezet (wissingen, steekproef 4, correcties portie 3, taak 46 en 46b, T5), zodat een lezing hun
  werk niet overschrijft. Daarmee bleven er 315 kandidaten over; de 19 met prijs die meededen, hadden de oudste
  stealth-lezing.
- Stand vooraf in `private.herlees_20261212` (zelfde kolommen als portie 1 tot en met 3, RLS aan, geen rechten voor
  `anon` en `authenticated`, geen contactvelden). Herstel kan uit die tabel of uit `private.field_log`.
- Stealth-lezer met de hand gestart (`workflow_dispatch`, run 48961255996, 10:05 tot 11:01, alle acht lezers
  groen); die startte zelf run 48966278237 (11:01, groen).
- Telling: `node web/scripts/herlees-telling.mjs private.herlees_20261212`, per plek met `--per-plek`
  ([bron en uitkomst per plek](herlees-portie-4-2026-12-12/per-plek.md)). Nieuw in het script: het aantal
  voorstellen in de Triage Inbox voor de plekken van de portie, met de stopgrens van 60 zolang P22 open staat; zolang
  de portie niet uitgelezen is, geeft het script geen oordeel (behalve als de grens al overschreden is).

## Uitkomst

Telling op 12 december om 11:10 UTC: **190 van de 200 gelezen**, 0 met een fout afgesloten. De 10 open plekken
hadden een fout bij de eerste poging (7 keer "Startpagina niet te lezen (ook niet met stealth)") of zijn nog niet aan
de beurt geweest, en krijgen nog pogingen; hetzelfde commando geeft daarna de laatste stand.

| Uitkomst | Aantal | Van 190 gelezen |
|---|---|---|
| Plek met een nieuw kernfeit (ná de correcties hieronder) | 11 | 5,8% (vóór de correcties 16) |
| waarvan nieuwe prijs | 11 | onder andere De Kooise € 24, Terhorst € 21, Heetveld € 28, Den Inkel € 23, Molenzicht € 17 |
| waarvan nieuwe vertrekregel | 0 | alle 200 hadden er al een |
| Plek met een gewist kernfeit (of voorstel om te wissen) | **45** | **23,7%** (lat 3%: **niet gehaald**; portie 3: 14,6%) |
| Stil gewist kernfeit door de lezer | **0** | de herlees-rem maakte van elk wissen een voorstel |
| Gepubliceerd → concept | **0** | ook niet door de correcties |

| Veld | Gevuld | Gewijzigd | Gewist | Voorstel wissen | Voorstel wijzigen |
|---|---|---|---|---|---|
| `departure` | 0 | 0 | 0 | 36 | 1 |
| `checkout_until` | 0 | 0 | 0 | 0 | 3 |
| `price_eur` | 11 | 1 | 0 | 0 | 18 |
| `season` | 0 | 5 | 0 | 12 | 0 |
| `open_all_year` | 0 | 1 | 0 | 10 | 0 |
| `price_extras` (niet in de lat) | 14 | 62 | 0 | 12 | 0 |

**Nieuwe voorstellen in de Triage Inbox: 97** (36 vertrekregel wissen, 18 prijs wijzigen bij een plek met een slot op
de prijs, 12 toeslagen wissen, 12 seizoen en 10 open hele jaar wissen, 5 tijdnotitie, 3 vertrek-tot wijzigen, 1
vertrekregel wijzigen). Dat is boven de grens van 60: **geen portie 5 zolang P22 open staat.** De inbox staat nu op
651 (537 + 97 uit de portie + 17 uit de lezingen van de rest van de wachtrij in dezelfde runs).

Live na de portie (11:10 UTC): gepubliceerd met website zonder prijs **929** (was 940), zonder vertrekregel **748**
(gelijk). Met prijs 1.544 (was 1.533). Nog met parser 45 of ouder gelezen: 105 (was 346); met parser 51: 245.

## Waarom de lat niet gehaald is

Het wissen komt vooral van de **vertrekregel (36 van de 45 plekken)**. Bij portie 3 was de oorzaak meestal de parser
(twee tijden, een zin die hij niet las); parser 51 lost dat op. Nu is het vooral iets anders: **de nieuwe lezing
bevat de zin van de oude vertrekregel niet meer.** Ik heb voor elk van de 36 de oude tijdnotitie (stand vooraf in de
back-up) naast de bewaarde tekst van de nieuwe lezing gelegd (`private.page_texts`):

1. **De zin staat nog in de gelezen tekst (3).** Boerenbont, De Kiekduun en Hello Twello: parser 51 leest hem niet,
   of terecht niet (bij De Kiekduun staat "Aankomst vanaf 14.00 uur, vertrek voor 10.00 uur" tussen de regels voor de
   chalets). Nakijken.
2. **De zin staat niet in de gelezen tekst (33).** Bij 11 is de tekst korter dan 3.000 tekens (De Duinpan 467,
   Buitenhof 835, De Akker 1.260, De Halm 1.363, De Karnemelkplaats 1.632): de lezer haalde minder of andere pagina's
   dan bij de vorige lezing (De Karnemelkplaats: 2 pagina's tegen 3). Bij 6 is de bewaarde tekst afgekapt op de
   grens van `private.page_texts`, dus daar is het niet zeker. Wissen op grond van een lezing die de pagina met de
   zin niet heeft, is geen bewijs dat de tijd fout is.
3. **Steekproef met curl op de site (2 van 33).** De Akker: de startpagina zegt "Uitchecktijd: 11:00" bij de
   pipowagens, dus de oude regel kwam waarschijnlijk uit een huurzin en wissen is daar terecht. De Karnemelkplaats:
   de startpagina noemt geen vertrek; de oude zin ("Vertrektijd camping voor 11 uur") staat op een andere pagina.

De andere 9 plekken hebben een voorstel om het seizoen en open hele jaar te wissen (Bovensbos, De Eskamp, De Peel,
De Waterjuffer, De Geele Bosch, Het Zonnige Veld, Johan & Caroline, Elfbergen, Oranjezon; Leijland ook de
vertrekregel). Die heb ik niet een voor een nagekeken.

Alle voorstellen staan `pending` en veranderen niets zolang niemand ze goedkeurt; ik heb ze niet beslist (R61).

**Advies voor de inbox:** de 36 voorstellen om de vertrekregel te wissen niet in één keer goedkeuren. Bij 33 is er
geen tegenbewijs, alleen een lezing zonder de zin: nakijken op de site, en afwijzen als de oude zin er nog staat.
De Akker kan na een blik op de site worden goedgekeurd.

## Leesfouten die direct live stonden (rechtgezet)

Wijzigen valt buiten de herlees-rem: een nieuwe waarde gaat meteen live. Ik heb elke directe wijziging van een
kernfeit (16 prijzen, 8 seizoenen, 3 keer open hele jaar) naast de bewaarde tekst gelegd. Negen waarden klopten
niet; ik heb ze teruggezet met [`correcties.sql`](herlees-portie-4-2026-12-12/correcties.sql) (eerst een proefrun
met rollback): elke update controleert dat het citaat in de bewaarde tekst staat en dat de foute waarde er nog staat,
elk veld kreeg een slot in `sources.beheer` (R61), back-up in `private.herlees4_correcties_20261212`. Alle negen
blijven gepubliceerd.

| Plek | Lezing parser 51 | Waarom fout | Nu |
|---|---|---|---|
| Den Tiel (Merselo) | niet hele jaar open, seizoen 15 maart – 31 oktober | dat is de camping; "het camperveld, is het gehele jaar geopend" | hele jaar open, geen seizoen (zoals vóór de lezing) |
| Duinoord (Nes) | hele jaar open | "het park is gesloten van 1 november t/m 31 maart" | niet hele jaar open (zoals vóór de lezing) |
| Jan Klaassen Dromenland | seizoen 24 april – 3 mei | de meivakantie in het rooster van het pretpark | 3 april – 20 september (zoals vóór de lezing; niet zeker, uit hetzelfde rooster) |
| Erfgoed de Boemerang | seizoen 3 april – 1 oktober | dat is 2026; "De camping is in 2027 geopend van 2 april tot 1 oktober" | 2 april – 1 oktober |
| Waalstrand (Gendt) | seizoen 2 april – 23 april (was 3 – 24 april) | een periode van de verhuur; toeristische plaatsen 2027 "01-04 tot 22-04" en "vanaf 22-04 tot 01-10" | 1 april – 1 oktober |
| Elfbergen | prijs € 60 | nachtprijs van de blokhut voor 1 persoon | geen prijs (zoals vóór de lezing) |
| Simonehoeve (Volendam) | prijs € 7,50 | een check-in met poffertjes p.p.; "Overnachten op onze ruime camperparkeerplaats is gratis" | geen prijs (zoals vóór de lezing) |
| De Ikeleane | prijs € 66,53 | staat onder "Verblijfsduur Weekend" | geen prijs (zoals vóór de lezing) |
| Oranjezon (Veere) | prijs € 22 | alleen voor wie met auto of fiets komt en "in een klein tentje" slaapt | geen prijs (zoals vóór de lezing) |

Nagekeken en goed: de seizoenen van Polderland ("open van eind maart tot 1 oktober", op `camping.php`), 't Zwaluwnest,
Kraaijestein (was 1 april – 1 juli, de voorseizoenplaats) en Vorrelveen (afgeleid uit "Laagseizoen 2027 is: 26/3 …
29/8-1/10"); open hele jaar bij De Hane ("Camperplaatsen zijn het gehele jaar geopend!"); de prijzen van Heetveld,
Hoeve Heikant, De Kooise, Den Inkel, Terhorst en Molenzicht. Johan & Caroline (€ 20,25, "incl.
1 volwassene") en De Kijkvelder (€ 16,50 voor 1 persoon) zijn de laagste nachtprijs zoals het schema die vraagt.
**Nakijken:** De Beerte ging van € 19 naar € 23; de tabel 2027 noemt € 23 voor de kampeerplaats met 2 personen, en
een regel van € 20 zonder label. De Grienduil (€ 28,50) noemt ook € 21 in dezelfde rij, mogelijk een tentplaats. De Meulinge (€ 31,50) en De Eskamp (€ 17) staan niet in de bewaarde tekst.

## Besluit en vervolg

- **Geen portie 5**: 97 nieuwe voorstellen (grens 60, P22 open) en de lat niet gehaald. Nog 105 plekken met parser
  45 of ouder.
- Nieuwe taak **82** in de backlog: een lezing die de pagina met de oude vertrekzin niet heeft, mag geen voorstel om
  de vertrekregel te wissen maken (bijvoorbeeld: de pipeline onthoudt de URL van de bronzin en wist alleen als die
  pagina opnieuw gelezen is en de zin er niet meer staat). Met deze 36 plekken als droge proef; het uitrollen van
  `pipeline` doet de orchestrator.
- Back-ups `private.herlees_20261212` en `private.herlees4_correcties_20261212` mogen weg na 12 maart 2027.
