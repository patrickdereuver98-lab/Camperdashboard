# VrijStaan: plan laatste poetsronde vóór de livegang (1 december 2026)

Opdracht Patrick (1 december 2026): alles op de site end-to-end testen, juridisch en qua privacy in orde volgens de
Nederlandse en Europese regels (FAQ, cookies, over ons, voorwaarden, privacy, verwerking), strak en netjes ontwerp,
handleidingen bijgewerkt naar de huidige site, frontend vandaag klaar voor de lancering. Geen enkele bug.

Uitgangspunt: branch `claude/nice-planck-by4kmz` gelijk aan `main` (`0bb026d`, PR #207). `acceptatie` loopt 10
commits "voor", maar die zitten al als squash in `main` (o.a. `ai-lezer.test.ts`); er valt niets binnen te halen.
Het vorige plan (UX-audit 27 november) staat in [`docs/archief/plan-2026-11-27.md`](docs/archief/plan-2026-11-27.md).

Status: ✅ klaar · 🔄 bezig · ⬜ open · 👤 alleen Patrick.

---

## 1. Wat "klaar voor de lancering" vandaag betekent

Klaar in code en tekst. Wat alleen Patrick kan, blijft 👤 en staat in §7; de site toont daar nu zichtbaar
"[… nog invullen]" (bedrijfsgegevens). Dat is bewust zichtbaar, niet verstopt.

Definitie van klaar:
1. `npm run check`, `npm test` en `VRIJSTAAN_OFFLINE=1 npm run build` schoon.
2. **Elke** openbare route (ook alle provincie-, plaats-, uitslapers- en zonder-vertrektijdpagina's uit de sitemap
   en een steekproef van plekpagina's) laadt zonder fout, zonder consolefout, zonder zijwaarts schuiven, met één h1,
   titel, beschrijving en canonical, met werkende interne links, op telefoon (390 px) en computer (1440 px).
3. De volledige bestaande e2e-suite (30 bestanden, telefoon en computer) groen.
4. axe 0 meldingen (WCAG 2.1 AA) op alle soorten pagina's, licht en donker.
5. Juridische pagina's kloppen regel voor regel met wat de code doet (opslag, diensten, AI, bewaartermijnen).
6. Geen tekst die de huisstijl breekt (gedachtestreepjes, verboden woorden, oude knopnamen).
7. Handleiding, lanceringsbord, specs en changelog beschrijven de site zoals hij nu is.

## 2. Werkstromen

### A. Volledige e2e-test (nieuw: `web/e2e/site-sweep.spec.ts`)
- ⬜ A1 Routelijst uit de echte sitemap (`/sitemap.xml`) plus alle routes die niet in de sitemap staan (Mijn reis,
  statistieken, delen, inloggen, account, mijn camper, doe mee, plek aanmelden, contact, melden, 404).
- ⬜ A2 Per route: status 200 (of bewust 404), geen `pageerror`/consolefout, geen horizontale overflow, precies één h1,
  `<title>` en `meta description`, canonical op dezelfde host, `lang="nl"`, elke `<img>` met `alt`, geen
  plaatshouders als `undefined`, `NaN`, `null`, `[object`.
- ⬜ A3 Linkcheck: alle interne `href`'s die de sweep tegenkomt, één keer opvragen; geen 404/500.
- ⬜ A4 Huisstijlcontrole op de zichtbare tekst: geen `—`/`–` als stijlmiddel, geen "→" in knoppen, geen oude
  knopnamen ("Klopt er iets niet", "Fout melden", "Opslaan", "Favoriet").
- ⬜ A5 Juridische pagina's: elke pagina heeft "Laatste update", de footer linkt naar alle zeven, de cookiekeuze is
  vanaf elke pagina te wijzigen, de cookiebalk heeft gelijkwaardige knoppen en meet niets vóór een keuze.
- ⬜ A6 axe op één pagina van elke soort, licht en donker (aanvulling op `a11y.spec.ts`).
- ⬜ A7 Hele suite draaien (`npx playwright test`, beide projecten) en elke rode test oplossen of als echte bug
  melden. Unit-tests (`npm test`) erbij.

### B. Juridisch en privacy (AVG, Telecommunicatiewet, DSA, consumentenrecht)
Toetsing per regel, tegen een inventaris van de code (opslagsleutels, externe diensten, AI, accounttabellen):
- ⬜ B1 **Privacyverklaring** (art. 13 en 14 AVG): elke verwerking in de code staat in de tabel; ontvangers en
  doorgifte buiten de EU per partij (Resend, Google Gemini, Vercel); bron van de gegevens; geen geautomatiseerde
  besluiten of juist wél benoemd; minimumleeftijd; oude knopnaam "Klopt er iets niet?" weg.
- ⬜ B2 **Cookiebeleid** (art. 11.7a Tw): de tabel bevat precies de sleutels die de code schrijft; de rij
  `vrijstaan-auth` klopt niet meer (inloggen is er sinds oktober ook voor bezoekers); datum bijwerken.
- ⬜ B3 **Gebruiksvoorwaarden** (DSA art. 14): account en verwijderen, samen plannen, foto's en drukte; welke
  hulpmiddelen we bij moderatie gebruiken (AI-hulp, altijd een mens die beslist, als dat zo is); minimumleeftijd;
  datum bijwerken.
- ⬜ B4 **Disclaimer, Over ons, Meld inhoud, Reviews en ranking** (Omnibus: hoe reviews gecontroleerd worden en hoe
  de volgorde werkt): kloppen met de code? Over ons noemt nog de oude publicatiescore (besluit 20 november:
  alleen contact plus 2 van 4 kernfeiten, vertrekregel telt dubbel).
- ⬜ B5 **Toegankelijkheidsverklaring**: klopt met wat de tests aantonen.
- ⬜ B6 **FAQ** (staat in de database, tabel `faq`): elke vraag nalezen tegen de huidige site; aanpassen via SQL
  (toegestaan) en de wijziging vastleggen in een migratie.
- ⬜ B7 **Contact en e-commerce-informatie** (art. 3:15d BW): naam, geografisch adres, e-mail en (zodra er een is)
  KvK en btw. Code toont ze zodra `lib/company.ts` is ingevuld; 👤 Patrick levert de gegevens.

### C. Ontwerp en tekst
- ⬜ C1 Screenshotronde van alle soorten pagina's: 390 × 844 licht en donker, 1440 × 900 licht. Nalopen op
  uitlijning, dubbele rand, tekst die afbreekt, tikdoelen, lege staten.
- ⬜ C2 Alles wat C1 en A4 vinden, oplossen volgens stijlgids §2, §11a en het woordenboek.

### D. Handleidingen en documenten
- ⬜ D1 `docs/HANDLEIDING.md` naast de huidige beheer- en sitefuncties leggen.
- ⬜ D2 `docs/LANCERING.md` (enige statusbord) bijwerken met de stand van vandaag.
- ⬜ D3 Specs: app-flow (routes), implementatieplan (status), README (open punten en tegenstrijdigheden),
  `CHANGELOG.md` en versienummer.
- ⬜ D4 `web/e2e` en de testaanpak beschrijven in de handleiding (hoe draai je de volledige test).

## 3. Orchestratie (volgens `CLAUDE.md`)

| Werk | Wie | Model, effort |
|---|---|---|
| Plan, beslissen, juridische teksten, kleine fixes, sweep-test schrijven | hoofdsessie | Opus, high |
| Inventaris opslag, externe diensten, AI, accounttabellen | `explorer` | Haiku, low |
| Documenten naast de site leggen (handleiding, flow) | `explorer` / Explore | Haiku, low |
| Grote reeks e2e-fouten oplossen | `e2e-runner` of `worker` | Sonnet, medium |
| Review plan en eindresultaat | `code-reviewer` (één ronde) | Sonnet |
| Juridische teksten en persoonsgegevens | `security-reviewer` | Opus, medium |

Hoogstens twee agents tegelijk; nooit twee agents in dezelfde bestanden.

## 4. Volgorde vandaag

1. Inventaris (agent) parallel aan de sweep-test (hoofdsessie). Build staat al klaar.
2. Plan laten reviewen, plan bijstellen (§8).
3. Sweep en volledige suite draaien; fouten verzamelen.
4. Juridische pagina's en FAQ bijwerken op basis van de inventaris.
5. Ontwerp- en tekstfouten oplossen.
6. Alles opnieuw draaien tot groen; screenshots nakijken.
7. Documenten bijwerken, review, commit, push, draft-PR.

## 5. Risico's

- Een e2e-run van de hele suite plus sweep op twee projecten duurt lang; de sweep krijgt per route een korte
  time-out en draait plekpagina's als steekproef (1 per provincie), de rest volledig.
- De offline build gebruikt de snapshot; live data kan afwijken. Live controles (FAQ-tabel) via SQL.
- Teksten over AI en doorgifte mogen niets beloven wat we niet weten: alleen opschrijven wat de code doet.

## 6. Niet in deze ronde

Nieuwe functies, schemawijzigingen buiten de FAQ, data-werk (scraper, AI-lezer), marketing. Bevriezing R41 geldt.

## 7. 👤 Alleen Patrick (blokkeert lanceervoorwaarde 1)

- 👤 Naam en contactadres (of postbus) voor `web/src/lib/company.ts`; KvK en btw zodra die er zijn.
- 👤 Domein, Vercel Authentication uit, eigen SMTP, back-upgeheimen (LANCERING, besluiten 0 tot en met 3).
- 👤 Verwerkersovereenkomsten nakijken: Vercel, Supabase, Resend, Google (Gemini API).

## 8. Review van dit plan en bijsturing

Review door een aparte agent (`reviewer`, Sonnet), 1 december 2026. Overgenomen:

| Punt uit de review | Wat we doen |
|---|---|
| Art. 14 AVG: Google-reviews gaan naar Gemini zonder dat schrijvers het weten | Privacyverklaring: bron, doel, grondslag met afweging, waarom geen persoonlijke melding (art. 14 lid 5 sub b), bezwaar, ontvanger en doorgifte. **Plus** een bewaartermijn: er stonden 10.200 reviewteksten zonder termijn; migratie `20261201100100` ruimt alles ouder dan 24 maanden op (de grens van de review-lezer zelf) |
| Minimumleeftijd 16 (art. 8 AVG, art. 5 UAVG) | Zin in voorwaarden, privacy en op het inlogscherm, met e2e-test. Geen vinkje: een account is op grond van de overeenkomst, niet van toestemming; de zin volstaat |
| DSA art. 14 lid 1: moderatiehulpmiddelen benoemen | Voorwaarden: AI-hulp bij het lezen van mail en het voorbereiden van wijzigingen, foto's van vaste bijdragers direct online, een mens beslist bij weigeren of verwijderen. Art. 19: art. 20 tot en met 28 gelden niet voor een micro-onderneming; de bezwaarroute houden we toch (staat er al) |
| Rechten, termijn, klacht bij de AP | Staat er al (een maand, AP). Overdraagbaarheid: op verzoek per mail; geen knop (bewust, past bij de omvang) |
| Cookie-inventaris via grep in plaats van een agent | Unit-test `tests/opslag-sleutels.test.ts`: elke sleutel in `src` moet op `/cookies` staan |
| Meting vóór toestemming | Sweep-test: geen `track`, geen sessienummer vóór een keuze en na "Nee" |
| Toegankelijkheidswet | Verklaring noemt de grondslag (micro-onderneming, vrijwillig WCAG 2.1 AA) en claimt geen keuring |
| Huisstijl-check niet op tekst uit bronnen | Was al zo: alleen pagina's met eigen tekst |
| "Geen enkele bug" niet toetsbaar | Definitie: geen bekende blokkerende fout; de rest staat met reden in §9 |
| `delete_my_account` | Migratie `20261201100000` staat in de repo, live toegepast en getest (verkeerd woord geweigerd, `anon` geweigerd, cascade per tabel gecontroleerd); e-mail bij reviews en inzendingen wordt nu ook leeg |
| Handelaar-status en geografisch adres (art. 3:15d BW) | Open punt voor Patrick in `docs/specs/README.md` (146) |
| Verwerkersovereenkomsten en doorgifte bepalen of de tekst waar is | Ik schrijf alleen wat vaststaat (Google LLC staat in het Data Privacy Framework); 👤 Patrick controleert de overeenkomsten met Resend en Google (betaalde API, geen training) |

Niet overgenomen: een tweede reviewronde door elke agent (één ronde volstaat, `CLAUDE.md`); export-knop (nieuwe functie,
bevriezing R41); rooktest tegen productie (site staat achter Vercel-login, LANCERING besluit 2).

Eerste bevinding tijdens het werk: de hele e2e-suite faalde op het starten van de browser (Playwright 1.65 zoekt een
nieuwere headless shell). Oplossing: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium` (de config kende dat al); staat nu in
de handleiding.

## 9. Uitkomst (1 december 2026)

Status per werkstroom: A ✅, B ✅ (behalve 👤 B7), C ✅, D ✅.

**Gevonden en opgelost**
| # | Wat | Ernst | Oplossing |
|---|---|---|---|
| 1 | Account verwijderen werkte niet: `delete_my_account` stond niet live (AVG art. 17) | Hoog | Migraties `20261201100000` en `…100300`, live en getest; onzichtbare reviews en open inzendingen weg, wachtende foto's afgewezen, stopt als er nog papieren staan |
| 2 | 10.200 Google-reviewteksten zonder bewaartermijn (art. 5) | Hoog | Cron `google-reviews-retention` (24 maanden), live |
| 3 | Privacyverklaring noemde Google-reviews en de leeftijdsgrens niet; "akkoord met de privacyverklaring" bij inloggen | Midden | Teksten, art. 14 lid 5 sub b |
| 4 | Cookiebeleid: 8 van 24 opslagsleutels, `vrijstaan-auth` "alleen beheerders" | Midden | Volledige tabel + unit-test op de broncode |
| 5 | Ranking: zwaarste factor (+10 bevestigd) stond nergens (Omnibus) | Midden | Reviews en ranking + FAQ |
| 6 | Voorwaarden zonder account, leeftijd en moderatiehulpmiddelen (DSA art. 14) | Midden | Nieuwe sectie 3a, sectie 6 aangevuld |
| 7 | Disclaimer sprak privacy tegen over routes en camperhoogte | Laag | Tekst |
| 8 | Over ons en FAQ met de publicatiescore van vóór 20 november; FAQ met "tekening", "Open in navigatie", "Statistieken toestaan" | Laag | Teksten, FAQ live (migratie `…100200`) |
| 9 | Handleiding: AI-lezer "geschrapt", oude cron, ontbrekende beheerpagina's en Resend-variabelen | Laag | Bijgewerkt, met testhoofdstuk |
| 10 | Cookietabel brak sleutelnamen midden in een woord | Laag | Afbreken alleen na `:` |
| 11 | Twee lintwaarschuwingen in `scripts/` | Laag | Opgeruimd |
| 12 | Mijn reis, statistieken en Mijn account stuurden in de server-HTML geen kop mee (laadstaat zonder h1) | Laag | Kop in de laadstaat (bij Mijn reis en statistieken alleen voor schermlezers) |

**Tests**
- `npm run check` en `npm test` (715, inclusief de nieuwe cookietest) schoon; offline build schoon.
- `e2e/site-sweep.spec.ts`: alle pagina's uit de sitemap plus de routes daarbuiten over HTTP (status, h1, titel,
  beschrijving, lang, lege waarden), elke interne link, en per soort pagina in de browser op telefoon en computer.
- Volledige suite (482 tests, telefoon en computer): eerste run 444 groen, 12 rood, allemaal op de computer en aan
  het eind van de run. Opnieuw gedraaid: 9 daarvan groen; de laatste 3 waren een fout in mijn eigen test (opgelost) en
  twee tests die alleen onder volle belasting te traag zijn (3 van 3 groen in isolatie). Oorzaak: de HTTP-sweep liet
  honderden plekpagina's tegelijk voor het eerst renderen; nu 4 tegelijk. Schone eindrun (2 workers): 454 groen, 2 rood: de kaarttest (WebGL onder belasting, groen in isolatie) en punt 12 hierboven (opgelost, daarna opnieuw gedraaid).

**Blijft open (👤 Patrick, README 146)**: bedrijfsgegevens en geografisch adres, verwerkersovereenkomsten Resend en
Google (gratis Gemini-laag), voorwaarden Google Maps Platform voor het bewaren van reviews, art. 30-register.
Bestanden van foto's die bij het verwijderen nog wachtten, haalt beheer weg (gebruikers mogen in `place-photos` niets
verwijderen). Deze teksten zijn zorgvuldig naast de wet en de code gelegd, maar niet door een jurist gelezen.

## 10. Vervolg: ontwerpaudit, Bewaard en snel zoeken (1 december 2026, middag)

Opdracht Patrick: volledige design/UI/UX-audit ("alles perfect uitgelijnd, geen glitches, geen halve teksten, niet te
veel ruis"), plus drie punten tussendoor: de lege Mijn reis met het menu Reizen los onderaan, "Mijn reis" en "bewaren"
moeten twee dingen zijn, en zoeken is traag ("herlaadt alles").

**Aanpak.** Geautomatiseerde meting over 40 pagina's op 320, 390, 390 donker, 820 en 1440 px (afgekapte tekst, overlap,
buiten beeld, kapotte afbeeldingen, tekst < 14 px, CLS, h1), daarna 200 screenshots beoordeeld door twee agents
(telefoon; tablet en computer) tegen de stijlgids. Zoeken gemeten met een 4G-profiel en een verzoekenlog.

| # | Bevinding | Oplossing |
|---|---|---|
| 1 | Zoeken: elke filterklik deed een serververzoek (`/zoeken?…&_rsc`) waarin de server de hele pagina opnieuw filterde | `history.replaceState` (Next 16 werkt `useSearchParams` bij); de browser filtert zelf. Plek openen 0,97 → 0,68 s |
| 2 | Bewaren en route waren één ding | README 147: tab **Bewaard** met schakelaar **Bewaard \| Route**, hartje = bewaren, **Aan route toevoegen** apart; bestaande reizen ook in Bewaard |
| 3 | Lege route: naam en Reizen los onder de lege staat | Bovenaan, zoals bij een gevulde route |
| 4 | 320 px: "Kaa / rt (218 / 6)", "Filter / s", badges afgekapt, namen midden in een woord gebroken | `whitespace-nowrap`, icoon en aantal weg onder 360 px, badges lopen door, `hyphens-auto` |
| 5 | Verspringen tijdens laden (CLS 0,2–0,37 op lijstpagina's, 0,12 op Doe mee) | Laadstaat houdt ruimte vast |
| 6 | Linkerrand verschilt per pagina (desktop x = 168 tot 520) | Elke pagina op de kolom van de kop, leesbreedte binnenin |
| 7 | Tabellen in cookies en privacy: "Noodzakelij / k" | Woordafbreking, sleutels alleen na `:` |
| 8 | Plekpagina: soorticoon los op een regel; op tablet naam geperst naast drie knoppen | Icoon naast de eerste regel; knoppen onder de naam tot `lg` |
| 9 | Twee gevulde knoppen tegelijk (schakelaar + Route openen, Mijn camper) | Schakelaar getint, inlogknop secundair |
| 10 | Doe mee: line-clamp knipte het vergrote tikvlak weg | Afkapping op de tekst, tikvlak op de link |

**Bewust niet gedaan** (staat er al zo door eerdere besluiten, of is een eigen ronde): het blok Volgende stop boven de
stops (ontwerpronde 2), het tweede zoekveld op de vertrekpagina's, de lege ruimte op korte pagina's als Mijn account,
de vervaagde zijkanten bij staande foto's, `select`-pijlen van het systeem. Bewaard gaat nog niet mee naar je account.

