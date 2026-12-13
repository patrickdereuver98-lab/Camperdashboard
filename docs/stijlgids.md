# VrijStaan stijlgids

> De ontwerpregels voor elke pagina en elk component. Bij twijfel gaat deze gids voor; de UI/UX Design Brief
> (`docs/specs/04-ui-ux-brief.md`) beschrijft wat er op welk scherm staat, deze gids hoe het eruitziet en beweegt.
> Opgesteld 12 oktober 2026 na feedback van de eigenaar ("te groot, te AI, te kinderlijk; de kleuren zijn goed"),
> met als bronnen de skills design-taste-frontend, minimalist-ui, high-end-visual-design en redesign (taste-skill),
> ui-ux-pro-max, Vercel react-best-practices en de Vercel Web Interface Guidelines. Alles daaruit is vertaald naar
> VrijStaan: een rustige, betrouwbare gids voor camperaars van 40+, op een telefoon, onderweg.

## 1. Richting in één zin

Een professionele, rustige reisgids: veel informatie in één oogopslag, niets dat schreeuwt, alles klopt tot op de
pixel. Denk aan een goed gemaakte kaart of reisgids, niet aan een speelse app.

**Ontwerpknoppen** (uit design-taste-frontend, 1–10):

| Knop | Stand | Betekenis voor ons |
|---|---|---|
| Variatie in layout | 4 | Rustig en voorspelbaar; links uitgelijnd, geen schuine of overlappende blokken |
| Beweging | 4 | Vloeiend en kort, alleen als reactie of bij het verschijnen van content |
| Dichtheid | 6 | Een gids, geen folder: compact, maar met lucht tussen groepen |

## 2. Wat we nooit doen (AI-kenmerken)

- Geen Fraunces of andere "zachte" sierletters; geen serif-koppen. Eén lettertype voor alles.
- Geen grote gekleurde vlakken als achtergrond van secties, geen verlopen (gradients) als decoratie.
- Geen dikke randen (2 px) om knoppen en velden; altijd 1 px of alleen een schaduw.
- Geen bubbelige hoeken (24–28 px) op kaarten; zie de hoekschaal hieronder.
- Geen gevulde gekleurde icoonblokjes naast elk gegeven; iconen zijn lijnen, kleur alleen als het iets betekent.
- Geen kopjes in hoofdletters, geen labels boven elke kop, geen "→" in knoppen, geen middenpunten.
- Geen getekende landschappen als vervanging van een foto op kaarten; een rustige lege staat is professioneler.
- Geen `transition: all`, geen `linear` of standaard `ease-in-out`; geen bewegingen die niet uit zichzelf stoppen.
- Geen tekst onder 14 px, geen tikdoel onder 44 px (onze doelgroep gaat voor).

## 3. Kleur

De kleuren staan vast en zijn goedgekeurd: zandpapier, bosgroen, avondzon, meerblauw (zie `globals.css`).
Op 8 november 2026 is alleen het bosgroen dieper gemaakt (`#1F4E37`, was `#2D5A43`; besluit eigenaar).
Een geler zandpapier en een fellere avondzon zijn geprobeerd en afgewezen: de achtergrond las als beige en paste
minder bij foto's en een rustig naslagwerk.
Spelregels:

- **Eén accent per scherm.** Bosgroen is de hoofdkleur (knoppen, links, "aanwezig"). Avondzon alleen voor de
  hoofdactie op de startpagina ("Plekken bij mij in de buurt") en de geselecteerde plek op de kaart. Meerblauw alleen
  voor water en uitslapers.
- **Kaartstippen** hebben de kleur van de vertrekregel (bosgroen, meerblauw, donkergrijs); onbekend is een holle grijze
  ring. Gratis heeft geen eigen stipkleur (besluit 29 oktober 2026).
- **Jouw locatie** op de kaart: wit midden, meerblauwe rand van 4 px en een lichte ring, als laag onder groepen en
  stippen (kaartronde 30 november 2026). Nooit een gevulde meerblauwe stip: dat is een uitslaper.
- **Kaartgroepen** (clusters) zijn bosgroen met een wit getal en groeien in drie stappen mee met het aantal plekken:
  < 10, 10–49 en ≥ 50 (16, 21, 27 px), van licht naar donker bosgroen (`clusterColors` in `src/lib/map-data.ts`, wit
  getal ≥ 4,5:1). Geen avondzon: die is voor de geselecteerde plek. Een tik zoomt in tot de groep uiteenvalt.
- **Kleur is betekenis.** Een groene badge betekent "geen vaste vertrektijd", niet "mooi". Grote vlakken zijn
  zandpapier of wit (`surface`); getinte vlakken (`forest-tint`) alleen klein (badge, chip).
- **Wat géén eigen kleur heeft** (review R53, 7 november 2026): "Alle plekken" is neutraal (`Sign tone="neutral"`,
  aantal in `ink`); afstand is `ink-2`; het label "Gratis" op een foto is `surface` met `ink`; de teller van Mijn reis,
  de sorteerstip en de mededelingsbalk zijn bosgroen (actie), niet avondzon. Een bewaard hartje is bosgroen, nooit
  rood: rood (`alert`) is alleen voor fouten, "dicht" en "niet aanwezig".
- **Tekst**: `ink` voor koppen en waarden, `ink-2` voor lopende tekst, `muted` voor bijzaken. Nooit zuiver zwart.
- Contrast minstens 4,5:1 in licht en donker; elke combinatie die nieuw is, eerst meten.

## 4. Typografie

**Lettertype: Geist** (variabel, zelf gehost via `next/font`), voor koppen, tekst, knoppen en cijfers. Strak,
neutraal en goed leesbaar op kleine schermen; vervangt Fraunces + Inter.

| Rol | Telefoon | Vanaf `sm` | Gewicht | Klasse |
|---|---|---|---|---|
| Paginakop (h1) | 24 px | 36 px | 600 | `text-h1` |
| Sectiekop (h2) | 18 px | 22 px | 600 | `text-h2` |
| Kaarttitel (h3) | 16 px | 18 px | 600 | `text-h3` |
| Tekst | 16 px | 17 px | 400 | regelafstand 1,55, max. ±65 tekens breed |
| Klein | 14 px | 14 px | 400/500 | minimum voor alle tekst |
| Prijzen en aantallen | | | 600 | `tabular-nums` |

- Koppen krijgen altijd `text-h1`, `text-h2` of `text-h3` (tokens `--text-h1` enz. in `globals.css`, review R50),
  samen met `font-display`; nooit een losse maat als `text-3xl sm:text-4xl` of `text-[1.625rem]`. Een kop die
  kleiner moet ogen (titel in een kaart of pop-up) neemt de lagere stap, bijvoorbeeld een `h2` met `text-h3`.
- Alleen deze stappen: 16/17 px voor tekst en bediening (knoppen, chips, tabs), 14 px (`text-sm`) voor bijzaken
  (toelichting, fotobron, aantallen in een badge). Geen tussenmaten als 15 px, geen `text-xs`.
- **Eén uitzondering onder 14 px:** de kaartbronvermelding van MapLibre (© OpenStreetMap e.d.) is 12 px. Het is een
  verplichte vermelding van derden in een uitklapbaar knopje op de kaart; dezelfde vermelding staat op 14 px in de
  footer. De fotobronvermelding is gewoon 14 px. De test `web/e2e/a11y.spec.ts` bewaakt dit.
- Hiërarchie maak je met gewicht en kleur, niet met steeds grotere letters.
- Koppen in zinsvorm ("Over deze plek"), nooit in hoofdletters.
- `…` in plaats van `...`; laadteksten eindigen op `…` ("Bezig…").

## 5. Ruimte en maat

- Raster van 4 px. Binnen een kaart 12–16 px, tussen kaarten 10–12 px, tussen secties 32 px (telefoon) en 48 px
  (groter scherm). Geen enorme witruimte: dit is een gids.
- Zijmarge telefoon 12–16 px. Tekstblokken maximaal `max-w-prose`.
- Header 56 px op de telefoon. Tikdoelen minstens 44 × 44 px, op elk scherm (ook op de computer); visueel mag een knop
  kleiner ogen zolang het tikvlak klopt. Middelen: `h-11`/`min-h-11`, een link met `-my-3 py-3` (rand die de regel niet
  ophoogt), of een onzichtbaar vlak (`::after` met `inset: -10px`). Kaartpunten krijgen een onzichtbare cirkellaag van
  22 px straal (`points-hit`, `clusters-hit` in `place-map.tsx`); de zichtbare punten blijven klein.
- Uitzondering: links midden in een zin (WCAG noemt dat "inline").

## 6. Hoeken (één schaal, overal)

Besluit eigenaar 30 oktober 2026 ("anti-AI-slop"): maximaal 8 px. Nieuwe en herziene onderdelen volgen deze schaal;
oudere blokken met 12 of 16 px gaan mee bij hun volgende ronde (zie `docs/specs/README.md`, punt 75).

| Element | Hoek |
|---|---|
| Kaarten, blokken, rasters, plekrij | 8 px (`rounded-lg`) |
| Knoppen, invoervelden, chips (`Chip`), "?"-knop | 6 px (`rounded-md`) |
| Score en kleine labels | 2–6 px (`rounded-sm` of `rounded-md`) |
| Sheets | 16 px (`rounded-2xl`), alleen aan de bovenkant |
| Rond (`rounded-full`) | alleen kleine pictogramknoppen (hartje) en stipjes |

## 7. Diepte en schaduw

Besluit eigenaar 30 oktober 2026: randen in plaats van zachte schaduwen. Kaarten, rasters en balken hebben een
1 px rand (`border-line`); actief = `border-forest`, hover = iets donkerdere rand. Een raster met cellen is één blok
met haarlijnen ertussen (`gap-px` op `bg-line`), geen losse tegels. Schaduw alleen nog voor wat echt boven de pagina
zweeft (sheets, toast, kaartpop-up) en voor een knop op een foto. Sinds ronde 2 (1 november 2026) gebruiken de
plekpagina, de zoekpagina en Dichtbij geen `shadow-low` of `shadow-raised` meer; sinds ronde 3 (7 november 2026,
review R50) ook de start, Doe mee, Mijn reis (met statistieken en samen plannen) en de tabel op de landingspagina's
niet. Daar is ook `rounded-xl`/`rounded-2xl` en de rand van 2 px weg. Sinds de opruimronde van 3 december 2026
bestaan `shadow-low`, `shadow-raised`, `.lift` en `.grain` niet meer (nergens meer gebruikt). De tokens:

| Token | Gebruik |
|---|---|
| `shadow-float` | Sheets, zoekkaart, toast |
| `shadow-lift` | Een knop op een foto |

Een kaart bestaat alleen als hij iets groepeert; losse informatie staat op de achtergrond met witruimte of een
scheidingslijn (`divide-y`). Geen kaart in een kaart in een kaart.

## 8. Iconen

- Lijniconen van 1,75 px, in `ink-2` of `forest`. Eén set, één lijndikte.
- Voorzieningen: icoon zonder gevuld blok. Aanwezig = bosgroen icoon op een heel lichte groene ondergrond;
  niet aanwezig = grijs icoon met een rode streep; onbekend = lichtgrijs icoon op zand. In tekst voor bezoekers heet
  onbekend "zandkleur", zoals in de legenda (backlog 92).
- Geen emoji. Icoon-knoppen hebben altijd een `aria-label`.

## 9. Beweging

| Soort | Duur | Curve |
|---|---|---|
| Hover, druk, kleur | 150–200 ms | `--ease-out` = `cubic-bezier(0.16, 1, 0.3, 1)` |
| Openen (sheet, uitklappen) | 220–280 ms | `--ease-out`; sluiten iets sneller |
| Content verschijnt (lijsten, secties) | 280–360 ms, 40 ms vertraging per item, max. 8 items | `--ease-out` |
| Pagina-overgang (foto morpht) | ±380 ms | `cubic-bezier(0.2, 0, 0, 1)` |

- Alleen `transform` en `opacity` animeren. Nooit `top`, `width`, `height` of `transition: all`.
- Kaarten: bij hover alleen een iets donkerdere rand; geen sprong, geen schaduw.
- Knoppen: bij indrukken `scale(0.98)`.
- `prefers-reduced-motion`: alles direct in eindstand.

## 10. Componenten

- **Chip** (`src/components/chip.tsx`, review R49): één vorm voor elke aan/uit-keuze (snelle filters, filtersheet,
  Dichtbij, categorie bij uitgaven). Uit = 1 px `border-line` op `surface`, tekst `ink`; aan = vol bosgroen met
  `on-forest` en een vinkje achteraan. Altijd `aria-pressed`. Geen getinte tussenvorm en geen chip met een eigen
  kleur: een chip die uit staat, mag er nooit aan uitzien. In een raster `wide` (vult de cel, tekst links).
  De verwijderbare chips met actieve filters op Zoeken hebben de aan-vorm met een kruisje.
- **Logo** (set van 26 november 2026 in `public/merk/`, README 154): in de kop en de voet het liggende logo, dus het
  beeldmerk (`BrandMark` in `icons.tsx`: camper, den, heuvel en klokzon; kop 51 px, voet 77 px breed) met daarnaast
  het woordmerk VrijStaan in Geist. In de voet staat de ondertitel "Camperplaatsengids van Nederland" eronder in
  gewone letters van 14 px (de kapitalen uit de set zijn kleiner dan de huisregel); in de kop niet (te smal). Het beeldmerk volgt het thema (`--forest`, `--paper`). Het app-icoon (`Logo`, vanaf 33 px) en
  de vereenvoudigde favicon (tot en met 32 px, `app/icon.svg`) zijn voor beheer, browsertab en startscherm; beide met
  een bosgroene rand, zodat de lichte grond niet wegvalt (R53).
- **Knop primair**: bosgroen vlak, witte tekst, 44 px hoog, 8 px hoek, geen rand, geen schaduw.
- **Knop secundair**: `surface`, 1 px haarlijn (`border-line`), tekst `ink`.
- **Tekstlink**: bosgroen, onderstreept met `underline-offset-2`.
- **Invoerveld**: 44 px, 8 px hoek, 1 px haarlijn, focus = bosgroene ring (`focus:ring-2 focus:ring-forest`, nooit
  alleen een andere randkleur).
- **Plekkaart (rij)**: foto ±⅓ links, rechts: naam, "Soort in plaats", afstand, vertrekbadge + aankomst,
  voorzieningen + prijs onderaan. Geen kaartje: de resultaten zijn één lijst met een lijn onder elke rij
  (`RESULT_LIST`, besluit eigenaar 1 november 2026). Foto met 6 px hoek; de actieve rij (kaart) krijgt een bosgroen
  vlak met een streep links. Geen schaduw.
- **Plekkaart (stapel)**: voor rijen kaarten naast elkaar (start, "In de buurt"). Altijd in `CARD_GRID` met `CARD_CELL`
  (`src/lib/card-grid.ts`): CSS-subgrid, zodat kaarten even hoog zijn en foto, vertrekregel, naam, status en prijs
  over de hele rij op één lijn staan. Foto altijd 16:10, titel maximaal 2 regels, prijs en voorzieningen onderaan.
  Nieuwe kaarten of tegels naast elkaar: zelfde regel, nooit kaarten van wisselende hoogte (design-audit 2 november 2026).
- **Vertrekbadge**: 6 px hoek, klein klokje, getint vlak (groen/blauw/grijs). Het enige gekleurde element op een kaart.
- **Lege foto**: zandkleurig vlak met een klein lijnicoon van het soort plek; geen tekening.
- **Lege staat** (Dichtbij zonder locatie, lege reis): het beeldmerk (`BrandMark` in `icons.tsx`, 128 px breed,
  kleuren uit de tokens zodat het in donker meekleurt) boven de vraag. Geen landschapstekening meer (besluit Patrick,
  27 november 2026).
- **Lege staat, fout, laden**: zie Design Brief; laden altijd met skeletvormen van de echte layout.

## 11. Snelheid

- Lettertypes zelf gehost (`next/font`), geen externe fontverzoeken.
- Foto's verkleind via wsrv.nl (WebP, juiste breedte), `loading="lazy"` buiten beeld, vaste verhouding (geen CLS).
- Lange lijsten: `content-visibility: auto` met een geschatte hoogte.
- Zware onderdelen (kaart) pas laden als ze nodig zijn; geen nieuwe bibliotheken zonder reden.
- Doelen: LCP < 2,5 s, CLS < 0,1, INP < 200 ms op een gemiddelde telefoon.

## 11a. Informatiedichtheid (UX-audit 27 november 2026)

Minder tegelijk in beeld, niet minder informatie. Per scherm:

- **één primaire knop** (gevuld bosgroen of op de start avondzon) en hoogstens één of twee secundaire die zichtbaar
  ondergeschikt zijn (rand van 1 px of tekstlink);
- **één dominante statuskleur**; geen kleur zonder betekenis;
- hoogstens **drie vlaklagen** (pagina, `surface`, `sunken`), geen kaart in een kaart;
- een kaart alleen als groeperen het scannen beter maakt; losse waarden krijgen witruimte, een scheidingslijn of een
  rij `label · waarde`;
- geen vraag of knop bij elk gegeven: onbekend is een gewone waarde ("Onbekend"); corrigeren gaat via één knop
  onderaan. Alleen de vertrektijd, het kernfeit, mag bij onbekend een eigen knop hebben;
- niets dubbel tegelijk in beeld (prijs, vertrektijd, Route);
- tekst breekt niet lelijk af: geen los woord op de laatste regel (staat globaal), namen in lijsten lopen door naar
  een tweede regel in plaats van "…", getal en eenheid blijven bij elkaar; alleen een webadres (fotobron) mag
  afkappen, met de hele tekst in `title`;
- een icoon krijgt geen eigen regel in een blok: klein naast de titel of links in de rij.

### Woordenboek (vaste termen)

| Gebruik | Niet |
|---|---|
| Bewaren / Bewaard (hartje: "vind ik leuk") | Opslaan, Favoriet, Bewaren in Mijn reis |
| Aan route toevoegen / In je route | Toevoegen aan reis, Bewaren in Mijn reis |
| Route (de pagina met je stops op volgorde) | Mijn reis (alleen nog als standaardnaam van een route) |
| Route openen | Route, Navigeer, Open in navigatie |
| Naar de website (met het domein klein erbij) | Website, Reserveren via de website |
| Bellen | Telefoneren |
| Delen | Deel |
| Gegevens corrigeren of aanvullen | Klopt dit niet?, Wijziging doorgeven, Fout melden |
| Vertrektijd doorgeven | Weet jij het?, Weet jij dit? |
| Gegevens aanpassen (eigenaar) | Ben je de eigenaar? Vul je gegevens aan |
| Bekijk plek | Bekijk, Meer info |
| Vertrektijd onbekend / Onbekend / Prijs onbekend | Weet jij dit?, -, n.v.t. |
| Laatste update | Laatst gewijzigd, Bijgewerkt |
| Mogelijk verouderd (`ink-2`, klokicoon) | rood, Verouderd! |

### Statustaal

| Staat | Tekst | Kleur |
|---|---|---|
| Onbekend | "Onbekend" of een korte zin ("We weten nog niet hoe laat je hier moet vertrekken.") | `muted` of `ink-2` |
| Mogelijk verouderd | ", mogelijk verouderd" achter Laatste update | `ink-2` halfvet |
| Dicht | "Dicht tot 1 april" | `alert` |
| In behandeling | "Wacht op controle, meestal binnen twee werkdagen" | `forest` op `forest-tint` |
| Fout | Wat ging mis en wat je nu kunt doen, bij het veld | `alert` |

## 12. Controle vóór elke push

1. `npm run check` en `VRIJSTAAN_OFFLINE=1 npm run build` zijn schoon.
2. Screenshot op iPhone-formaat (390 × 844), licht en donker, van elk gewijzigd scherm. `web/scripts/pagina-ronde.mjs`
   maakt ze voor 390 en 1440 px en meet meteen kleine tekst, tikvlakken, zijwaarts schuiven, axe en huisstijltekens
   (pagina-ronde 34a, 10 december 2026). Met `--offline` meet het de offline-pagina van de service worker (34b).
3. Geen van de punten uit §2 komt voor (zoek in de diff op `border-2`, `rounded-[`, `transition-all`, `font-display`
   met andere fonts, emoji).
4. Tekst nagelezen volgens `.claude/skills/vrijstaan-stijl` (geen gedachtestreepjes, geen verkooppraat).
5. Design-QA (UI/UX-plan T50, 26 november 2026): één primaire knop per scherm; elke kleur heeft één betekenis; geen
   kaart in een kaart; geen tekst onder 14 px; elk tikvlak minstens 44 × 44 px; vertrek eerst, prijs tweede; laatste
   update zichtbaar; onbekend nooit ingevuld; licht en donker met dezelfde componenten; randen van 1 px; geen schaduw
   op gewone inhoud.
