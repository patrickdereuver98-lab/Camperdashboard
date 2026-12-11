# To-do van vandaag

**Datum:** vrijdag 11 december 2026 · 21 dagen tot de livegang (bevriezing zaterdag 19 december, over 8 dagen) · gemaakt door de planner-run van 11 december.

Hoe dit bestand werkt:
- De planner maakt elke ochtend de lijst uit [open-punten.md](open-punten.md) en [backlog.md](backlog.md): hoogstens 8 bouwtaken (er draaien ongeveer 12 bouwer-runs per dag, om de twee uur, een taak per run) en de 3 hoogste punten voor Patrick. Doorgeschoven punten staan bovenaan met het aantal dagen.
- De bouwers pakken de eerste open bouwtaak. Ze zetten het nummer (T1, T2, ...) én het backlognummer in de titel van hun PR, bijvoorbeeld "T3 (backlog 37): ...". Een backlognummer alleen in de titel ("T25") maakt het afvinken onzeker.
- **Elke PR blijft onder 800 gewijzigde regels (toegevoegd plus verwijderd).** De bewaker merget daarboven niet; op 11 december wachten daarom #298 (810), #305 (1.138) en #303 (1.510, waarvan 1.284 regels in twee JSON-bestanden). Zet scriptuitvoer niet als JSON in git.
- De kwaliteitscontrole van 21:29 (Amsterdam) zet af wat gemerged is op ✅ en meldt wat niet af is. De planner schuift dat de volgende ochtend door, vooraan en met een hogere voorrang. Een taak die drie dagen doorschuift krijgt een eigen reden in de lijst (te groot, geblokkeerd of fout ingeschat) en wordt opgesplitst of aan Patrick voorgelegd.
- Een taak is af als de PR gemerged is, niet eerder. Niets staat hier zonder bron; onbekend blijft leeg.

**Gisteren afgerond (gemerged, gecontroleerd met `gh api` op 11 december):** T1 (de doorzet van 10 december, #302 om 22:38 Amsterdam), T2 (#281), T3 (#282), T4 (#286), T5 (#288), T6 (#285), T7 (#287) en T8 (de PR's van T2 tot en met T7, de planner-PR #280 en het vinkje #301 zijn gemerged). Daarbuiten gemerged: backlog 50 (#292), 51 (#290), 53 (#296), 52 (#294), 44 (#289), 39 (#293, #295), 54 (#300), 34a (#299), 2 (#304) en de onderzoeken van 10 en 11 december (#277, #306). **Niet af, nu bovenaan:** 34b (#303), 30a (#298), 30b (#305) en 45 (#307): alle vier staan als PR open, drie ervan door de grens van 800 regels.

## Bouwtaken

- [x] **T1** (gemerged: #311 (vervangt #303)) (bouwer) **doorgeschoven (1 dag, was "volgende in de rij").** Backlog 34b: #303 kleiner maken. Haal `docs/review/34b/ronde.json` (1.030 regels) en `ronde-offline.json` (254) uit de PR en zet het script `pagina-ronde.mjs` zo dat het die bestanden buiten git schrijft; het verslag noemt de uitkomst per pagina in tekst. Daarna blijft er ±230 regels over en kan de bewaker mergen. Omvang S.
- [x] **T2** (gemerged: #298) (bouwer) **doorgeschoven (1 dag, was "volgende in de rij").** Backlog 30a: #298 onder 800 regels (nu 810: 450 toegevoegd, 360 verwijderd). Kies de kleinste knip, bijvoorbeeld `types.ts` en `onderdelen.tsx` als eerste PR en `editor.tsx` met `geschiedenis.tsx` als tweede; laat het staan als Patrick P27 met ja beantwoordt. Omvang S.
- [x] **T3** (gemerged: #313 en #314) (bouwer) **doorgeschoven (1 dag, was "volgende in de rij").** Backlog 30b: #305 in twee PR's onder 800 regels (nu 660 toegevoegd en 478 verwijderd). PR 1 `inbox.tsx`, `kandidaten.tsx` en `tabel.ts`; PR 2 `logboeken.tsx`, `updates.tsx` en de e2e-spec met de `sr-only`-kop. Pas na 30a (T2). Omvang M.
- [x] **T4** (gemerged: #307 (en #298, #311, #313, #314)) (bewaker) Backlog 45: **#307** mergen (261 regels, CI groen, mergeable clean, geen auth of instellingen); daarna #303 en #298 zodra ze onder 800 regels zijn en groen, en de PR van deze planner-run (docs). Wat auth, RLS, beveiligingsfuncties, workflows of instellingen raakt, of boven 800 regels komt, blijft staan voor Patrick, met een regel waarom.
- [x] **T5** (gemerged: #309) (bouwer) Backlog 56: de vier wissingen van 10 december 08:17 tot 08:57 UTC uitzoeken (`price_extras` bij Stamhoeve, Appelscha en Jagtveld Hoek van Holland, `times_note` bij Stadsparkeerterrein Haagweg Leiden): wie schreef ze, hadden het voorstellen moeten zijn, en zet terug waar het fout was. Bron: `private.field_log`, `health()` toont `core_wiped_24h` 4. Omvang S.
- [x] **T6** (gemerged: #317) (bouwer) Backlog 55: herlees-portie 3 van 200 plekken met parser 50 en de stealth-pagina's (698 plekken met website zijn met parser 45 of ouder gelezen, 468 daarvan zonder prijs), met back-up en vóór/na-telling. Pas na T5. Omvang M.
- [x] **T7** (gemerged: #315) (bouwer) Backlog 57: lab-meting op productie na de doorzet van 10 december (#302): start (T5 van gisteren en de #418-fix), Mijn reis deel 3 en de rest, naast de cijfers van 10 december; LANCERING 2.3 en 3.3 bijwerken. Omvang S.
- [x] **T8** (gemerged: #312) (bouwer) Backlog 58: één neutrale zin dat staan buiten een kampeerplek in veel gemeenten niet mag (disclaimer en FAQ), vóór de bevriezing van 19 december. Onderzoek 11 december, 1.1 en 1.5; zonder bedragen of dagen. Omvang S.

Volgende in de rij voor morgen: 41 (steekproef 4, na T6), 46 en 47 (prijzen gelijk aan een toeslag, goudtest), 59 (Google-voorwaarden vastleggen), 60 (advies voor 433 voorstellen), 61 (axe met inhoud, na 30a en 30b).

## Voor Patrick (de drie belangrijkste)

Dezelfde drie als gisteren: ze staan sinds het statusbord van 3 december open ([LANCERING](LANCERING.md), blokkade 1, 3 en 4) en zijn op 11 december opnieuw gecontroleerd. De volledige vragen staan in [backlog.md, "Wacht op Patrick"](backlog.md). Daarnaast nieuw en in één minuut te beantwoorden: **P27** (mag de bewaker opsplits-PR's tot 1.200 regels mergen, of merge jij #298 en #305 zelf).

- [ ] **P1** Domein `vrijstaan.nl`: van jou, en DNS naar Vercel? Op 11 december geeft `vrijstaan.nl` nog steeds een 301 naar `www.vrijstaan.nl`, dat "Website niet bereikbaar | JouwWeb" (403) toont; `camperdashboard.vercel.app` geeft 200.
- [ ] **P2** Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. De wekelijkse back-up faalde op 15, 22 en 29 november en 6 december (`gh api`, 11 december); de volgende run is zondag 13 december.
- [ ] **P3** Bedrijfsnaam, adres, KvK en btw voor de juridische pagina's (in `lib/company.ts` staat nog alles leeg, de pagina's tonen "[nog invullen]"). Hangt eraan: **P23** (Vercel Hobby of Pro).

## Onderzoek van vandaag

- [x] **O1** Onderzoek van vrijdag 11 december, "regels en risico's": verslag gemerged (#306, [verslag](onderzoek/2026-12-11-regels-en-risicos.md)). De planner nam de drie voorstellen over in de backlog ("Ideeën uit onderzoek"): de zin over staan buiten een kampeerplek is taak 58 (T8 van vandaag), het vastleggen van de Google-voorwaarden is taak 59, de campergeldverordeningen wachten als taak 62. De tegenstrijdigheid over de voorwaarden van Campercontact en park4night is verwerkt in `docs/onderzoek.md`. Volgende onderzoek-run: zaterdag 12 december 03:17 Amsterdam, de samenvatting van de week (zie [onderzoek/README.md](onderzoek/README.md)).
