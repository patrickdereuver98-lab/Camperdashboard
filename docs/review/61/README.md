# Backlog 61: axe met inhoud op zeven beheerschermen (11 december 2026)

Vervolg op [backlog 45](../45/README.md). Daar werden Datakwaliteit, Dubbelen, Foto's, Vertrektijden, Logs,
Statistieken en Marketing alleen leeg gemeten: zonder rijen bestaan de knoppen, tabellen en uitklapblokken niet, dus
meet axe ze ook niet.

## Wat er bij kwam

In [`web/e2e/admin-a11y.spec.ts`](../../../web/e2e/admin-a11y.spec.ts), groep "beheer: axe op schermen met inhoud":
per scherm één test met nep-data via dezelfde `nepDatabase` (namen als "Camperplaats De Wei", adressen op
`example.com`; geen echte gegevens). Elke test wacht op een stukje inhoud voordat axe meet.

| Scherm | Nep-data | Wat axe nu ook ziet |
|---|---|---|
| Datakwaliteit | `admin_overview` met alle velden | Acht tegels met links, balken, de bezoektabel, provincies, OSM met badge "bezig" |
| Dubbelen | `admin_duplicate_candidates`: één paar | De kaart met twee punten, de kaart van het paar met keuzeknoppen |
| Foto's | `place_photos` (één foto) en `user_trust_many` | Foto (een pixel, niets naar de echte opslag), link naar de plek, vertrouwensbadge, knoppen |
| Vertrektijden | `places_beheer` (één plek) en tellers uit `places` | Rij met website, telefoon, e-mail en de vijf controleknoppen |
| Logs | Een regel in elk van de vier logs | Alle vier tabbladen, met het uitklapblok "Details" open |
| Statistieken | `admin_stats` met totalen, dagen en lijsten | Tegels, de grafiek per dag, drie tabellen |
| Marketing | `seo_totals`, `marketing_traffic`, `content_items`, `campaigns`, `marketing_facts` | Google-tegels, bronnen met balken, content van deze week, budgetbalk, feitenbank |

De groep met inhoud draait nu in licht én donker (was alleen licht), dus ook de vijf schermen uit backlog 45 (FAQ,
Support, Inzendingen, Reviews, inloggen) worden nu in donker gemeten.

## Uitkomst

- 0 meldingen op alle zeven schermen, op 390 en 1440 px, licht en donker. Geen uitzonderingen, geen fixes nodig.
- Hele spec: 128 van 128 groen in 1,7 minuut (20 schermen leeg × 2 breedtes × 2 thema's, plus 12 schermen met inhoud ×
  2 breedtes × 2 thema's).
- Tegenproef: met tijdelijk lichtgrijze tekst (`text-line`) op een logregel faalt de Logs-test op `color-contrast`
  (2 van 2 rood); daarna teruggezet. De test meet dus echt de rijen.

## Review (code-reviewer, één ronde)

| Bevinding | Status |
|---|---|
| Blokkerend: Dubbelen toont een kaart die tegels, lettertypes en reliëf van `tiles.openfreemap.org` ophaalt; de test ging zo naar een externe dienst en kon de foutstaat of een halve kaart meten | Hersteld: die host krijgt in de test een 404 en de test wacht tot "Kaart laden…" weg is en de kaart er staat |
| Advies: Marketing wachtte alleen op content en budget; Google, bronnen en feitenbank konden stil leeg vallen | Hersteld: ook wachten op "Klikken", de bron "nieuwsbrief" en een feitenregel |
| Advies: Datakwaliteit en Statistieken wachtten op één element | Hersteld: ook een cel uit de bezoektabel en uit de zoeklijst |
| Nep-data-vormen, Logs-loop per tab, geen echte gegevens, foto's niet naar de echte opslag | Akkoord |

Na de review opnieuw: 128 van 128 groen; `npm run check`, `npm test` (942 van 942) en de offline build groen.
