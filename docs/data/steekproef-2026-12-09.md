# Derde steekproef van 30 plekken (D.1), 9 december 2026

Doel uit [`LANCERING.md`](../LANCERING.md) D.1: klopt de vertrekregel die we tonen met de eigen website van de plek?
Lat: **vaste vertrekregel ≥ 90% juist** en **Zonder vertrektijd 100% juist**. Vorige rondes:
[16 november](../review-2026-11-16.md) en [8 december](steekproef-2026-12-08.md).

## Opzet

- **Populatie** (9 december, 05:10 UTC): gepubliceerde plekken met een getoonde vertrekregel (`departure` gevuld,
  `departure_check` niet `afgewezen`) en een website: 1.662 met een vaste tijd en 47 op Zonder vertrektijd (39 `vrij`,
  8 `per24`). 4 plekken met een vertrekregel hebben geen website en vallen erbuiten.
- **Trekking**: 20 uit "vast" en 10 uit "vrij/per 24 uur", volgorde `md5(id || 'steekproef-2026-12-09')`. De 90
  plekken uit de vorige twee rondes zijn uitgesloten. Herhaalbaar met
  `node web/scripts/steekproef.mjs trek --zaad steekproef-2026-12-09 --sluit-uit docs/data/review-2026-11-16/steekproef-vast.json,docs/data/review-2026-11-16/steekproef-vrij.json,docs/data/review-2026-11-16/steekproef-leeg.json,docs/data/steekproef-2026-12-08/steekproef.json`.
- **Lezen**: alleen de eigen site (en een doorverwijzing naar de site van hetzelfde bedrijf), `robots.txt` gevolgd,
  minstens 5 seconden per host (11 waar `crawl-delay` dat vroeg), hoogstens 8 pagina's per plek, geen captcha of
  blokkade omzeild. Twee helpers lazen elk 15 plekken; de twijfel en beide afwijkende aankomsttijden zijn daarna zelf
  op de site nagekeken.
- **Oordeel**: zoals op 8 december. *Juist* = de kampeer- of camperpagina noemt dezelfde tijd (bij Zonder vertrektijd:
  de site zegt dat er geen vaste vertrektijd is en noemt nergens toch een tijd voor de camperplaats); *fout* = een
  andere tijd voor de kampeer- of camperplaats; *twijfel* telt niet in de noemer en staat hieronder bij naam.
- **Bestanden**: [`steekproef.json`](steekproef-2026-12-09/steekproef.json) (trekking met onze waarden en bronzin),
  [`uitkomst.json`](steekproef-2026-12-09/uitkomst.json) (per plek citaat en URL),
  [`correcties-steekproef3.sql`](steekproef-2026-12-09/correcties-steekproef3.sql) (wat live is rechtgezet). Het
  bestand `correcties.sql` in dezelfde map hoort bij de droge proef van parser 49, niet bij deze ronde.

**Wat deze ronde meet:** de live data, niet parser 49 alleen. Van de 30 waarden kwamen er 9 uit parser 43, 9 uit
parser 45 en 12 uit parser 47; bij 21 heeft beheer eerder een veld bewerkt. Parser 49 heeft nog geen van deze plekken opnieuw
gelezen (de herlees-portie is backlog-taak 19).

## Uitkomst

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-09/steekproef.json docs/data/steekproef-2026-12-09/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 17 | 0 | 1 | 1 | 1 | 100% | 82% tot 100% |
| Zonder vertrektijd | 9 | 0 | 1 | 0 | 0 | 100% | 70% tot 100% |
| **Totaal** | 26 | 0 | 2 | 1 | 1 | 100% | 87% tot 100% |

**Rondes 2 en 3 samen** (beide na de handmatige ronde van november, 60 plekken; de telling telt elke plek één keer):

`node web/scripts/steekproef.mjs telling docs/data/steekproef-2026-12-08/steekproef.json,docs/data/steekproef-2026-12-09/steekproef.json docs/data/steekproef-2026-12-08/uitkomst.json docs/data/steekproef-2026-12-09/uitkomst.json`

| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |
|---|---|---|---|---|---|---|---|
| Vaste vertrektijd | 34 | 2 | 1 | 1 | 2 | 94% | 82% tot 98% |
| Zonder vertrektijd | 15 | 0 | 5 | 0 | 0 | 100% | 80% tot 100% |
| **Totaal** | 49 | 2 | 6 | 1 | 2 | 96% | 87% tot 99% |

**Vaste vertrektijd: 94% over twee rondes, de lat van 90% is gehaald maar niet met zekerheid aangetoond.** Het
interval loopt van 82 tot 98%; voor een ondergrens boven 90% zijn rond 100 beoordeelde plekken in deze laag nodig.
Deze ronde alleen: 17 van 17, maar de twijfel hieronder (Bruinsbergen) is hetzelfde patroon als de fouten van 8
december.

**Zonder vertrektijd: 0 fout in beide rondes (15 van 15), wel 5 keer twijfel.** Strikt gelezen is de lat van 100%
daarmee niet aangetoond: twijfel is geen bewijs dat het klopt.

### Twijfel

| Plek | Wij toonden | Wat de site zegt | Wat er gebeurd is |
|---|---|---|---|
| Camping Bruinsbergen, Escharen | vertrek vóór 10:30 | "Vertrek uiterlijk om 10:30 uur" staat alleen op de pagina [Stacaravans / chalets](https://bruinsbergen.nl/stacaravans-chalets/). De pagina [Toeristisch veld](https://bruinsbergen.nl/toeristisch-veld/) ("Overnachting met caravan/tent/camper") noemt geen tijd | Live leeggemaakt: de tijd is van de huurverblijven, voor de kampeerplaats is hij onbekend. Bronzin uit parser 43 |
| De Kloostermuur, Noorbeek | Geen vaste vertrektijd | Alleen een gastenrecensie op de eigen homepage: "Je mag je plek zelf kiezen en er zijn geen aankomst/vertrektijden." Geen tekst van de plek zelf, geen tijd | Niet gewijzigd; er is geen tegenspraak |

### Site zegt niets en niet leesbaar

- **De Kiekduun, Buren** (wij: vertrek vóór 10:00, aankomst 14:00): home, stroomplaats, comfortplaats, trekkersveld,
  FAQ, info, prijslijst en de RECRON-pdf noemen geen tijd. Onze bronzin "Aankomst vanaf 14.00 uur, vertrek voor 10.00
  uur" (parser 43) is niet meer op de leesbare site te vinden; mogelijk staat hij in het boekingssysteem. Niet
  gewijzigd: er is geen tegenspraak, alleen geen bevestiging.
- **Camperplaats Maastricht** (papillonmaastricht.com): geen verbinding over `https`, `www` of `http`; ook
  `robots.txt` niet leesbaar. Geen captcha gezien. Of de plek open is, is onbekend.

### Aankomst (bijvangst)

22 juist, 2 fout, 2 ontbreekt bij ons, 1 twijfel, 2 keer zegt de site niets en 1 site was niet leesbaar. De twee
fouten zijn live rechtgezet:

| Plek | Wij toonden | De site zegt | Nu |
|---|---|---|---|
| Molecaten Park Kuierpad, Wezuperbrug | aankomst vanaf 16:00 | "Op de dag van aankomst ben je vanaf 16:00 uur van harte welkom in je huuraccommodatie en vanaf 13:00 uur op je kampeerplaats." ([praktische info](https://www.molecaten.nl/kuierpad/praktische-info)) | 13:00 |
| Camping Halfweg, Wisch | aankomst vanaf 13:00 (vertrek: geen vaste tijd) | Camperpagina: "Voor onze camperplekken gelden geen aankomst en vertrektijden." ([camperplek](http://www.campinghalfweg.nl/nl/Kamperen/Camperplek/)); "Aankomst na 13.00uur en vertrek voor 12.00uur" staat op de [tarievenpagina](http://www.campinghalfweg.nl/nl/Tarieven/) bij de staanplaatsen | leeg; bronzin alleen de camperzin |

Ontbreekt bij ons, niet ingevuld: Boerenhof (camperplaats "vanaf 12 uur 's middags tot de volgende dag 12 uur",
standplaats "vanaf 15.00u": twee tijden, dus geen eenduidige aankomst) en De Balloohoeve ("overnachting van 12:00 tot
11:00", een tariefomschrijving en geen incheckregel).

### Overig gezien

- Geen plek is gesloten of opgeheven. Zes zijn nu buiten het seizoen (Barsbeker, Evensterk, Leudal, Kasteel Bie de
  Buren, De Kleine Stroet, Emmeloord).
- Websiteveld verhuisd maar werkend: `halfweg.net` stuurt door naar `campinghalfweg.nl`; `www.anemoone.nl` geeft geen
  verbinding, `anemoone.nl` wel.
- Nuances bij juist: De Hulsdonken laat tussen 12:00 en 13:00 niemand aankomen; Buytengewoon (per 24 uur) heeft een
  venster van 8:00 tot 21:00 voor aankomst en vertrek; 't Katreel en De Kleine Stroet rekenen een toeslag voor later
  vertrekken.

## Wat we leren

1. **Het verhuurpatroon is er nog, nu als twijfel en bij aankomst.** Alle drie de rechtgezette waarden zijn de tijd van
   huurverblijven of gewone staanplaatsen terwijl de camper- of kampeerpagina iets anders zegt of niets. Alle drie
   komen uit parsers van vóór parser 48 (43, 45 en 47). Parser 49 laat een kampeerzin winnen van een verhuurzin; of hij
   ook een verhuurtijd laat liggen als de kampeerpagina geen tijd noemt (Bruinsbergen), is met deze ronde niet getest.
   De herlees-portie (taak 19) laat dat zien.
2. **Vaste vertrektijd: 94% over 60 plekken.** De lat is gehaald, maar het interval begint bij 82%. Doorgaan met
   rondes van 30 (nieuw zaad, eerdere slugs uitsluiten) en ze optellen met de telling over meerdere trekkingen.
3. **Zonder vertrektijd heeft geen fouten meer**, wel vage bronnen (een recensie, "kom en ga wanneer u wilt"). Een
   regel voor wat als bewijs telt, hoort bij het besluit over R16/P8.

## Live gewijzigd (9 december)

Drie plekken, back-up eerst in `private.d1_steekproef_20261209` (3 rijen), velden in `sources.beheer` zodat een
volgende scrape ze niet stil terugzet (een afwijking wordt een voorstel in de inbox). Terugzetten: per id de rij uit
de back-up.

| Plek | Veld | Was | Nu |
|---|---|---|---|
| camping-bruinsbergen-escharen | vertrekregel, vertrektijd, bronzin | vast, 10:30, "Vertrek uiterlijk om 10:30 uur" | leeg (onbekend) |
| molecaten-park-kuierpad-wezuperbrug | aankomst | 16:00 | 13:00 |
| camping-halfweg-wisch | aankomst, bronzin | 13:00, camperzin plus staanplaatszin | leeg, alleen de camperzin |
