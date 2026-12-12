# To-do van vandaag

**Datum:** zaterdag 12 december 2026 · 20 dagen tot de livegang (bevriezing zaterdag 19 december, over 7 dagen) · gemaakt door de planner-run van 12 december.

Hoe dit bestand werkt:
- De planner maakt elke ochtend de lijst uit [open-punten.md](open-punten.md) en [backlog.md](backlog.md): hoogstens 8 bouwtaken (er draaien ongeveer 16 bouwer-runs per dag, een taak per run) en de 3 hoogste punten voor Patrick. Doorgeschoven punten staan bovenaan met het aantal dagen.
- De bouwers pakken de eerste open bouwtaak. Ze zetten het nummer (T1, T2, ...) én het backlognummer in de titel van hun PR, bijvoorbeeld "T3 (backlog 66): ...". Een backlognummer alleen in de titel maakt het afvinken onzeker.
- **Elke PR blijft onder 800 gewijzigde regels (toegevoegd plus verwijderd).** De bewaker merget daarboven niet. Zet scriptuitvoer niet als JSON in git.
- Raakt een taak een migratie of beheerfunctie, dan eerst een ronde van `database-reviewer`; een migratie gaat pas live na de merge. Taken met een migratie (T1 en T6) nemen hun versienummer na een `ls web/supabase/migrations`, zodat ze niet dezelfde kiezen.
- De kwaliteitscontrole van 21:29 (Amsterdam) zet af wat gemerged is op ✅ en meldt wat niet af is. De planner schuift dat de volgende ochtend door, vooraan en met een hogere voorrang. Een taak die drie dagen doorschuift krijgt een eigen reden in de lijst (te groot, geblokkeerd of fout ingeschat) en wordt opgesplitst of aan Patrick voorgelegd.
- Een taak is af als de PR gemerged is, niet eerder. Niets staat hier zonder bron; onbekend blijft leeg.

**Gisteren afgerond (gemerged, gecontroleerd met `gh api` op 12 december):** alle acht van 11 december: T1 (#311, vervangt #303), T2 (#298), T3 (#313 en #314, vervangen #305), T4 (#307), T5 (#309), T6 (#317), T7 (#315), T8 (#312) en het vinkje (#325). Daarbuiten gemerged: A5 (#319), A9 (#320), 61 (#322), 59 (#323), 63 met parser 51 (#324), 60 (#328), 41 steekproef 4 (#329), 47 (#330), 46 prijsdeel (#331), 46b en 46c (#332 en #334, pipeline versie 87), taak 15 reserveren, alleen gekeken (#336), 48 alarmmail (#337, migratie live; wacht op het adres, P24) en het onderzoek van 12 december (#333). **Niet af, nu bovenaan: niets.** Er staat geen PR open naar `acceptatie` (`gh api`, 12 december 04:45 UTC).

**Doorgeschoven: geen.** Wat er nog was uit de rij van gisteren is allemaal gemerged.

## Bouwtaken

- [x] **T1** (bouwer, gemerged #340, 12 december) Backlog 75: een goedgekeurd `times_note`-voorstel mag de vertrekcontrole niet leegmaken (`places_before_write` leegt hem, `admin_apply_update` zet hem alleen terug bij `departure` en `checkout_until`). Eerst uitzoeken wat de bedoeling is volgens de PRD, dan een test en een migratie; geen data wijzigen. Er wachten 33 voorstellen voor de notitie in de inbox, dus dit moet af voordat Patrick ze doorloopt. Omvang S.
- [x] **T2** (bouwer, gemerged #342, 12 december) Backlog 64: toeristenbelasting per 1 januari 2027. Tellen (970 van 2.507 gepubliceerde plekken hebben "toeristen" in `price_extras`), dan de vastgestelde verordening 2027 lezen voor Zwolle, Nunspeet, Ooststellingwerf en Teylingen, met quote, URL en datum van raadplegen. **Niets in de data wijzigen vóór 1 januari**; wel een script en back-up klaar. Onderzoek 12 december, voorstel 1. Omvang M.
- [x] **T3** (bouwer, gemerged #344, 12 december) Backlog 66: herlees-portie 4 van 200 plekken met parser 51 (eerst parser 43, 45 en 38 zonder prijs: 346 plekken, 188 zonder prijs), back-up vooraf, telling vóór en na, de herlees-rem blijft aan. Meld het aantal nieuwe voorstellen in de inbox (537 nu) en stop de volgende portie boven 60 zolang P22 open staat. Omvang M.
- [x] **T4** (bouwer, gemerged #341, 12 december) Backlog 65: de sweep en de e2e tegen de publieke site laten draaien (een basis-URL-instelling in `playwright.config.ts` zonder eigen server), zodat we vóór 19 december zien wat CI niet ziet; rode regels met de kleinste fix. Omvang M.
- [x] **T5** (bouwer, gemerged #339, 12 december) Backlog 73: de 9 plekken met twee tijden op de site en Otterberg (12:00 zonder bron) nalopen, met citaat en slot. Sluit de plekken uit die T3 in de portie zet (zelfde tabel `places`, aparte back-up). Omvang S.
- [x] **T6** (bouwer, gemerged #343, 12 december) Backlog 68: de Triage Inbox toont het advies per voorstel (afwijzen, goedkeuren na blik, nakijken) met het bewijs, met filter op advies en op ouder dan 7 dagen; niets wordt automatisch beslist, axe 0. Raakt `inbox.tsx` en een RPC. Omvang M. Pas na T1 als beide een migratie maken.
- [ ] **T7** (orchestrator) Backlog 48 en A5 in de bewaker-run: controleer dat `node web/scripts/alarm.mjs` elk uur draait (nu 1 rij in `private.alarm_run`, van 12 december 04:34 UTC) en dat `web/scripts/github-stand.mjs` blijft schrijven (laatste momentopname 12 december 04:34 UTC); zet het adres in `private.alarm_instelling` zodra Patrick het noemt (P24). Geen uitrol van `pipeline` open: versie 87 is live.
- [ ] **T8** (bewaker) Merge de PR's van T1 tot en met T6 en de PR van deze planner-run zodra ze onder 800 regels, groen en zonder auth, RLS, beveiligingsfuncties, workflows of instellingen zijn. T1 en T6 raken een databasefunctie: alleen mergen na de ronde van `database-reviewer`. Wat boven 800 komt of een instelling raakt, blijft staan voor Patrick, met een regel waarom.

Volgende in de rij voor morgen: 79 (tijdnotitie, na T1), 67 (steekproef 5, na T3 en T5), 69 (#191 weer mergebaar), 74 (Landal en EuroParcs), 71 (`LANCERING.md` op 14 december), 72 (lampje voor de alarmmail), daarna 78 (lab-meting op productie, 16 of 17 december) en op 19 december taak 14.

## Voor Patrick (de drie belangrijkste)

Dezelfde drie als gisteren: ze staan sinds het statusbord van 3 december open ([LANCERING](LANCERING.md), blokkade 1, 3 en 4) en zijn op 12 december opnieuw gecontroleerd. De volledige vragen staan in [backlog.md, "Wacht op Patrick"](backlog.md). **Daarnaast in één minuut:** **P24** (een e-mailadres voor de alarmmail; het script staat klaar, `private.alarm_instelling.adres` is leeg), **P22** (mag de bewaker wis-voorstellen met advies "afwijzen" afwijzen, ja of nee; 537 wachten) en **P28** (data-runs na 19 december: zonder antwoord ga ik uit van ja).

- [ ] **P1** Domein `vrijstaan.nl`: van jou, en DNS naar Vercel? Op 12 december geeft `vrijstaan.nl` nog steeds een 301 naar `www.vrijstaan.nl`, dat een 403 geeft ("Website niet bereikbaar | JouwWeb"); `camperdashboard.vercel.app` geeft 200.
- [ ] **P2** Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions. De wekelijkse back-up faalde op 15, 22 en 29 november en 6 december (`gh api`, 12 december); de volgende run is zondag 13 december.
- [ ] **P3** Bedrijfsnaam, adres, KvK en btw voor de juridische pagina's (in `lib/company.ts` staat nog alles leeg, de pagina's tonen "[nog invullen]"). Hangt eraan: **P23** (Vercel Hobby of Pro).

## Onderzoek van vandaag

- [x] **O1** Onderzoek van zaterdag 12 december, "samenvatting van de week": verslag gemerged (#333, [verslag](onderzoek/2026-12-12-samenvatting-van-de-week.md)). De planner nam de drie voorstellen over in de backlog ("Ideeën uit onderzoek", 12.1 tot en met 12.3): de toeristenbelasting per 1 januari 2027 is taak 64 en staat vandaag als T2 (alleen tellen en lezen; de bedragen in het verslag zijn tweedehands uit een financieblog); de verwijzing naar het APV-register bij de wildkamperen-zin wacht (de FAQ zegt al dat de gemeente bepaalt); reserveren zichtbaar is gedaan als "alleen gekeken" (#336). Volgende onderzoek-run: zondag 13 december 03:17 Amsterdam, de controle van oude bevindingen; het rooster zegt daar "open vragen opnieuw proberen", en de verordeningen 2027 van Zwolle, Nunspeet, Ooststellingwerf en Teylingen zijn in het verslag nog open (zie [onderzoek/README.md](onderzoek/README.md)).
