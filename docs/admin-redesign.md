# Beheer: redesign (opdracht Patrick, 7 december 2026)

> **Stand 9 december 2026 (planner):** `main` had sinds 26 november al een eigen vernieuwd beheerdashboard (`admin_dashboard`, menu met wachtrijtellers, Datakwaliteit, tweestapsverificatie). Fase 1 hieronder (menu en overzicht) is daarom vervallen: dat van `main` geldt. Fase 2 tot en met 6 zijn overgenomen of af; de tellers op de tabbladen Reviews en Inzendingen komen sinds 8 december uit `admin_dashboard()` (`useQueueCounts` in `ui.tsx`). Daarna is de startpagina in zones gebouwd (sprintplan werkstroom A): **A1 kop en zeven zones en A2 statusbalk zijn gemerged (#252, #249) en A10 (autopilot) staat live; A3 (#253, #265), A4 (#269) en A8 (#271) zijn gemerged; A6 is gebouwd (bouwer 22:00)**. Wat nog openstaat, staat in de tabel "Werkstroom A: stand en volgorde" hieronder en in [`backlog.md`](backlog.md). De probleemlijst hieronder dateert van vóór de samenvoeging.

Doel: beheer voelt als één rustig werkblad. Eerst zie je wat aandacht nodig heeft, daarna de cijfers, daarna de
details. Het uiterlijk volgt de [stijlgids](stijlgids.md) (geen nieuwe kleuren of lettertypen); alleen de opbouw
verandert. Geen schema- of datawijzigingen nodig voor fase 1 en 2.

## Problemen nu

1. Veertien losse menu-items in één lijst, zonder volgorde of tellers. Je moet elk scherm openen om te zien of er werk ligt.
2. Het overzicht begint met cijfers, niet met wat je moet doen.
3. Elk scherm laadt zijn eigen cijfers; de tellers voor tickets, reviews, inzendingen en fouten zijn nergens zichtbaar.
4. Pagina's hebben een kop maar geen uitleg, en lege staten zeggen niet wat er normaal staat.
5. Grote schermen mengen laden, tonen en acties: op 9 december `admin/plekken/page.tsx` 531 regels, `admin/mission-control/page.tsx` 513 en de startpagina `admin/page.tsx` 548 regels. Opsplitsen staat in de backlog (taak 30, pas na A7 zodat er nooit twee werkers in `page.tsx` zitten).
6. Dezelfde RPC `admin_dashboard()` wordt dubbel opgehaald: op de startpagina in `shell.tsx:55` (menutellers) en `page.tsx:68`, op Reviews en Inzendingen in `shell.tsx:55` en `ui.tsx:146`. Een gedeelde provider (A8, backlog 24) lost dat op voordat `admin_plekken_zone()` een derde aanroep toevoegt. **Opgelost 9 december (A8, T5):** `DashboardProvider` in `ui.tsx` haalt het dashboard één keer per paginawissel op; startpagina, menu en tabbladtellers lezen daaruit ([meting](lab-meting-2026-12-09-beheer.md)).

## Fasen

| Fase | Inhoud | Status |
|---|---|---|
| 1 | Menu in vier groepen met live tellers, gedeelde overzichtsdata (één verzoek, elke 2 minuten), overzicht begint met "Vandaag" (wat aandacht nodig heeft) | ⏭️ vervallen, `main` was eerder (8 dec) |
| 2 | Gedeelde bouwstenen in `ui.tsx` (paginakop met uitleg `intro`, `Empty` met titel, `Loading`, `Segmented` als knoppengroep met `aria-pressed` en 44 px hoog, tellers op de tabbladen) toegepast op Inzendingen, Reviews, Support, Foto's | ✅ 7 dec (op Plekken, Vertrektijden, Dubbelen volgen in fase 3 en 4) |
| 3 | Plekken: drie weergaven met tellers (Alle plekken, Handmatig nakijken, Verdachte prijzen) in plaats van gestapelde blokken boven de lijst; filter op vertrekregel bekend of onbekend; rij toont "vertrekregel onbekend". Het bewerken blijft het bestaande zijpaneel met geschiedenis. Conflictenlijst volgt met Dataplan W4.1 | ✅ 7 dec |
| 4 | Vertrektijden (tellers per tabblad, uitleg inklapbaar) en Dubbelen (kop met uitleg, lege staat). Geen sneltoetsen: de kernbelofte bevestig je met een bewuste klik | ✅ 7 dec |
| 5 | Mission Control, Logs, Instellingen, FAQ, Statistieken: kop met uitleg, `Loading`, kaartkoppen op de stijlgidsstap `text-h3`. Het gezondheidsbord per kanaal (R64) en instellingen in groepen volgen met de back-up- en monitoringtaken | 🔄 deels 7 dec; rest in backlog 29 (wacht op P7) |
| 6 | Marketing en Statistieken: dezelfde kop en bouwstenen; grafieken volgens de dataviz-regels | ✅ 8 dec: kop met uitleg, lege staten met titel, h2 op `text-h3`, navigatie h-11 op alle marketingpagina's (ochtend); `Loading` op Statistieken; beide dagdiagrammen (Statistieken en Marketing > Vindbaarheid) hebben een leesregel bij aanwijzen, pijltjestoetsen (de waarden waren alleen met een muis te lezen) en "Als tabel"; reeks-logica in `lib/admin-stats.ts` met test |
| 7 | Rollen: support ziet alleen Werk-groep (hangt aan besluit rol support, README #1 en P7 in de backlog) | ⬜ |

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
| A6 | Lanceerzone uit `LANCERING.md` via een gegenereerde JSON | 🟡 gebouwd 9 december (bouwer 22:00), draft-PR naar `acceptatie`: de build schrijft `web/src/data/lancering.json` (niet in git), een test leest de docs streng ([schermafbeeldingen](review/a6/)) | 25 | n.v.t. (geen migratie) |
| A7 | Groei-zone met alleen bestaande bronnen | 🟡 gebouwd 10 dec (`admin_groei`, migratie `20261210030000` live na merge) | 26 | 25 |
| A5 | Updates-zone met GitHub (alleen lezen) | ⬜ | 28 | P18 (token in een Edge Function) |
| Fase 7 en A9 | Rollen en de overige schermen in dezelfde bouwstenen | ⬜ | 29 | P7 |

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
