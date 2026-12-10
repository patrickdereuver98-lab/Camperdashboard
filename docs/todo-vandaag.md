# To-do van vandaag

**Datum:** donderdag 10 december 2026 · 22 dagen tot de livegang (bevriezing zaterdag 19 december, over 9 dagen) · gemaakt door de planner-run van 05:43 Amsterdam.

Hoe dit bestand werkt:
- De planner maakt elke ochtend de lijst uit [open-punten.md](open-punten.md) en [backlog.md](backlog.md): hoogstens 8 bouwtaken (er draaien ongeveer 16 bouwer-runs per dag, een taak per run) en de 3 hoogste punten voor Patrick. Doorgeschoven punten staan bovenaan met het aantal dagen.
- De bouwers pakken de eerste open bouwtaak. Ze zetten het nummer (T1, T2, ...) én het backlognummer in de titel van hun PR, bijvoorbeeld "T3 (backlog 37): ...". Gisteren gebruikten #274, #276 en #279 "T25", "T26" en "T32" in de titel: dat zijn backlognummers, geen nummers van de to-do, en dat maakt het afvinken onzeker.
- De kwaliteitscontrole van 21:29 (Amsterdam) zet af wat gemerged is op ✅ en meldt wat niet af is. De planner schuift dat de volgende ochtend door, vooraan en met een hogere voorrang. Een taak die drie dagen doorschuift krijgt een eigen reden in de lijst (te groot, geblokkeerd of fout ingeschat) en wordt opgesplitst of aan Patrick voorgelegd.
- Een taak is af als de PR gemerged is, niet eerder. Niets staat hier zonder bron; onbekend blijft leeg.

**Gisteren en vannacht afgerond (gemerged):** T1 (#264, #265), T3 (#268), T4 (#269), T5 (#271), T6 (#255) en daarbuiten Mijn reis deel 2 en 3 (#267, #275), zoeken (#263), A6 (#274), A7 (#276), D2 (#278) en bewaartermijnen (#279). **Niet af:** T2, zie hieronder.

## Bouwtaken

- [ ] **T1** (orchestrator) **doorgeschoven (1 dag, was T2).** Doorzet naar `main` om 22:23 Amsterdam. De doorzet van 9 december is gelukt (#272, Vercel-uitrol 21:48 UTC), maar de productie-controle en de meting van zoeken daarna staan nergens vastgelegd: de laatste meting op productie is van 9 december 14:40. De meting zelf is T2 (bouwer); hier alleen de doorzet van vanavond en daarna kijken of de productie-uitrol groen is en `app_logs` geen nieuwe `[server]`-fouten krijgt (zie T3).
- [ ] **T2** (bouwer) Backlog 36: productie-controle en lab-meting op productie voor start, zoeken, Zonder vertrektijd, Dichtbij, Mijn reis en een plekpagina, naast de cijfers van 9 december; Next 16.5.0 controle 2 uit het advies. Omvang S.
- [ ] **T3** (bouwer) Backlog 37: de server-renderfouten van 9 december op `/zoeken`, `/uitslapers`, `/plek/[slug]` en `/mijn-reis` uitzoeken (12 keer "Expected the resume to render" en 3 keer "Failed to load chunk", `app_logs`). Omvang S.
- [ ] **T4** (bouwer) Backlog 40: herlees-portie 2, de 978 plekken met website maar zonder prijs (en 742 zonder vertrekregel), in portie van 200, met back-up en vóór/na-telling. Omvang M.
- [ ] **T5** (bouwer) Backlog 38: start onder LCP 2,5 s (productie 3,9 s, lokaal 3,4 s, foto). Omvang M.
- [ ] **T6** (bouwer) *(PR open, gemerged = af)* Backlog 42: `docs/LANCERING.md` op de stand van 10 december brengen (het bord staat op 3 december en de lanceerzone leest het). Omvang S.
- [ ] **T7** (bouwer) *(PR open, gemerged = af)* Backlog 43: Dependabot #273 (maplibre-gl 6.21.0) via `acceptatie` beoordelen en afsluiten. Omvang S.
- [ ] **T8** (bewaker) De draft-PR's van T2 tot en met T7 mergen als alles groen is en ze geen auth, RLS, beveiligingsfuncties, workflows of instellingen raken; de PR van deze planner-run (docs) ook. Wat die lijn raakt, blijft staan voor Patrick, met een regel waarom.

Volgende in de rij voor morgen: backlog 44 (landingspagina's en de doorway-regel), 39 (plekpagina lab en productie), 34a en 34b (pagina's nalopen), 2 (R76 rest), 30a en 30b (beheerschermen opsplitsen).

## Voor Patrick (de drie belangrijkste)

Dezelfde drie als gisteren: ze staan sinds het statusbord van 3 december open ([LANCERING](LANCERING.md), blokkade 1, 3 en 4) en zijn op 10 december opnieuw gecontroleerd. De volledige vragen staan in [backlog.md, "Wacht op Patrick"](backlog.md).

- [ ] **P1** Domein `vrijstaan.nl`: van jou, en DNS naar Vercel? Op 10 december geeft `vrijstaan.nl` nog steeds een 301 naar `www.vrijstaan.nl`, dat "Website niet bereikbaar | JouwWeb" (403) toont.
- [ ] **P2** Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. De wekelijkse back-up faalde op 15, 22 en 29 november en 6 december; de volgende run is zondag 13 december.
- [ ] **P3** Bedrijfsnaam, adres, KvK en btw voor de juridische pagina's (in `lib/company.ts` staat nog alles leeg, de pagina's tonen "[nog invullen]"). Nieuw erbij, hangt hieraan: **P23** (Vercel Hobby of Pro) staat in de backlog.

## Onderzoek van vandaag

- [x] **O1** Onderzoek van donderdag 10 december, "waar naartoe met de site": verslag gemerged (#277, [verslag](onderzoek/2026-12-10-waar-naartoe.md)). De planner nam de drie voorstellen over in de backlog ("Ideeën uit onderzoek"): het eerste is taak 44 geworden, de andere twee wachten op P23 en P25. Volgende onderzoek-run: vrijdag 11 december 03:17 Amsterdam, "Regels en risico's" (zie [onderzoek/README.md](onderzoek/README.md)).
