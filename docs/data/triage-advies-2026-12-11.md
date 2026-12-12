# Triage-advies voor de wachtende voorstellen (11 december 2026)

> Bouwer 22:08 UTC, backlog 60. Doel: een advies per wachtend voorstel in de Triage Inbox, zodat doorlopen sneller gaat,
> **zonder iets goed of af te keuren** (R61: dat is een beheerbesluit). Het script `web/scripts/triage-advies.mjs` leest
> alleen (`public.updates_queue`, `public.places`, `private.page_texts`) en wijzigt niets: 0 wijzigingen in de data.

## Hoe het werkt

Per voorstel met status `pending` zet het script de voorgestelde waarde naast de bewaarde tekst van de plek en geeft een
van drie adviezen, steeds met een stuk van de tekst als bewijs (zonder e-mailadressen en telefoonnummers) of "geen citaat":

- **afwijzen**: alleen bij een voorstel om te **wissen**, en alleen als de tekst het veld nog noemt (een vertrektijd bij
  een vertrekwoord, een bedrag bij een kampeerwoord, "open … hele jaar", een seizoen met maanden).
- **goedkeuren na blik**: een nieuwe waarde die letterlijk in de tekst staat, of waarvan het citaat de waarde noemt, en die
  niet bij een verhuurwoord staat (chalet, huisje, caravan te huur, week of midweek).
- **nakijken**: al het andere, waaronder elk citaat van een andere bron dan de eigen website (veel Engelse citaten bij
  capaciteit, honden, water, stroom en afvalwater) en elk bedrag bij een verhuurwoord.

Gebruik: `node web/scripts/triage-advies.mjs` (samenvatting) of `--per-voorstel` (Markdown-tabel, 537 regels; staat niet
in git omdat hij bij elke run verandert). Eén unit-test: `web/tests/triage-advies.test.ts` (6 tests).

## Uitkomst (11 december, 22:20 UTC)

Voorstellen pending: 537, ouder dan 7 dagen: 338
| Veld | Totaal | Afwijzen | Goedkeuren na blik | Nakijken |
|---|---|---|---|---|
| departure (wissen) | 78 | 27 | 0 | 51 |
| price_eur | 78 | 0 | 49 | 29 |
| price_eur (wissen) | 42 | 35 | 0 | 7 |
| capacity | 37 | 0 | 9 | 28 |
| dogs | 35 | 0 | 0 | 35 |
| water | 34 | 0 | 0 | 34 |
| power | 33 | 0 | 0 | 33 |
| times_note | 32 | 0 | 0 | 32 |
| dump_station | 30 | 0 | 0 | 30 |
| checkout_until | 20 | 0 | 16 | 4 |
| open_all_year (wissen) | 20 | 0 | 0 | 20 |
| checkin_from | 19 | 0 | 18 | 1 |
| max_stay_nights | 16 | 0 | 2 | 14 |
| season (wissen) | 16 | 5 | 0 | 11 |
| price_note | 15 | 0 | 0 | 15 |
| price_extras (wissen) | 10 | 2 | 0 | 8 |
| checkin_until | 9 | 0 | 9 | 0 |
| season | 7 | 0 | 0 | 7 |
| departure | 3 | 0 | 0 | 3 |
| open_all_year | 1 | 0 | 0 | 1 |
| reservation | 1 | 0 | 0 | 1 |
| times_note (wissen) | 1 | 0 | 0 | 1 |

Totaal: afwijzen 69, goedkeuren na blik 103, nakijken 365

## Hoe goed is het advies?

Ik legde 10 willekeurige adviezen "afwijzen" naast hun tekst: **7 plausibel, 3 twijfelachtig** (Landal Rabbit Hill: de
tekst zegt dat voor de camping andere tijden gelden; een bedrag per week bij een tent; een tijd in een huurzin). Een eerste
versie van de regels had bij 4 van 8 de verkeerde zin als bewijs (fietsverhuur "het gehele jaar" voor open hele jaar, een
tent te huur, een kolom met jaarprijzen); die gevallen zijn eruit gehaald. **Gebruik "afwijzen" daarom als volgorde om na te
kijken, niet als besluit**: lees het bewijs en de site voor je afwijst. "Goedkeuren na blik" is niet gecontroleerd op de site.

## Wat dit niet doet

- Geen enkel voorstel is goedgekeurd, afgewezen of gewijzigd.
- Voorstellen zonder tekst in `private.page_texts` krijgen "nakijken".
- Het script weet niet of een zin over de kampeerplek of over verhuur gaat; een woordenlijst vangt dat maar deels op.
- Voorstellen van `ai-lezer` (checkin_from, checkin_until) staan op "goedkeuren na blik" als het citaat letterlijk in de tekst staat.
