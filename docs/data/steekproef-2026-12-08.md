# Tweede steekproef van 30 plekken (D.1), 8 december 2026

Doel uit [`LANCERING.md`](../LANCERING.md) D.1 en de [review van 16 november](../review-2026-11-16.md) §4.4: klopt de
vertrekregel die we tonen met de eigen website van de plek? Lat: **vaste vertrekregel ≥ 90% juist** en **Zonder
vertrektijd 100% juist**.

## Opzet

- **Populatie**: gepubliceerde plekken met een getoonde vertrekregel (`departure` gevuld, `departure_check` niet
  `afgewezen`) en een website: 1.662 met een vaste tijd en 47 op Zonder vertrektijd (39 `vrij`, 8 `per24`; geen van de
  8 `per24` viel in de trekking). 4 plekken met een vertrekregel hebben geen website en vallen buiten de
  populatie.
- **Trekking**: twee lagen, 20 uit "vast" en 10 uit "vrij/per 24 uur", volgorde `md5(id || 'steekproef-2026-12-08')`.
  De 60 plekken uit de eerste steekproef zijn uitgesloten. Herhaalbaar met
  `node web/scripts/steekproef.mjs trek --zaad steekproef-2026-12-08 --sluit-uit docs/data/review-2026-11-16/steekproef-vast.json,docs/data/review-2026-11-16/steekproef-vrij.json,docs/data/review-2026-11-16/steekproef-leeg.json`
  (geeft dezelfde 30, nagekeken).
- **Lezen**: alleen de eigen site (en een doorverwijzing naar de groepssite van dezelfde plek), `robots.txt` gevolgd,
  minstens 5 seconden per host (10 waar `crawl-delay` dat vroeg), hoogstens 8 pagina's per plek, geen captcha omzeild.
  Twee helpers lazen elk 15 plekken; beide fouten en één twijfel zijn daarna zelf op de site nagekeken.
- **Oordeel**: *juist* = de kampeer- of camperpagina noemt dezelfde tijd (bij Zonder vertrektijd: de site zegt dat er
  geen vaste vertrektijd is en noemt nergens toch een tijd); *fout* = een andere tijd voor de kampeer- of camperplaats;
  *twijfel* telt niet mee in de noemer en staat hieronder bij naam.
- **Bestanden**: [`steekproef.json`](steekproef-2026-12-08/steekproef.json) (de trekking met onze waarden en bronzin),
  [`uitkomst.json`](steekproef-2026-12-08/uitkomst.json) (per plek citaat en URL),
  [`correcties.sql`](steekproef-2026-12-08/correcties.sql) (wat live is rechtgezet). Telling:
  `node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-08/steekproef.json docs/data/steekproef-2026-12-08/uitkomst.json`.

## Uitkomst

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 17 | 2 | 0 | 0 | 1 | 89% | 69% tot 97% |
| Zonder vertrektijd | 6 | 0 | 4 | 0 | 0 | 100% (6 van 6) | 61% tot 100% |
| **Totaal** | 23 | 2 | 4 | 0 | 1 | 92% | 75% tot 98% |

**Vaste vertrektijd: 89%, net onder de lat.** De eerste steekproef gaf in dezelfde laag 78% (14 van 18). Met 19
beoordeelde plekken is het interval breed (69 tot 97%): de 90% is niet aangetoond en ook niet weerlegd.

**Zonder vertrektijd: geen fout, maar vier keer twijfel.** Strikt gelezen is de lat van 100% dus niet gehaald. In de
eerste steekproef waren er 5 fouten op 18; nu 0 op 10.

### Fouten (beide live rechtgezet)

| Plek | Wij toonden | De site zegt (kampeerpagina) | Oorzaak |
|---|---|---|---|
| Camping Bovenste Bos, Epen | vertrek 11:00 | "U bent welkom vanaf 13.00 uur en bij vertrek dient de plek voor 12.00 uur vrij te zijn." ([kampeerboomgaard](https://bovenstebos.nl/kampeerboomgaard/)) | 11:00 is de tijd van het landhuis (B&B) |
| De Kan Hoeve, Oudega | vertrek 10:00 | "Bij vertrek dient u de kampeerplaats om 11.30 uur weer schoon op te leveren." ([minicamping](https://kanhoeve.nl/minicamping-friesland)) | 10:00 is de tijd van de appartementen en vakantiehuisjes |

### Twijfel (niet gewijzigd)

| Plek | Wij tonen | Waarom twijfel |
|---|---|---|
| Camperplaats De Ruitenborgh, Dalfsen | Geen vaste vertrektijd | "Wij hanteren geen aankomst- en vertrektijden. […] Als u na 12.00 uur uitcheckt komt er € 7,50 bij. Na 18.00 uur wordt er een extra overnachting gerekend." Vrij klopt volgens de eigen woorden, maar de toeslag na 12:00 hoort erbij. |
| An de bèke, Beekbergen | Geen vaste vertrektijd | Normaal geen vaste tijden; op drukke weekenden (Pasen, Hemelvaart, Pinksteren) kan men vragen vóór 12.00 uur te vertrekken. |
| Camperpark Kostverloren, Nunspeet | Geen vaste vertrektijd | Enige grond is "kunt komen en gaan wanneer u wilt"; nergens een vertrektijd. Leest als vrij, maar zegt het niet met zoveel woorden. |
| Landgoed Jonker, Grootegast | Geen vaste vertrektijd | Enige grond is "geen gezette in- en uitrijtijden waardoor u kunt komen en gaan wanneer u dat wilt"; nergens een vertrektijd. |

### Niet leesbaar

Camperpark De Bloesem, Borssele: `https` geeft geen verbinding, `http` een captcha van de host (ook voor
`robots.txt`). Niet omzeild. Of de plek open is, is onbekend.

### Aankomst (bijvangst)

14 juist, 2 fout, 4 ontbreekt bij ons, 9 keer zegt de site niets en 1 site was niet leesbaar. De twee fouten zijn hetzelfde patroon als bij vertrek en live rechtgezet: De Zwinhoeve (wij 15:30, camperplaats
"Vanaf 13.00u"; 15:30 is chalets en lodges) en De Posthoorn (wij 15:00, kort kamperen "Inchecken vanaf 13:00 uur";
15:00 is verhuur). Ontbreekt bij ons: Bovenste Bos (nu ingevuld), Nijkerk aan Zee (11:00), Hoeve de Schaaf (13:00
comfort, 15:00 luxe) en An de bèke (alleen het verzoek op drukke weekenden).

### Overig gezien

- Geen enkele plek is gesloten of opgeheven. Hancate (tot 15 maart 2027), El Campino (1 april tot 1 november) en
  Oan'e Poel (tot 1 oktober) zijn nu buiten het seizoen.
- `hetstammeland.nl/page7.html` (ons websiteveld) geeft 404; de site zelf werkt.
- Kostverloren: het domein stuurt door naar een camperpark met 43 plekken; onze soort "camping" is achterhaald.
- Nuances bij juist: De Jutberg heeft 11:00 voor comfortplaatsen met eigen sanitair en 12:00 voor de rest (wij tonen
  12:00); Cupido heeft de vaste tijd alleen in het hoogseizoen; De Posthoorn staat op een tarievenpagina van 2022.

## Wat we leren

1. **Het patroon van november is nog niet weg**: alle vier de foute tijden (twee vertrek, twee aankomst) zijn de tijd
   van huuraccommodatie (B&B, appartement, chalet) terwijl de kampeerpagina een andere tijd noemt. De lezer neemt de
   eerste bruikbare zin. Verbetering: bij twee tijden op één site de zin met een kampeer- of camperwoord laten winnen
   boven een zin met een verhuurwoord, met de vier plekken hierboven als gouden voorbeelden (backlog).
2. **Zonder vertrektijd is veel beter dan in november** (0 fouten tegen 5 van 18), sinds de handmatige ronde van
   november (22 bevestigd) en de regel dat wissen een voorstel wordt.
3. **Een toeslag na een tijdstip is een vertrekregel met prijs** (De Ruitenborgh). Daar is nu geen veld voor; het hoort
   bij het besluit over R16/P8.
4. Met 20 en 10 plekken blijven de intervallen breed. Voor een uitspraak over ≥ 90% met een ondergrens boven 80% zijn
   ±60 plekken per laag nodig; maandelijks herhalen met `steekproef.mjs` (nieuw zaad, eerdere slugs uitsluiten) stapelt
   dat op.

## Live gewijzigd (8 december, 22:15 UTC)

Vier plekken, back-up eerst in `private.d1_steekproef_20261208`, velden in `sources.beheer` zodat een volgende scrape
ze niet stil terugzet (een afwijking wordt een voorstel in de inbox). Bij de eerste twee staan `departure`,
`checkout_until`, `checkin_from` en `times_note` in `sources.beheer` en is de vertrekregel bevestigd door beheer; bij
de laatste twee alleen `checkin_from`. Terugzetten: per id de oudste rij in de back-up.

| Plek | Veld | Was | Nu |
|---|---|---|---|
| camping-bovenste-bos-epen | vertrek, aankomst, bronzin | 11:00, leeg | 12:00, 13:00, citaat kampeerboomgaard; bevestigd door beheer |
| de-kan-hoeve-oudega | vertrek, aankomst, bronzin | 10:00, 13:30 | 11:30, 13:30 (ongewijzigd), citaat minicamping; bevestigd door beheer |
| de-zwinhoeve-retranchement | aankomst | 15:30 | 13:00 |
| camping-de-posthoorn-rucphen | aankomst | 15:00 | 13:00 |
