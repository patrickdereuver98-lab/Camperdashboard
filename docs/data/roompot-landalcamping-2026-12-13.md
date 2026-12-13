# Roompot-plekken met een camping op landalcamping.nl (13 december 2026)

> Bouwer 00:00 UTC, backlog 67c. Doel: de tijd van de kampeerplaats, niet die van het huurverblijf, en een controle op
> plekken met alleen huurverblijven. Onbekend blijft leeg.

## Deel 1: Roompot-parken nagelopen

**Lijst.** `landalcamping.nl` noemt in de sitemap 24 campings (gelezen 13 december), waarvan 19 in Nederland. Op naam,
website (`roompot.nl`, `roompot.be`, `landal.nl`, `landalcamping.nl`) of bewaarde tekst horen bij ons 10 gepubliceerde
plekken bij zo'n camping, en 7 concepten zonder tijd (Bospark Lunsbergen, De Katjeskelder, Hof Domburg, Klein Vink,
Vakantiepark Kijkduin, en uit taak 74 Coldenhove en Sluftervallei; niet aangeraakt). Voor de andere drie (Glamping
Lauwersmeer, Het Land van Bartje, Hunzepark) vond ik geen plek op naam. De 10 gepubliceerde horen bij 9 campings (Beach Resort
Kamperland heeft er twee: de camping en de camperparkeerplaats), dus 9 + 7 + 3 = 19; de andere 5 van de 24 liggen in
België en Duitsland.

| Uitkomst | Aantal | Plekken |
|---|---|---|
| Al eerder rechtgezet (taak 74, steekproef ronde 4 en 5) | 6 | Kustpark Egmond aan Zee, Bospark 't Wolfsven, Landal Rabbit Hill, Esonstad, Hunzedal, Roompot Kamperland |
| Klopte al | 1 | Camping Dishoek (website is de pagina op `landalcamping.nl`) |
| **Nu gecorrigeerd: aankomst 14:00 → 13:00, notitie vervangen** | 2 | `callassande-roompot-schagen`, `de-zandput-veere` |
| **Nu gecorrigeerd: aankomst 14:00 → leeg, notitie ingekort (twijfel)** | 1 | `roompot-beach-resort-camperparkeerplaats-kamperland` |

**Wat er mis was.** De bewaarde tekst van deze drie is de algemene Roompot-FAQ. Daaruit kwam de aankomsttijd 14:00 en
een notitie met de zin "Tijdens een verblijf in Parkhotel Bad Arcen heb je op de dag van aankomst gratis toegang tot
Thermaalbad Arcen vanaf 14:00". Die zin gaat over een ander park. De vertrektijd 11:00 klopte.

**Bron voor Callassande en De Zandput.** De praktische info op `landalcamping.nl`
([Callassande](https://www.landalcamping.nl/campings/vakantiepark-callassande/praktische-info),
[De Zandput](https://www.landalcamping.nl/campings/camping-de-zandput/praktische-info), gelezen 13 december) zegt bij
beide: "Check in Camping Inchecken vanaf 13:00 uur" en "Check out Camping Uitchecken tot 11:00 uur"; 16:00 en 10:00
staan bij "Safaritent / stacaravan". Nieuwe notitie, zoals bij Hunzedal: "Camping: Uitchecken tot 11:00 uur · Camping:
Inchecken vanaf 13:00 uur".

**Camperparkeerplaats Beach Resort Kamperland (twijfel).** Die staat niet op `landalcamping.nl` (daar alleen de camping).
[Roompot](https://www.roompot.nl/aanbiedingen/camperplaats) noemt € 15 per nacht en dagverblijf "van 10:00 tot 17:00",
geen tijd voor de nacht. De algemene [FAQ](https://www.roompot.nl/contact-en-vragen/rgp-aankomst-verblijf) zegt: "De
kampeerplaatsen hoef je pas om 11.00 uur te verlaten." De 11:00 blijft staan met die zin als notitie; de 14:00 is weg
(onbekend). Of een camperparkeerplaats als kampeerplaats telt, staat er niet. Wie zeker wil zijn: bellen met het park.

**Live gewijzigd (13 december, ±00:20 UTC).** Back-up vooraf: `private.b67c_roompot_20261213` (3 rijen; RLS aan, geen
rechten voor `anon` en `authenticated`). Elk aangeraakt veld staat op slot in `sources.beheer` (R61). Terugzetten: zie
de kop van [`correcties.sql`](roompot-landalcamping-2026-12-13/correcties.sql). Telling vóór en na: 2.504
gepubliceerd, 1.718 met vertrekregel; geen plek naar concept, geen vertrekcontrole leeggemaakt (die was bij alle drie
leeg), geen wachtend voorstel voor deze plekken. Geen andere plek heeft nog "Bad Arcen", "Thermaalbad" of "keycard" in
de notitie. De back-up mag weg na 13 maart 2027.

## Deel 2: controle op alleen huurverblijven

Nieuw script, alleen lezen: `node web/scripts/alleen-huur.mjs` (met `--concept` ook de concepten). Het leest de bewaarde
paginatekst en meldt een plek als (a) de tekst kampeerplaatsen uitsluit ("No pitches for tents or campers", "geen
plaatsen voor campers") en hoogstens twee keer een kampeer- of camperplaats noemt, of (b) de tekst minstens drie keer
een huurverblijf noemt (lodge, chalet, safaritent, B&B, groepsaccommodatie, pipowagen ...), nooit een kampeer- of
camperplaats, en hoogstens één keer kamperen, caravan, camper of tent. Een melding is "nakijken", geen besluit; het
script wijzigt niets. Tests: `web/tests/alleen-huur.test.ts`.

**Werkt het op de bekende gevallen?** Ja: Schuttenbelt, De Ruif, De Tovertuin en Residence de Eese (steekproef ronde
4, 5 en 6, nu concept) worden alle vier gemeld.

**Uitkomst op 13 december.** 2.430 gepubliceerde plekken met bewaarde tekst: **15 gemeld**. Concepten: 68 van 946
gemeld (daar staat de controle vóór het publiceren). De 15 gepubliceerde, zonder oordeel:

| Plek | Soort | Vertrek nu | Wat de tekst vooral noemt |
|---|---|---|---|
| `camping-vis-west-terschelling` | camping | 10:00 | accommodaties zoeken en boeken |
| `campland-arcen-arcen` | camping | 10:30 | podhouses |
| `de-akker-ommeren` | camping | 11:00 | pipowagens, B&B |
| `de-kreitsberg-zeeland` | camping | leeg | B&B, ezelwandelingen |
| `de-pindabult-nijverdal` | camping | 12:00 | verhuur van een blokhut |
| `de-roerdomp-oost-west-en-middelbeers` | camping | 10:00 | groepsaccommodatie |
| `de-tureluur-bladel` | camping | leeg | groepsaccommodatie |
| `erve-raewyck-radewijk` | camperplaats | 12:00 | accommodaties voor 2 tot 16 personen |
| `het-zonnige-veld-heiloo` | camping | 11:00 | tarieven camping en B&B (camping wel genoemd) |
| `landgoed-wilgenheerd-ulrum` | camping | leeg | gastenkamers, appartement |
| `natuurkampeerterrein-gloeiend-groen-gassel` | camping | 12:00 | camping, pipowagen, vakantiewoning |
| `schreiershoek-dokkum` | camping | 11:00 | tiny house |
| `vakantiepark-mooi-oavelt-havelte` | camping | leeg | jaarplaatsen voor stacaravan of chalet |
| `waterpark-langelille-langelille` | camping | 10:00 | accommodaties aan het water |
| `waterpark-langelille-langelille-2` | camping | 10:00 | idem (waarschijnlijk een dubbele plek) |

Minstens twee zijn waarschijnlijk vals alarm (Het Zonnige Veld en Gloeiend Groen noemen de camping zelf; de bewaarde
tekst mist dan de kampeerpagina). Nalopen per plek, met bron en besluit, is een eigen taak (backlog 67d); de controle
in de publicatiestap zelf (trigger of pipeline) volgt pas als die naloopronde laat zien hoe vaak de melding klopt.

Opgemerkt, buiten deze taak: `camping-groede-schoorl` zegt "Er zijn geen plaatsen voor campers" (de controle meldt hem
niet, want de tekst noemt staanplaatsen voor tenten en caravans).
