# Beheer: redesign (opdracht Patrick, 7 december 2026)

> **Stand 13 december 2026 (planner):** alles uit werkstroom A is gemerged en gecontroleerd met `gh api`, ook de twee taken van 12 december: **68** (Triage Inbox met advies per voorstel, #343, migratie `20261212100000` live) en **72** (zesde lampje "Alarmmail" in de statusbalk, #345, migratie `20261212125000` live). Gemeten op 13 december: `private.alarm_run` heeft 29 rijen (elk uur een, de laatste van 04:34 UTC) en `private.github_stand` een momentopname van 04:34 UTC, dus de bewaker-scripts draaien. De inbox telt nu **652 wachtende voorstellen** (344 ouder dan 7 dagen; 51 bij een concept of verborgen plek; 537 een dag eerder): het advies helpt bij het doorlopen, maar zonder besluit P22 groeit hij door. Er blijven twee kleine beheertaken over, beide zonder wijziging van het ontwerp: **90** (een filter op de status van de plek in de Triage Inbox, met aantallen; raakt `inbox.tsx` en `tabel.ts`, eventueel `admin_triage_teksten()`) en **91** (lock-volgorde in `admin_apply_update` gelijk aan `apply_scrape`; alleen een migratie en een herbouwtest). Ze raken allebei de inbox; nooit twee werkers in dezelfde bestanden, dus eerst 90, dan 91, en elk met een eigen versienummer na een `ls web/supabase/migrations`. Na een ja op P22 komt er een knop om voorstellen met advies "afwijzen" in één keer af te wijzen (taak 94, onder "Daarna", alleen door Patrick, nooit automatisch). Fase 7 (rollen) vervalt tot na 1 januari; na de bevriezing van 19 december alleen fixes. Wat hieronder over 12 december staat, is de vorige stand.
>
> **Stand 12 december 2026 (planner):** werkstroom A is klaar en alles is gemerged (`gh api`, 12 december): **A5** (Updates-zone met een momentopname van GitHub, #319), **A9** (Support, Instellingen, Logs en Mission Control in dezelfde bouwstenen, #320), **30a** (`admin/plekken` 579 → 230 regels, #298), **30b** (`admin/mission-control` 513 → 47 regels, in twee PR's onder 800 regels: #313 en #314; #305 is vervangen), **45** (axe op 20 beheerroutes, #307) en **61** (axe met inhoud op zeven schermen, 128 van 128 groen, #322). Fase 7 (rollen) vervalt tot na 1 januari. Wat de bewaker nog moet doen: `web/scripts/github-stand.mjs` blijft elk uur schrijven (laatste momentopname 12 december 04:34 UTC, gecontroleerd) en `web/scripts/alarm.mjs` mag elk uur draaien. Twee kleine taken blijven voor het beheer: **68** (de Triage Inbox toont het advies per voorstel, zodat Patrick de 537 wachtende voorstellen sneller doorloopt) en **72** (een lampje voor de alarmmail in de statusbalk, want het adres is nog leeg en het dashboard zegt dat nu niet). Beide nieuw, zonder wijziging van het ontwerp. Meer beheerwerk is niet ingepland; na de bevriezing alleen fixes. Wat hieronder over 11 december staat, is de vorige stand.
>
> **Stand 11 december 2026 (planner, vorige stand):** alle drie de taken die nu kunnen staan als PR open en geen is gemerged: **30a** (#298, `admin/plekken` 579 → 230 regels, 810 gewijzigde regels), **30b** (#305, `admin/mission-control` per tabblad, 1.138 regels) en **45** (#307, axe op 20 beheerroutes, 261 regels, 90 van 90 groen). De bewaker merget boven 800 regels niet; #307 kan wel. Daarom splitst de bouwer #305 in twee PR's en brengt #298 onder 800, tenzij Patrick P27 met ja beantwoordt. Nieuw: taak 61, axe met inhoud op de zeven schermen die in #307 alleen leeg zijn gemeten. Verder ongewijzigd ten opzichte van 10 december:
>
> **Stand 10 december 2026 (planner):** `main` had sinds 26 november al een eigen vernieuwd beheerdashboard (`admin_dashboard`, menu met wachtrijtellers, Datakwaliteit, tweestapsverificatie). Fase 1 hieronder (menu en overzicht) is daarom vervallen: dat van `main` geldt. Fase 2 tot en met 6 zijn overgenomen of af; de tellers op de tabbladen Reviews en Inzendingen komen sinds 8 december uit `admin_dashboard()` (`useQueueCounts` in `ui.tsx`). Daarna is de startpagina in zones gebouwd (sprintplan werkstroom A): **A1, A2, A3 (beide delen), A4, A6, A7, A8 en A10 zijn gemerged** (#252, #249, #253, #265, #269, #274, #276, #271; A10 staat live sinds 8 december) en D2 voegde per leeskanaal het werk dat klaarstaat toe aan de statusbalk (#278). Wat nog openstaat: A5 (wacht op P18), fase 7 en A9 (wacht op P7), en de drie taken die nu zonder Patrick kunnen: schermen opsplitsen (backlog 30a en 30b) en axe-controle op alle beheerroutes (backlog 45). Zie de tabel "Werkstroom A: stand en volgorde" hieronder en [`backlog.md`](backlog.md). De probleemlijst hieronder dateert van vóór de samenvoeging.

Doel: beheer voelt als één rustig werkblad. Eerst zie je wat aandacht nodig heeft, daarna de cijfers, daarna de
details. Het uiterlijk volgt de [stijlgids](stijlgids.md) (geen nieuwe kleuren of lettertypen); alleen de opbouw
verandert. Geen schema- of datawijzigingen nodig voor fase 1 en 2.

## Problemen nu

1. Veertien losse menu-items in één lijst, zonder volgorde of tellers. Je moet elk scherm openen om te zien of er werk ligt.
2. Het overzicht begint met cijfers, niet met wat je moet doen.
3. Elk scherm laadt zijn eigen cijfers; de tellers voor tickets, reviews, inzendingen en fouten zijn nergens zichtbaar.
4. Pagina's hebben een kop maar geen uitleg, en lege staten zeggen niet wat er normaal staat.
5. Grote schermen mengen laden, tonen en acties: op 12 december (op `acceptatie`, `wc -l`) `admin/plekken/page.tsx` 230 regels (was 579; 30a, #298), `admin/mission-control/page.tsx` 47 (was 513; 30b, #313 en #314) en de startpagina `admin/page.tsx` 500 regels (de zones staan sinds A3 tot en met A7 in eigen bestanden). **Opgelost** op 11 december; een nieuwe splitsing van de startpagina is niet ingepland.
6. Dezelfde RPC `admin_dashboard()` wordt dubbel opgehaald: op de startpagina in `shell.tsx:55` (menutellers) en `page.tsx:68`, op Reviews en Inzendingen in `shell.tsx:55` en `ui.tsx:146`. Een gedeelde provider (A8, backlog 24) lost dat op voordat `admin_plekken_zone()` een derde aanroep toevoegt. **Opgelost 9 december (A8, T5):** `DashboardProvider` in `ui.tsx` haalt het dashboard één keer per paginawissel op; startpagina, menu en tabbladtellers lezen daaruit ([meting](lab-meting-2026-12-09-beheer.md)).

## Fasen

| Fase | Inhoud | Status |
|---|---|---|
| 1 | Menu in vier groepen met live tellers, gedeelde overzichtsdata (één verzoek, elke 2 minuten), overzicht begint met "Vandaag" (wat aandacht nodig heeft) | ⏭️ vervallen, `main` was eerder (8 dec) |
| 2 | Gedeelde bouwstenen in `ui.tsx` (paginakop met uitleg `intro`, `Empty` met titel, `Loading`, `Segmented` als knoppengroep met `aria-pressed` en 44 px hoog, tellers op de tabbladen) toegepast op Inzendingen, Reviews, Support, Foto's | ✅ 7 dec (op Plekken, Vertrektijden, Dubbelen volgen in fase 3 en 4) |
| 3 | Plekken: drie weergaven met tellers (Alle plekken, Handmatig nakijken, Verdachte prijzen) in plaats van gestapelde blokken boven de lijst; filter op vertrekregel bekend of onbekend; rij toont "vertrekregel onbekend". Het bewerken blijft het bestaande zijpaneel met geschiedenis. Conflictenlijst volgt met Dataplan W4.1 | ✅ 7 dec |
| 4 | Vertrektijden (tellers per tabblad, uitleg inklapbaar) en Dubbelen (kop met uitleg, lege staat). Geen sneltoetsen: de kernbelofte bevestig je met een bewuste klik | ✅ 7 dec |
| 5 | Mission Control, Logs, Instellingen, FAQ, Statistieken: kop met uitleg, `Loading`, kaartkoppen op de stijlgidsstap `text-h3`. Het gezondheidsbord per kanaal (R64) en instellingen in groepen volgen met de back-up- en monitoringtaken. Per leeskanaal het werk dat klaarstaat staat sinds 10 december in de statusbalk (D2, #278) | ✅ 11 dec: de rest is A9 (backlog 29, #320) |
| 6 | Marketing en Statistieken: dezelfde kop en bouwstenen; grafieken volgens de dataviz-regels | ✅ 8 dec: kop met uitleg, lege staten met titel, h2 op `text-h3`, navigatie h-11 op alle marketingpagina's (ochtend); `Loading` op Statistieken; beide dagdiagrammen (Statistieken en Marketing > Vindbaarheid) hebben een leesregel bij aanwijzen, pijltjestoetsen (de waarden waren alleen met een muis te lezen) en "Als tabel"; reeks-logica in `lib/admin-stats.ts` met test |
| 7 | Rollen: support ziet alleen Werk-groep | ⏭️ vervalt tot na 1 januari (besluit Patrick 11 december: support is voorlopig hij zelf) |

## Startpagina in zones (A1, 9 december 2026)

Volgorde van boven naar beneden, elk met een h2 en een regel uitleg (`ZONES` in `web/src/lib/admin-kop.ts`):

1. **Kop**: begroeting en datum (Nederlandse tijd, uit `generated_at`), stand ("Alles in orde", storingen of aandachtspunten), Vernieuwen.
2. **Statusbalk** (A2): vijf lampjes met reden.
3. **Zonenavigatie**: ankers naar de zones; teller bij Vandaag te doen (open werk) en Gezondheid (problemen).
4. **Vandaag te doen**: werkvoorraad per wachtrij, grootste eerst.
5. **Gezondheid**: diensten en API's, geplande taken, fouten en waarschuwingen.
6. **Plekken**: kerncijfers, recente besluiten, links naar Plekken, Datakwaliteit en Dubbelen (A3 voegt trends toe).
7. **Support**: per soort aantal en oudste, "te laat" voor meldingen via Meld inhoud (A4), en de vijf laatst binnengekomen items.
8. **Groei**: vijf getallen (bezoeken, paginaweergaven, zoekopdrachten, doorkliks, routes) over 7 of 30 dagen met de vorige periode ernaast, uit `admin_groei()` (A7, alleen `events` en `consent_log`); daaronder de links naar Statistieken en Marketing. Search Console pas met het domein (P1).
9. **Updates**: wat de bouwers doen (A10) en updates van pakketten (A5 voegt GitHub toe).
10. **Lancering**: dagen tot 1 januari 2027, per fase van `LANCERING.md` een balk met klaar, bezig en open, en de besluiten die de backlog vooraan zet, met links naar het lanceerplan en de backlog (A6: alles uit `web/src/data/lancering.json`, die de build maakt met `scripts/lancering-json.mjs`).

Panelen binnen een zone hebben een h3.

## Werkstroom A: stand en volgorde (9 december 2026, 22:00)

De bouwer pakt ze van boven naar beneden; elke taak die `admin/page.tsx` raakt, wacht op de vorige (nooit twee werkers in
dezelfde bestanden). Taaknummers verwijzen naar [`backlog.md`](backlog.md).

| Stap | Inhoud | Stand | Backlog | Hangt aan |
|---|---|---|---|---|
| A1 | Kop en zeven zones | ✅ gemerged 9 december (#252) | n.v.t. | n.v.t. |
| A2 | Statusbalk (site, lezing, back-up, deploy, fouten) | ✅ gemerged 9 december (#249), migratie live; back-up en deploy grijs | n.v.t. | P13 voor back-up en deploy |
| A10 | Autopilot in het dashboard | ✅ live sinds 8 december | n.v.t. | n.v.t. |
| A3 deel 1 | Dagstand per plekkengetal, cron, RPC `admin_plekken_zone()` | ✅ gemerged 9 december (#253), migratie en cron live | n.v.t. | n.v.t. |
| A3 deel 2 | Plekken-zone tonen met trend van 14 dagen en klik naar de gefilterde lijst | ✅ gemerged 9 december (#265) | 17 | n.v.t. (geen migratie) |
| A4 | Support- en inboxzone: aantal en oudste per soort | ✅ gemerged 9 december (#269) | 18 | n.v.t. (geen migratie); P17 voor termijnen van de andere soorten |
| A8 | Eén aanroep van `admin_dashboard()` per paginawissel, meting van het beheer op 390 px | ✅ gemerged 9 december (#271): `DashboardProvider` in de shell, 2 naar 1 aanroep op `/admin` en `/admin/reviews`, LCP en TBT gelijk ([meting](lab-meting-2026-12-09-beheer.md)) | 24 | n.v.t. |
| A6 | Lanceerzone uit `LANCERING.md` en de backlog via een gegenereerde JSON | ✅ gemerged 9 december (#274): de build schrijft `web/src/data/lancering.json` (niet in git), een test leest de docs streng ([schermafbeeldingen](review/a6/)). Houd de vorm van "Wacht op Patrick" in de backlog aan; de zone toont de stand van de docs in de gebouwde versie, op productie pas na de doorzet | 25 | n.v.t. (geen migratie) |
| A7 | Groei-zone met alleen bestaande bronnen | ✅ gemerged 10 december (#276): vijf tegels over 7 of 30 dagen met de vorige periode ernaast, uit `admin_groei()` (alleen `events` en `consent_log`); migratie `20261210030000` staat live ([schermafbeeldingen](review/a7/)) | 26 | 25 |
| A5 | Updates-zone met GitHub (alleen lezen) | ✅ gemerged 11 december (#319): paneel "GitHub" in de Updates-zone met open PR's (CI, merge-stand, regels met de grens van 800), de laatste 5 deploys naar productie en Dependabot, uit de momentopname `admin_github_stand()` (migratie `20261211140000`, script `web/scripts/github-stand.mjs`); leeftijd erbij, ouder dan 3 uur grijs. Dependabot-meldingen staan uit in de repo (HTTP 403, P4): de zone toont dat als reden, niet als 0. Laatste momentopname in de database: 12 december 04:34 UTC | 28 | n.v.t. (besloten 11 december: momentopname door de bewaker, geen token in een Edge Function) |
| A9 (fase 7 vervalt) | De overige schermen (Support, Instellingen, Logs, Mission Control) in dezelfde bouwstenen | ✅ gemerged 11 december (#320): `Loading` tijdens het ophalen, `Empty` met titel op alle lijsten, tellers uit `admin_dashboard()` op de tabbladen (Support: Actief; Mission Control: Kandidaten; de Triage Inbox niet, want die groepeert voorstellen per inzending), kop met uitleg op Mission Control, Support-detail op `text-h3` en tikdoelen van 44 px, zoekveld op Logs met naam; e2e `admin-bouwstenen.spec.ts` | 29 | n.v.t. |
| Opsplitsen | `admin/plekken/page.tsx` (579 regels) en `admin/mission-control/page.tsx` (513) in laden, tonen en acties, gedrag gelijk | ✅ gemerged 11 december: plekken in 30a (#298: 579 → 230 regels, `editor.tsx`, `geschiedenis.tsx`, `onderdelen.tsx`, `types.ts`); mission-control in twee PR's onder 800 regels (30b, #313 en #314): deel 1 Triage Inbox en Kandidaten (`inbox.tsx`, `kandidaten.tsx`, `tabel.ts`), deel 2 Logboeken, Updates en de e2e-spec (`page.tsx` nu 47 regels, de tabellen zonder knop met het toetsenbord te scrollen, axe 0 op de vier tabbladen) | 30a, 30b | niets |
| Axe | Een e2e-spec die elke beheerroute op 390 en 1440 px met axe doorloopt | ✅ gemerged 11 december (#307, 261 regels): 20 routes × 2 breedtes × licht en donker, 90 van 90 groen, 3 meldingen hersteld (tekstvak zonder naam op Instellingen, contrast van de gele `Badge` in 17 schermen, een testsessiefout op Marketing Studio) | 45 | niets |
| Axe met inhoud | De zeven schermen die in #307 alleen leeg zijn gemeten (Datakwaliteit, Dubbelen, Foto's, Vertrektijden, Logs, Statistieken, Marketing) met een rij nep-data: 0 meldingen, licht en donker ([verslag](review/61/README.md)) | ✅ gemerged 11 december (#322): 128 van 128 groen, geen fixes nodig | 61 | niets |
| Advies in de Triage Inbox | Het advies per voorstel (afwijzen, goedkeuren na blik, nakijken) met het bewijs, filter op advies en op ouder dan 7 dagen; alleen weergave, geen automatisch besluit | ✅ gemerged 12 december (#343, taak 68; migratie `20261212100000` live). Eerdere stand, 12 december: 537 voorstellen wachten, 338 ouder dan 7 dagen; het script `triage-advies.mjs` geeft nu alleen een Markdown-tabel. De regels lezen `private.page_texts`, die de browser niet leest: een RPC met `is_admin()` | 68 | niets (P22 gaat over wat de bewaker zelf mag) |
| Lampje alarmmail | Statusbalk toont of de alarmmail kan uitgaan (geen adres, laatste run, laatste mail), nooit het adres zelf | ✅ gemerged 12 december (#345, taak 72; migratie `20261212125000` live; oranje "Geen adres ingesteld" zolang P24 open staat). Eerdere stand, 12 december: `private.alarm_instelling.adres` is leeg en `private.alarm_run` heeft 1 rij; het dashboard zegt daar niets over | 72 | P24 (het adres); zonder rij blijft het lampje grijs |
| Filter op plekstatus in de Triage Inbox | Filter (alle, gepubliceerd, concept, verborgen) met aantallen naast de filters van taak 68; niets wordt verborgen of beslist | ⬜ nieuw 13 december: van 652 wachtende voorstellen horen er 51 (7,8%) bij een concept of verborgen plek (SQL, 13 december) | 90 | niets |
| Lock-volgorde `admin_apply_update` | Eerst `places` locken, dan de queue-rijen in vaste volgorde, daarna `status` opnieuw controleren; herbouwtest | ⬜ opgemerkt bij de review van 75 (12 december); niet gemeten of een deadlock ooit voorkwam | 91 | 90 (zelfde inbox, aparte migratie) |

**Volgorde vanaf 13 december:** 90, dan 91 (68 en 72 zijn gemerged). *Eerdere volgorde, 12 december:* niets in werkstroom A wacht nog op Patrick. Eerst 68 (raakt `mission-control/inbox.tsx` en een RPC; na de taak van vandaag die een migratie maakt, zodat de versienummers niet botsen), daarna 72 (raakt de statusbalk en `admin_dashboard()`); nooit twee werkers in dezelfde bestanden. Alles wat de bouwer nieuw maakt blijft onder 800 gewijzigde regels. Wat een taak aan data of cijfers toont, komt uit een RPC of tabel die in de code genoemd staat; zonder bron een eerlijke lege staat. Na 19 december gelden alleen fixes.

Waarom deze volgorde: A3 deel 2 heeft de historie nodig die pas bestaat zodra de migratie live is (de trend begint op die
dag, dus uitstel kost trend); A4 en A6 gebruiken gegevens die er al zijn; A8 staat vóór A6 en A7 omdat elke zone anders
een aanroep toevoegt aan een pagina die nu al twee keer dezelfde RPC ophaalt.

## Menu (fase 1)

- **Werk:** Overzicht, Inzendingen, Reviews, Support, Foto's, Vertrektijden
- **Data:** Plekken, Dubbelen, FAQ
- **Groei:** Marketing, Statistieken
- **Systeem:** Mission Control, Logs, Instellingen

Tellers (uit `admin_overview`): Support = open tickets, Reviews = te keuren, Inzendingen = nieuw, Logs = fouten in 24 uur.
Een teller is een getal in een kleine badge, alleen als het groter is dan nul.

## Regels voor elke fase

Tikdoelen ≥ 44 px, tekst ≥ 14 px, toetsenbord en schermlezer werken, mobiel eerst, Nederlands, lege staat met uitleg.
Werk dit document en `docs/specs/03-app-flow.md` bij in dezelfde commit.
