# Backlog 45: axe op alle beheerschermen (11 december 2026)

Nieuwe spec [`web/e2e/admin-a11y.spec.ts`](../../../web/e2e/admin-a11y.spec.ts). Wat hij doet:

- Alle 20 beheerroutes onder `web/src/app/admin/` (de 14 uit de backlog plus de overzichtspagina en de vijf
  marketingpagina's: campagnes, content, kalender, studio, vindbaarheid).
- Elk scherm op 390 px (project `mobile`) en 1440 px (project `desktop`), in licht en donker.
- Axe met WCAG 2.1 A en AA (dezelfde tags als `admin-overzicht.spec.ts`) en geen zijwaarts scrollen.
- De database is nagemaakt: tabellen geven een lege lijst, RPC's een lege vorm. Dat meet het scherm zelf (koppen,
  labels, knoppen, contrast). Omdat lege lijsten geen formulieren en rijen tonen, staan er vijf schermen ook met
  inhoud in: FAQ met het formulier "Nieuwe vraag", Support met een geopend bericht en het antwoordvak, Inzendingen met
  een correctie, Reviews met een review die wacht, en het inlogscherm zonder sessie.
- Inhoud per zone blijft in de specs per scherm (`admin-overzicht`, `admin-statusbalk`, `admin-een-aanroep`, en na
  30a en 30b `admin-plekken` en `admin-mission-control`).

## Uitkomst

Eerste ronde (code van `acceptatie` op 11 december 04:00 UTC): 3 meldingen, alle drie hersteld. Uitzonderingen: geen.

| Scherm | Melding | Oorzaak | Herstel |
|---|---|---|---|
| Instellingen (390 en 1440 px) | `label`: tekstvak zonder naam | Het tekstvak voor de mededeling bovenaan de site had alleen een kop erboven | `aria-labelledby` naar die kop; niets zichtbaar veranderd |
| Support met geopend bericht (1440 px) | `color-contrast` 3,69:1 (nodig 4,5:1) | Gele `Badge` in `ui.tsx`: ember (`#b9592a`) op ember-tint (`#f6e2d3`). Dezelfde fout vond PR #305 bij Mission Control en liet hem voor deze taak liggen; de badge staat in 17 beheerschermen | Tekst van de gele badge in inkt (`text-ink`, ruim boven 4,5:1); de tint blijft. Het enige zichtbare verschil van deze taak |
| Marketing, Studio | JavaScript-fout in de pagina (geen axe) | De testsessie schreef met een init-script in `localStorage`, ook in het voorbeeld-iframe (`sandbox="allow-scripts"`), dat geen opslag mag | `signIn` in `e2e/session.ts` vangt die fout af; de site zelf heeft deze fout niet |

Eindstand na de review: 90 van 90 tests groen (20 schermen × 2 breedtes × 2 thema's, plus 5 schermen met inhoud × 2
breedtes), in 1,1 minuut. Samen met `admin-overzicht`, `admin-statusbalk`, `admin-een-aanroep`, `auth` en `a11y`: 258 van
258 groen.

## Review (code-reviewer, één ronde)

| Bevinding | Status |
|---|---|
| Blokkerend: de spec wachtte op "een h1", en de poortschermen van de shell hebben er ook een. Zo kon axe een verkeerd scherm meten en toch groen geven | Hersteld: per route de eigen kop. Dat bracht drie vals groene schermen aan het licht: Overzicht, Datakwaliteit en Marketing vielen met een lege lijst als nep-antwoord op "Er ging iets mis". De RPC's met één object (`admin_overview`, `admin_plekken_zone`, `admin_groei`, `admin_stats`, `admin_pipeline`, `marketing_facts`, `marketing_traffic`) geven nu `null`, zoals de database zonder gegevens. Daarna alle drie schoon |
| Laadstaat `Laden…` (`<Loading>`) werd niet afgewacht | Hersteld |
| Inlogtest ging naar de echte Supabase | Hersteld: alles naar Supabase krijgt 401 |
| Schrijfacties zouden onopgemerkt blijven | Hersteld: elke POST, PATCH of DELETE op een tabel laat de test falen. Uitgezonderd `user_*` (de reis van de ingelogde gebruiker synchroniseert overal) |
| Breedte alleen op `<html>` gemeten | Hersteld: ook `body` |
| Fixes in `instellingen`, `ui.tsx`, `session.ts` | Akkoord |

## Niet in deze taak

- Plekken en Mission Control worden in #298 (30a) en #305 (30b) opgesplitst, met een eigen axe-spec. Hier zijn ze
  alleen in de lege stand gemeten (schoon); hun bestanden zijn niet aangeraakt. #305 meldt een `sr-only`-kop in een
  scrollkader die Mission Control met inhoud op 390 px liet scrollen; dat herstel zit in #305.
- Schermen met inhoud buiten de vijf hierboven (Datakwaliteit, Dubbelen, Foto's, Vertrektijden, Logs, Statistieken,
  Marketing) zijn alleen leeg gemeten. Een volgende ronde kan per scherm een rij nep-data toevoegen in dezelfde spec.

## Vervolg: de zeven schermen met inhoud (backlog 61, 11 december 2026)

Dezelfde spec, onderaan: Datakwaliteit, Dubbelen, Foto's, Vertrektijden, Logs (alle vier de tabbladen), Statistieken en
Marketing, elk met een rij nep-data (verzonnen namen en getallen in de test, niets uit de database), op 390 en 1440 px,
in licht en donker: **28 tests, 28 groen, 0 meldingen en geen zijwaarts scrollen, geen uitzonderingen.** Er is geen
code van een scherm veranderd. Elke test wacht eerst op een zichtbare tekst uit de nep-data, zodat een leeg scherm niet
als schoon telt.
