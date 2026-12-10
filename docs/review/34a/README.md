# Pagina-ronde 34a: de vijf drukste pagina's (10 december 2026)

Backlog 34a, sprintplan C2 en C3 deel 1. Nagelopen met `vrijstaan-stijl` en de [stijlgids](../../stijlgids.md): start,
zoeken, plekpagina, Mijn reis en Dichtbij, op 390 en 1440 px, licht en donker.

**Hoe gemeten.** Offline build (`VRIJSTAAN_OFFLINE=1 npm run build`, snapshot-data) met `next start -p 3100`, daarna
`node scripts/pagina-ronde.mjs --uit=../docs/review/34a` (nieuw, herbruikbaar voor 34b) en voor een gevulde reis
`--paginas=/mijn-reis --reis`. Het script meet per stand zijwaarts schuiven, tekst onder 14 px, tikvlakken onder
44 × 44 px, console- en JavaScript-fouten, axe (WCAG 2.2 AA, ook in donker) en huisstijltekens in de zichtbare tekst
(gedachtestreepje, middenpunt, pijltje, `...`, uitroepteken). De cijfers staan in [`ronde.json`](ronde.json). Daarnaast
handmatig bekeken: alle schermafbeeldingen, Dichtbij met en zonder locatietoestemming, zoeken offline, en de teksten in
de broncode (woordenboek uit stijlgids 11a).

Schermafbeeldingen hier: per pagina 390 licht, 390 donker en 1440 licht (JPEG, hele pagina; 1440 donker is gemeten
maar niet bewaard om de repo klein te houden). Op een hele-paginafoto staat de tabbalk midden in beeld en zijn rijen
onder de vouw soms leeg (`content-visibility: auto`, lazy foto's): dat is de opname, niet de pagina.

## Uitkomst van de meting (na de fixes)

| Pagina | Standen | Zijwaarts | Tekst < 14 px | Tikvlak < 44 px | Stijltekens | JS-fouten | axe |
|---|---|---|---|---|---|---|---|
| `/` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/zoeken` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| plekpagina (`/plek/aagtekerke-middelburg`, bestanden `plek-aagtekerke-middelburg-*`) | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/mijn-reis` leeg | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `/mijn-reis` met 5 stops | 4 | 0 | 0 | 0 | 0 | 0 (1 bronfout: dode foto, zie onder) | 0 |
| `/dichtbij` | 4 | 0 | 0 | 0 | 0 | 0 | 0 |

## Per pagina

### Start
- [x] Kop, hoofdactie (avondzon) en zoekveld; één primaire knop
- [x] Licht en donker, 390 en 1440 px, geen zijwaarts schuiven
- [x] Getallen met punt (1.851, 1.064)
- [x] **Hersteld:** de tweede link in het eigenaarsblok heette "Weet je een vertrektijd? Doe mee" (vraag in een link,
  woordenboek: "Vertrektijd doorgeven" in plaats van "Weet jij het?"). Nu: "Vertrektijd doorgeven".

### Zoeken
- [x] Teller, Laatste update, lijst met lijn onder elke rij, vertrekbadge eerst, prijs tweede
- [x] Lege staat in code ("Geen plekken die aan alles voldoen"), filtersheet ("Geen plekken met deze combinatie.")
- [x] Offline: balk "Geen verbinding. Je bewaarde plekken, je route en de pagina's die je eerder bekeek werken gewoon."
- [x] Lege foto: zandkleurig vlak met lijnicoon
- [x] **Hersteld:** de kop zei "2.186 plekken", maar de kaartknop "Kaart (2186)" en de regel onder de lijst
  "20 van 2186 getoond". Nu overal met punt via `aantal()` in `lib/format.ts`.

### Plekpagina
- [x] Vertrektijd bovenaan, prijs daarna, Laatste update, fotobron 14 px
- [x] Onbekend als "Onbekend" (open, reserveren, water, lozen)
- [x] Licht en donker gelijk opgebouwd, Route openen zweeft boven de tabbalk
- [x] **Hersteld:** de deeltekst (Delen-knop) gebruikte een middenpunt ("Vertrek uiterlijk 10:00 · € 7 p.p."). Nu een
  komma.
- [ ] Opgemerkt, niet aangepast: op 390 px staat het kopieerknopje van het adres op een eigen regel onder het adres
  (stijlgids 11a: "een icoon krijgt geen eigen regel"). Gebeurt alleen bij een adres dat net de regel vult; klein.
- [ ] Opgemerkt: de koppen "Klopt er iets niet?" en "Eigenaar van deze plek?" zijn vragen. De knoppen eronder volgen
  het woordenboek ("Gegevens corrigeren of aanvullen", "Gegevens aanpassen"). Laten staan: het zijn koppen, geen
  retorische vragen in lopende tekst.

### Mijn reis
- [x] Lege reis: beeldmerk en uitleg; met stops: etappes, aankomsttijd en "Aankomen kan vanaf …"
- [x] Licht en donker, 390 en 1440 px
- [x] **Hersteld:** namen van stops werden afgekapt ("Aan de Groene Pap…") en de regel met plaats en prijs ook
  ("vanaf € 5 per na…"). Stijlgids 11a: namen in lijsten lopen door naar een tweede regel, getal en eenheid blijven bij
  elkaar. Nu breekt de naam af op een woord en blijft de prijs heel. Tikvlak blijft 44 px (e2e `a11y` groen).
- [x] **Hersteld:** Kosten, brandstof zonder bekende afstand toonde "–". Woordenboek: "Onbekend", niet "-". Nu
  "Onbekend" in `muted`.
- [x] **Hersteld:** de knop in het formulier Uitgaven heette "Opslaan" (woordenboek: niet gebruiken). Nu "Toevoegen",
  gelijk aan het formulier "Uitgave toevoegen".
- [ ] Data, niet de pagina: de foto van "Aan de Waterspiegel" bestaat niet meer bij de bron (wsrv 404, de site zelf 403).
  De pagina valt netjes terug op het lege fotovlak; de browser meldt één consolefout voor de mislukte foto.

### Dichtbij
- [x] Zonder locatie: beeldmerk, vraag, één knop, uitleg over de locatie
- [x] Locatie geweigerd: "Je locatie is niet toegestaan, dus we kunnen geen plekken dichtbij tonen.", zoekveld en
  "Hoe zet ik locatie aan?"
- [x] Met locatie (Utrecht): kaart, chips aan (bosgroen met vinkje), "30 plekken, dichtstbij eerst (rijtijd)."

## Niet gedaan in deze ronde

- Productie: alles hier is de offline build met snapshot-data. De teksten en de opmaak zijn dezelfde; foto's en
  aantallen kunnen verschillen.
- Schermlezer-pad en toetsenbord met de hand (C3): niet in deze ronde. axe en de bestaande e2e (`a11y`, `small-screens`,
  `ux-audit`) zijn groen.
- Juridische en infopagina's, 404 en offline-pagina: taak 34b, met hetzelfde script.
