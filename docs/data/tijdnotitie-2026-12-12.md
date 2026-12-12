# Verouderde tijdnotities nagelopen (12 december 2026)

> Bouwer 14:00, backlog 79 (open rest van 46c, [verslag 46c](vertrek-ai-citaten-2026-12-12.md)). De tijdnotitie
> (`times_note`) is de bronzin achter de vertrektijd. Hij staat niet op de site, alleen in Beheer ("Bron vertrektijden").
> Bij een deel van de plekken noemde de notitie een andere tijd dan de vertrektijd, meestal die van een huisje of de
> aankomsttijd. Per plek is de bewaarde paginatekst (`private.page_texts`) gelezen. Elke nieuwe notitie is een
> letterlijk citaat uit die tekst, en onbekend blijft leeg.

## Regel

Een plek staat op de lijst als ze gepubliceerd is, de vertrekregel "vast" met een tijd heeft, en de notitie wel tijden
noemt maar niet de vertrektijd (12:00, 12.00, 12 uur en 12u tellen als dezelfde tijd). Op 12 december 14:05 UTC waren
dat **64** van de 1.669 gepubliceerde plekken met een notitie. De bredere regel (de notitie noemt naast de vertrektijd
ook een andere tijd, bijvoorbeeld "safaritenten 11.00 uur") raakt 307 plekken. Dat is meestal juist: de zin noemt beide
tijden. Die plekken zijn niet aangeraakt.

## Uitkomst

| | Aantal |
|---|---|
| Plekken op de lijst | 64 |
| Notitie vervangen door de vertrekzin van de eigen site, tijd klopte | **54** |
| Tijd rechtgezet met citaat, notitie erbij | **1** (De Portlander 12:00 → 11:00) |
| Niet te beslissen uit de bewaarde tekst, ongewijzigd | 9 (zie onder) |
| Bij de natelling erbij: notitie zonder tijd die geen vertrekzin was | 2 (Loverendale bijgewerkt, De Lathmer geleegd) |
| Van gepubliceerd naar concept | **0** (droge proef in een teruggedraaide transactie: 2.507 vóór en na; live opnieuw geteld) |
| Vertrekcontrole leeggemaakt | **0**: geen van de 57 rijen in de back-up heeft een `departure_checked_at` (SQL, 12 december). Het hoofdscript zet een controle terug als de trigger hem leegt (backlog 75); die stap is niet droog beproefd, en de aanvulling heeft hem niet |

Back-up vóór de wijziging: `private.b79_tijdnotitie_20261212` (57 rijen: status, vertrekregel, tijd, notitie,
controle, sources; RLS aan, geen rechten voor `anon` en `authenticated`). Terugzetten: zie de kop van
[`correcties.sql`](tijdnotitie-2026-12-12/correcties.sql). Dat bestand is gemaakt door
[`besluiten.py`](tijdnotitie-2026-12-12/besluiten.py), met per plek het citaat en de reden. Elke update controleert
eerst in de database dat het citaat letterlijk in de bewaarde tekst staat en dat de oude tijd er nog staat. Daarna:
[`correcties-aanvulling.sql`](tijdnotitie-2026-12-12/correcties-aanvulling.sql). Bij alle 57 staat `times_note` (en
bij De Portlander ook `checkout_until`) in `sources.beheer`, dus een volgende lezing zet er niets stil overheen (R61).
De back-up mag weg na 12 maart 2027.

## Wat de oude notitie was

Geteld uit de redenen in `besluiten.py` (55 plekken uit de hoofdronde):

| Soort | Plekken |
|---|---|
| Ging over aankomen of inchecken, niet over vertrek | 22 |
| Tijd van een huisje, chalet, safaritent, appartement of verhuurcaravan | 15 |
| Tarief- of toeslagregel (kort verblijf, tent voor wandelaars, laat vertrek, Relax-tijden) | 7 |
| Ging over afrekenen, aanmelden of de faciliteiten op de vertrekdag | 5 |
| Algemene tekst van de keten of de algemene voorwaarden | 3 |
| Twee tijden voor een kampeermiddel op de site | 2 |
| De tijd zelf was verouderd (De Portlander) | 1 |

Twee plekken hebben op de site twee tijden die allebei voor een kampeermiddel gelden. Daar is de tijd voor de camper
gekozen, want daar gaat VrijStaan over: Alkenhaer (camperplaats 12:00, kampeerplaats 10:00) en De Hane (camperpagina
12:00, tarieven voor caravan en tent 11:30). Bij Urban Camperspot noemt het informatieblok "Check-out tot 10.00 uur" en
artikel 6.1 van de voorwaarden 12:00. Het blok van de plek zelf gaat voor (zoals bij De Duin in 46c). De tijd blijft
10:00.

## De Portlander: tijd rechtgezet

`de-portlander-nieuw-heeten` stond op 12:00 uit een voorstel van de AI-lezer van 21 november ("dient uiterlijk om
12.00 uur op de dag van vertrek vrijgemaakt te worden"). Die zin staat niet meer in de bewaarde tekst van 11 december.
De site zegt nu bij de vragen over de kampeerplek: "Je bent welkom vanaf 15:00 uur. Op de dag van vertrek vragen we je
om uiterlijk 11:00 uur uit te checken". De oude notitie zei hetzelfde ("vóór 11.00 uur uit te checken"). Nu 11:00, met
slot. De aankomsttijd (14:00 bij ons, 15:00 op de site) is niet aangeraakt: die viel buiten deze taak.

## Niet te beslissen (ongewijzigd)

| Plek | Tijd | Waarom niet |
|---|---|---|
| `europarcs-maasduinen-belfeld` | 10:00 | De tekst noemt alleen "Check-out Accommodaties: uitchecken vóór 10.00 uur", geen tijd voor een kampeerplaats |
| `vakantiepark-hunzedal-borger`, `roompot-kamperland` | 10:00 | Algemene tekst van de keten ("Meestal moet je het verblijf om 10.00 uur hebben verlaten"). De tijd per park staat op de Parkinfo-pagina, die niet bewaard is. De oude notitie ("De kampeerplaatsen hoef je pas om 11.00 uur te verlaten") staat niet meer in de tekst |
| `hoeve-heikant-bladel` | 11:00 | De nieuwe tekst (12 december, 2.485 tekens) noemt geen vertrektijd meer |
| `vakantiepark-de-sikkenberg-onstwedde` | 12:00 | De nieuwe tekst noemt alleen "Laat vertrek Pinksteren (tot 19.00 ipv 10.00)" |
| `okkernoot-swolgen` | 12:00 | Alleen "Net als bij vertrek na 12.00u". De oude notitie ("Uitchecktijd: voor 11.00u") staat er niet meer in |
| `camping-otterberg-wijster` | 12:00 | Wacht op Patrick (T5, #339): geen kampeerplaats op de site |
| `camperplaats-heusden-heusden` | 13:00 | Twee pagina's: 12:00 en 13:00 (T5, #339) |
| `t-zwammetje-gennep` | 12:00 | Geen vertrekzin in de bewaarde tekst, controle "bevestigd" met slot (T5, #339) |

Hunzedal, Roompot en Sikkenberg zijn de beste kandidaten voor een gerichte lezing of de steekproef. Daar kan de tijd
zelf fout zijn (10:00 is bij deze ketens meestal de tijd van een huisje).

## Bijvangst: websites met casinospam

De Lathmer (`landgoedcamping-de-lathmer-wilp`, gepubliceerd) had als notitie "De beste casino's bieden meerdere
contactmogelijkheden en zijn 24/7 bereikbaar". De bewaarde tekst van campingdelathmer.nl (20 november) is helemaal een
casinopagina (22 keer "casino"), en live gaf de site op 12 december een 500. De notitie is geleegd. De vertrektijd
(12:00, slot van beheer) en de website zijn niet aangeraakt. In de bewaarde teksten staat bij nog 8 plekken 5 keer of
vaker "casino": Slutkeboer (gepubliceerd; een echte campingpagina met een spamkop erin) en 7 concepten. Een link naar
zo'n site op een plekpagina is slecht voor de bezoeker. Dat staat als punt in de backlog ("Opgemerkt").

## Opnieuw draaien

Niet nodig. Om de stand te tellen (gepubliceerd, vast, notitie noemt tijden maar niet de vertrektijd):

```sql
select count(*) from public.places where status = 'published' and departure = 'vast' and checkout_until is not null
  and times_note ~ '\d' and times_note !~ (split_part(checkout_until, ':', 1)::int::text || '[:.]' ||
  split_part(checkout_until, ':', 2) || '|' || split_part(checkout_until, ':', 1)::int::text || ' ?(uur|u\M)');
```

Na de wijziging: 13. Dat zijn de 9 hierboven en 4 notities in het Duits ("12 Uhr", "11 Uhr") of in hoofdletters
("12 UUR") die wel kloppen. Vóór de aanvulling waren het er 15: Loverendale ("Melktap 24/7 geopend") en De Lathmer
vielen erin omdat de telling "24/7" als tijd ziet.
