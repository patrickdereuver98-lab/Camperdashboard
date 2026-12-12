# Prijs gelijk aan een toeslag nagelopen (12 december 2026)

> Bouwer 00:00, backlog taak 46 (prijsdeel; B6 rest, LANCERING 1.2). Vervolg op [verdachte prijzen](verdachte-prijzen-2026-12-09.md)
> (9 december), waar "45 gepubliceerde plekken hebben een nachtprijs gelijk aan een toeslag (32 vastgezet)" open bleef.
> Per plek de eigen site gelezen (live, of de opgeslagen tekst in `private.page_texts` als de site niet antwoordde);
> elke waarde met een letterlijk citaat, anders leeg. Vaste regel: prijzen met alle toeslagen.

## Uitkomst

| | Aantal |
|---|---|
| Gepubliceerde plekken met een nachtprijs gelijk aan een toeslag (12 december 00:05 UTC) | **39** (26 met slot op de prijs, 13 zonder) |
| Gecorrigeerd met citaat | **30** |
| waarvan de nachtprijs zelf anders | 6 (Tellershoeve, Bij Boer Jos, De Sprink, Elperhof, De Boskamp, De Huifkar) |
| waarvan de prijs voor 2 personen ook als toeslag "Per persoon" of "Extra persoon" stond | 23 |
| waarvan prijs en toeslag uit een ander blok kwamen (trekkersplaats, tiny house, chalet, extra persoon) | 4 (Tellershoeve, Elperhof, Bij Boer Jos, Zandhorst) |
| waarvan de prijs per persoon als "Extra persoon" stond (bij De Krammer met het verkeerde bedrag: de standplaatsprijs € 8 in plaats van € 7 per persoon) | 3 (In het Fruit, De Groene Donk, De Krammer) |
| Bevestigd: plaats en persoon (of stroom) kosten toevallig hetzelfde | **9** |
| Van gepubliceerd naar concept | **0** (droge proef in een teruggedraaide transactie, daarna live geteld) |
| Nog gelijk na de correctie | 11, allemaal toeval en nagekeken (9 bevestigd, plus In het Fruit en De Groene Donk: camper € 8 en persoon € 8, plaats € 9 en persoon € 9) |

Back-up vóór de wijziging: `private.b46_prijs_toeslag_20261212` (39 rijen: status, prijs, prijsnotitie, toeslagen,
toeristenbelasting inbegrepen, sources; RLS aan, geen rechten voor `anon` en `authenticated`). Terugzetten: zie de kop
van [`correcties.sql`](prijs-gelijk-aan-toeslag-2026-12-12/correcties.sql), gemaakt door
[`besluiten.py`](prijs-gelijk-aan-toeslag-2026-12-12/besluiten.py) (per plek het citaat en de wijziging). Bij alle 39 staat
de prijs nu in `sources.beheer`, en elk ander aangeraakt veld ook: een volgende lezing zet er niets stil overheen (R61).
De back-up mag weg na 12 maart 2027.

## Wat er misging

Bij 23 plekken stond de prijs voor 2 personen óók als toeslag, meestal "Per persoon € 24 per nacht" naast een nachtprijs
van € 24. `nightTotal` telt "Per persoon" × 2 mee (R46, zo hoort het bij een prijs per persoon), dus de kaart en de
plekpagina toonden een totaal van ongeveer drie keer de echte prijs. Voorbeelden van het totaal voor 2 personen per
nacht, vóór → na:

| Plek | Vóór | Na | Wat de site zegt |
|---|---|---|---|
| De Sprink | € 77,30 | € 31,50 | "Totaal: € 30,00"; "Niet SVR leden betalen: € 31,50" |
| 't Lemsterhop | € 79,00 | € 29,00 | basistarief 2 personen € 25, exclusief toeristenbelasting € 2 |
| Weideland | € 70,50 | € 23,50 | "Op basis van 2 personen in het laagseizoen € 23,50", inclusief toeristenbelasting |
| Klein Haneveld | € 67,50 | € 22,00 | "Per nacht: €21,- voor SVR donateurs (€1,- extra voor niet-donateurs)" |
| Oldershof | € 73,00 | € 28,00 | "t/m 2 personen per nacht € 22,50", stroom € 2, toeristenbelasting € 1,75 p.p.p.n. |
| A-Hoeve | geen totaal | € 14,00 | "2 personen € 11,40 \| € 2,60 \| € 14,00"; met douche, elektriciteit en milieutoeslag € 15,75 (in de notitie) |
| Tellershoeve | geen totaal (prijs € 10) | € 30,50 | "Toerplaats per nacht: 2 pers. incl. ... toeristenbelasting € 30,50" |

De bron van de fout is de lezer: bij een tabel "2 personen | € 24" maakt hij er ook een prijs per persoon van, of
plakt hij een bedrag uit een ander blok (chalet, tiny house, huurcaravan) als "Extra persoon" bij de camping. Dat hoort
bij de goudtest van taak 47 (zie "Open").

## Per plek

Actie: C = gecorrigeerd, B = bevestigd. Het volledige citaat staat in `besluiten.py`; hieronder de kern.

| Plek | Was | Nu | Kern van het citaat |
|---|---|---|---|
| `camperpark-t-veerse-meer-goes` | Per persoon 20, Stroom 2 | toeristenbelasting inbegrepen, stroom weg | "Prijs per 2 personen € 20,- p.n."; inbegrepen "Toeristenbelasting, Elektriciteit 6 Amp"; € 2 is de upgrade naar 10 A |
| `camperplaats-bloemenveld-leek` | Per persoon 16,50 | weg | "Camper met twee personen: € 16,50. Extra volwassene € 2,50" |
| `camping-de-boskamp-wapserveen` | € 24, Per persoon 24 | **€ 26** (SVR € 24 in de notitie) | "2 personen € 24,00 per nacht"; "Niet Svr leden betalen € 1,- Per persoon, Per nacht meer"; "Incl: Toeristenbelasting" |
| `camping-en-b-b-in-het-fruit-halfweg` | Extra persoon 8 | Per persoon 8 p.p.p.n. | "personen vanaf 12 jaar € 8,-"; "camper € 8,-"; "elektragebruik per plek € 4,-" |
| `klein-haneveld-borculo` | Per persoon 19, Stroom 7,50 | beide weg, Kind 3,50 erbij | "Kampeertarief per nacht (2 personen) €19"; € 7,50 is "Leegstand (incl. stroom)" |
| `tellershoeve-scharendijke` | € 10, Per persoon 10, Stroom 2,50 | **€ 30,50**, extra persoon 9, stroom weg | "2 pers. incl. Kampeermiddel, auto, electriciteit, toeristenbelasting € 30,50" |
| `bij-boer-jos-boxtel` | € 15, Per persoon 15 | **€ 20** (SVR € 18), laat vertrek € 10 | "Niet SVR leden: € 20,-"; € 15 was een extra matras in het tiny house |
| `camperplaats-twins-grathem` | Per persoon 20 | weg | "2 personen € 20 /nacht; Extra persoon € 2.50 /nacht" |
| `camping-de-krammer-bruinisse` | Extra persoon 8 | Per persoon 7 p.p.p.n., alles inbegrepen | "€ 8,00 per plaats / € 14,00 per plaats + € 7,00 per persoon (vanaf 3 jaar)"; "all-in ... toeristenbelasting" |
| `camping-de-zandhorst-walterswald` | Extra persoon 25, Per persoon 1 | Extra persoon 6 | "obv 2 personen, kampeermiddel, electra en toeristenbeasting € 25,-"; "Volwassene incl toeristenbelasting € 6,00"; € 25 per boeking hoort bij de chalets |
| `kikkerbosch-weesp` | Extra persoon 25 | weg | "€ 25,00 per nacht per camper 2 pers." |
| `minicamping-hoogelande-middelburg` | Per persoon 20, Extra persoon 5, Hond 5 | vanaf € 20 tot € 30; extra persoon 3, hond 3 | "per eenheid per nacht (incl. 2 personen) € 20 – € 30"; € 5 hoort bij de vakantieverblijven |
| `minicamping-weideland-steggerda` | Per persoon 23,50; notitie tot € 46,50 | weg; vanaf € 23,50 tot € 24,50 | "2 personen in het laagseizoen € 23,50"; € 46,50 is de huurcaravan |
| `a-hoeve-slochteren` | Per persoon 11,40 | toeristenbelasting 1,30 erbij; € 15,75 all-in in de notitie | "2 personen € 11,40 \| € 2,60 \| € 1,75 \| € 15,75"; het bedrag van € 1,75 heeft geen naam, dus geen toeslag |
| `camperplaats-kale-duinen-elsloo` | Per persoon 15 | extra persoon 2 (zonder eenheid: de site zegt niet "per nacht") | "2 personen € 15,00; Elke extra persoon € 2,00" |
| `camping-de-sprink-mierlo` | € 23, Per persoon 23, Toeristenbelasting 4,15 | **€ 31,50** all-in (SVR € 30) | "€ 23,00 + toeristenbelasting € 4,15 + energietoeslag € 2,85 = € 30,00"; "Niet SVR leden betalen: € 31,50" |
| `camping-de-vierslag-hoogeveen` | Extra persoon 22 | weg | "Prijs per nacht 2 personen met kampeermiddel € 22,00" |
| `camping-elperhof-schoonloo` | € 17,50, Per persoon 17,50 | **€ 23** (tot € 27), extra persoon 7,50 | "comfortplaats € 23.00 laag seizoen"; € 17,50 is de trekkersplaats voor fietsers en wandelaars |
| `camping-oldershof-almkerk` | Per persoon 22,50 | extra persoon 3,50 | "t/m 2 personen per nacht € 22,50; toeslag extra persoon € 3,50" |
| `de-groene-donk-den-dungen` | Extra persoon 9 | Per persoon 9 (telt mee als aanname per nacht, met die vermelding) | "Prijs per persoon € 9,00 excl toeristenbelasting; Caravan, camper, tent € 9,00" |
| `de-huttert-luttenberg` | Per persoon 25 | extra persoon 8,55, kind 5 | "Basistarief per nacht (2 personen) € 25,00"; "Extra persoon vanaf 13 jaar € 8,55 p/n" |
| `de-molenhoek-haarle` | Extra persoon 23 | weg; vanaf € 23 tot € 25 | "voor 2 personen per nacht is €23,- (€25,- hoogseizoen) inclusief toeristenbelasting ... electra" |
| `de-nieuwe-brug-ommen` | Per persoon 22,50 | weg | "Campingplaats max. 2 personen € 22,50" |
| `de-veense-bukker-oude-wetering` | Per persoon 20,50 | weg | "Basisprijs per nacht (incl. 2 personen, water) € 20,50" |
| `de-victorie-lopik` | Per persoon 25 | extra persoon 5 | "Basistarief voor 2 personen: €25,00"; "Elke persoon meer of minder €5,- per nacht" |
| `maashof-lottum` | Per persoon 15 | weg; vanaf € 15 tot € 27 | "2 Personen € 15,00 \| € 23,00 \| € 27,00" |
| `mattemburgh-kamperland` | Per persoon 19 | extra persoon 5; vanaf € 19 tot € 34 | "Kampeerplaats, kampeermiddel, voor 2 personen € 19 tot € 34" |
| `minicamping-de-huifkar-drachtstercompagnie` | € 21, Per persoon 21 | **€ 23** tot € 24 (SVR € 21 en € 22 in de notitie), extra persoon 5 | "Voorseizoen € 21,00 – Hoogseizoen € 22,00"; "Niet SVR-leden betalen per nacht, per persoon, een toeslag van € 1,00" |
| `t-lemsterhop-lemmer` | Per persoon 25 | extra persoon 7,50 | "basistarief van 2 personen ... €25,- per nacht"; "Volwassene € 7,50" |
| `wolfersweide-zelhem` | Per persoon 23 | weg | "Prijs 2 personen per nacht € 23,00; Extra persoon overnachten € 8,50" |
| `landgoed-de-barendonk-beers-nb` | | B | "Per persoon 8,- / 7,-; Tent, caravan, camper 8,- / 7,-" (B6) |
| `minicamping-de-klompen-nijhuizum` | | B | "Persoon € 6,00; Camper € 6,00" (B6) |
| `minicamping-t-sluisje-hoek` | | B | "Camper per nacht € 5,00; Persoon vanaf 17 jaar € 5,00" (B6) |
| `de-weidenbos-ruinen` | | B | "1 Persoon incl. warmwater € 5.50; Caravan / tent of camper € 5.50" (B6, bron van 2021) |
| `t-amans-wilbertoord` | | B, eenheid stroom | "Camper p.n. € 4,50"; "Elektriciteit p.n. € 4,50" |
| `mini-camping-de-witboom-sliedrecht`, `natuurkampeerterrein-de-knotwilg-sliedrecht` | | B, eenheid stroom en kind | "Caravan, camper ... € 8.50; Volwassenen p.p.p.n. € 8.50"; "Elektriciteit p.d. € 4.00" |
| `naturisten-vereniging-hertogstad-rosmalen` | | B, eenheden | "Reken je verblijf uit door het tarief per persoon en het tarief voor de kampeerplaats bij elkaar op te tellen"; beide € 9,35 |
| `de-wynmole-makkum` | | B, toeslagen erbij | "€ 10,00 Staanplaats ...; € 10,00 Persoon; € 3,50 Elektra 6 Ampère; € 2,00 Toeristen belasting" (het bedrag staat vóór de regel) |

Waar de site twee prijzen noemt (SVR en niet-SVR), staat de prijs die iedereen betaalt in de prijs en de ledenprijs in
de notitie (zelfde regel als B6).

## Controle

- Droge proef: `correcties.sql` in een transactie met `rollback`: 0 van gepubliceerd naar concept, 5 prijzen anders (na de review 6);
  daarna live ongewijzigd nagekeken.
- Na de wijziging (live, 12 december): 39 rijen in de back-up, 39 gepubliceerd, 0 met een andere status, 35 met andere
  toeslagen, 6 met een andere prijs, 39 met de prijs in `sources.beheer`.
- Review (code-reviewer, één ronde): geen kritieke punten. Na de review in de bron nagekeken en bijgesteld: De Huifkar
  € 21 → € 23 (niet-leden € 1 p.p.p.n. meer, zelfde regel als B6), het naamloze bedrag van € 1,75 bij A-Hoeve niet
  meer als stroom, twee eenheden die de site niet noemt weg (Kale Duinen, De Groene Donk; douche bij Tellershoeve),
  eenheden bij 't Amans erbij, en de citaten aangevuld met de zinnen achter de prijsnotities. Opnieuw gedraaid
  (idempotent; de back-up bleef de stand van vóór de eerste ronde).
- Nog gelijk aan een toeslag: 11 gepubliceerde plekken, alle 11 nagekeken en met slot (toeval, zie boven).
- Test `web/tests/prijs-toeslag-b46.test.ts`: het totaal dat de site zelf noemt (A-Hoeve € 14,00, Tellershoeve € 30,50,
  Klein Haneveld € 22, De Groene Donk € 30,10) en de oude vorm die het totaal verdrievoudigde.

## Open

- **Vertrektijden uit aankomst- of huurzinnen** (het tweede deel van taak 46) zit niet in deze ronde: zie taak 46b in
  de [backlog](../backlog.md).
- **De lezer** (`extract.ts`): een prijs "2 personen € X" niet ook als toeslag per persoon opslaan, en bedragen uit een
  blok voor chalets, tiny houses of huurcaravans niet als toeslag van de camping. Hoort bij de goudtest van taak 47;
  de pagina's van De Boskamp, Kale Duinen, Zandhorst en Weideland zijn goede gevallen. Tot dan houden de sloten deze 39
  plekken vast; een afwijkende lezing wordt een voorstel.
- **Milieuheffing** (De Witboom en De Knotwilg, € 0,35 p.p.p.n.) telt niet mee in het totaal: er is geen etiket voor.
