# Beheer: redesign (opdracht Patrick, 7 december 2026)

> **Stand 8 december:** `main` had sinds 26 november al een eigen vernieuwd beheerdashboard (`admin_dashboard`, menu met wachtrijtellers, Datakwaliteit, tweestapsverificatie). Fase 1 hieronder (menu en overzicht) is daarom vervallen: dat van `main` geldt. Fase 2 tot en met 5 (uitleg, lege staten, `Loading`, `Segmented`, weergaven op Plekken, tellers op Vertrektijden) zijn wel overgenomen. De tellers op de tabbladen Reviews en Inzendingen komen sinds 8 december uit `admin_dashboard()` (`useQueueCounts` in `ui.tsx`). De probleemlijst hieronder dateert van vóór de samenvoeging.

Doel: beheer voelt als één rustig werkblad. Eerst zie je wat aandacht nodig heeft, daarna de cijfers, daarna de
details. Het uiterlijk volgt de [stijlgids](stijlgids.md) (geen nieuwe kleuren of lettertypen); alleen de opbouw
verandert. Geen schema- of datawijzigingen nodig voor fase 1 en 2.

## Problemen nu

1. Veertien losse menu-items in één lijst, zonder volgorde of tellers. Je moet elk scherm openen om te zien of er werk ligt.
2. Het overzicht begint met cijfers, niet met wat je moet doen.
3. Elk scherm laadt zijn eigen cijfers; de tellers voor tickets, reviews, inzendingen en fouten zijn nergens zichtbaar.
4. Pagina's hebben een kop maar geen uitleg, en lege staten zeggen niet wat er normaal staat.
5. Grote schermen (plekken 506 regels, mission control 510 regels) mengen laden, tonen en acties.

## Fasen

| Fase | Inhoud | Status |
|---|---|---|
| 1 | Menu in vier groepen met live tellers, gedeelde overzichtsdata (één verzoek, elke 2 minuten), overzicht begint met "Vandaag" (wat aandacht nodig heeft) | ⏭️ vervallen, `main` was eerder (8 dec) |
| 2 | Gedeelde bouwstenen in `ui.tsx` (paginakop met uitleg `intro`, `Empty` met titel, `Loading`, `Segmented` als knoppengroep met `aria-pressed` en 44 px hoog, tellers op de tabbladen) toegepast op Inzendingen, Reviews, Support, Foto's | ✅ 7 dec (op Plekken, Vertrektijden, Dubbelen volgen in fase 3 en 4) |
| 3 | Plekken: drie weergaven met tellers (Alle plekken, Handmatig nakijken, Verdachte prijzen) in plaats van gestapelde blokken boven de lijst; filter op vertrekregel bekend of onbekend; rij toont "vertrekregel onbekend". Het bewerken blijft het bestaande zijpaneel met geschiedenis. Conflictenlijst volgt met Dataplan W4.1 | ✅ 7 dec |
| 4 | Vertrektijden (tellers per tabblad, uitleg inklapbaar) en Dubbelen (kop met uitleg, lege staat). Geen sneltoetsen: de kernbelofte bevestig je met een bewuste klik | ✅ 7 dec |
| 5 | Mission Control, Logs, Instellingen, FAQ, Statistieken: kop met uitleg, `Loading`, kaartkoppen op de stijlgidsstap `text-h3`. Het gezondheidsbord per kanaal (R64) en instellingen in groepen volgen met de back-up- en monitoringtaken | 🔄 deels 7 dec |
| 6 | Marketing en Statistieken: dezelfde kop en bouwstenen; grafieken volgens de dataviz-regels | ✅ 8 dec: kop met uitleg, lege staten met titel, h2 op `text-h3`, navigatie h-11 op alle marketingpagina's (ochtend); `Loading` op Statistieken; beide dagdiagrammen (Statistieken en Marketing > Vindbaarheid) hebben een leesregel bij aanwijzen, pijltjestoetsen (de waarden waren alleen met een muis te lezen) en "Als tabel"; reeks-logica in `lib/admin-stats.ts` met test |
| 7 | Rollen: support ziet alleen Werk-groep (hangt aan besluit rol support, README #1) | ⬜ |

## Startpagina in zones (A1, 9 december 2026)

Volgorde van boven naar beneden, elk met een h2 en een regel uitleg (`ZONES` in `web/src/lib/admin-kop.ts`):

1. **Kop**: begroeting en datum (Nederlandse tijd, uit `generated_at`), stand ("Alles in orde", storingen of aandachtspunten), Vernieuwen.
2. **Statusbalk** (A2): vijf lampjes met reden.
3. **Zonenavigatie**: ankers naar de zones; teller bij Vandaag te doen (open werk) en Gezondheid (problemen).
4. **Vandaag te doen**: werkvoorraad per wachtrij, grootste eerst.
5. **Gezondheid**: diensten en API's, geplande taken, fouten en waarschuwingen.
6. **Plekken**: kerncijfers, recente besluiten, links naar Plekken, Datakwaliteit en Dubbelen (A3 voegt trends toe).
7. **Support**: binnenkomend (A4 voegt termijnen en de oudste per soort toe).
8. **Groei**: links naar Statistieken en Marketing; cijfers pas met A7 en alleen met bron.
9. **Updates**: wat de bouwers doen (A10) en updates van pakketten (A5 voegt GitHub toe).
10. **Lancering**: dagen tot 1 januari 2027 en links naar het lanceerplan en de backlog (A6 haalt de voortgang uit één bron).

Panelen binnen een zone hebben een h3.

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
