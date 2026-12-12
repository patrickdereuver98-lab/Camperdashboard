# Landal- en EuroParcs-plekken nagelopen (12 december 2026)

> Bouwer 14:00, backlog 74. Doel: de vertrektijd van de kampeerplaats, niet die van het huurverblijf. Bron per plek is
> de bewaarde paginatekst (`private.page_texts`); onbekend blijft leeg.

## Telling

20 plekken met Landal of EuroParcs in naam of website (`places`, niet samengevoegd, 12 december): 17 gepubliceerd, 3 concept
(`europarcs-het-amsterdamse-bos-amstelveen`, `landal-coldenhove-eerbeek`, `landal-sluftervallei-den-burg`; zonder tijd, niet aangeraakt).

## Uitkomst van de 17 gepubliceerde

| Uitkomst | Aantal | Plekken |
|---|---|---|
| Gecorrigeerd: 10:00 (huurverblijf) naar 12:00 (kampeerplaats), aankomst 13:00 | 2 | `kustpark-egmond-aan-zee-egmond-aan-zee`, `bospark-t-wolfsven-mierlo` |
| Klopte al, kampeertijd staat in de tekst | 12 | Landal Rabbit Hill (12:00, eerder rechtgezet), Esonstad (12:00), Dishoek (11:00, "Inchecken vanaf 13:00 uur Uitchecken tot 11:00 uur We vragen je om de campingplaats schoon achter te laten"), Marina Strandbad Doesburg (10:00, "Op de dag van vertrek is het uitchecken voor 10.00 uur" op de kampeerplaatspagina) en 6 EuroParcs-plekken met "Bij kampeerplaatsen kun je vanaf 13.00 uur inchecken en uiterlijk 11.00 uur uitchecken" (De Zanding, Gulperberg, Ruinen, Poort van Maastricht, Molengroet, Uitdam) en `de-wije-werelt-otterlo` en `europarcs-vakantiepark-enkhuizer-strand-enkhuizen` met dezelfde zin |
| Open: de tekst noemt alleen de accommodatietijd (10:00) | 3 | `europarcs-noordwijkse-duinen-noordwijk`, `europarcs-maasduinen-belfeld`, `enkhuizer-strand-enkhuizen` |

De twee correcties hebben dit citaat uit de bewaarde tekst: "Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de
vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken" (dezelfde zin als bij Esonstad). De 10:00 in hun
oude notitie gold voor de accommodatie ("Inchecken vanaf 16:00 uur Uitchecken tot 10:00 uur ... de accommodatie netjes
achter te laten"). Back-up vóór de wijziging: `private.b74_landal_20261212` (2 rijen; RLS aan, geen rechten voor `anon` en
`authenticated`). Terugzetten: zie de kop van [`correcties.sql`](landal-europarcs-2026-12-12/correcties.sql). Elk aangeraakt
veld staat op slot in `sources.beheer` (R61). Naar concept: 0. De back-up mag weg na 12 maart 2027.

## Open: drie EuroParcs-parken met eigen site

Op de eigen sites staat alleen "Check-out Accommodaties: uitchecken vóór 10.00 uur" (geen kampeertijd; de kampeerpagina's
`/camping-noordwijk`, `/camping-belfeld` en `/camping-enkhuizen` noemen geen vertrektijd). De algemene EuroParcs-pagina
([aankomst en vertrek](https://www.europarcs.nl/contact-en-vragen/aankomst-en-vertrek), gelezen 12 december) zegt voor
kampeerplaatsen: aankomst vanaf 13.00 uur en "Op de dag van vertrek dien je de plaats voor 11.00 uur opgeruimd achter te
laten". Toch is 11:00 voor deze drie niet zeker: Marina Strandbad Doesburg noemt op de eigen site voor de kampeerplaats
10:00. Daarom staat er niets gewijzigd. Voorstel: de bewaarde tekst van deze drie uitbreiden met de kampeerpagina of
bellen, of de tijd leegmaken (gaat dan als wis-voorstel; deze plekken zouden naar "zonder vertrektijd" gaan, niet naar
concept).

Opgemerkt: `enkhuizer-strand-enkhuizen` en `europarcs-vakantiepark-enkhuizer-strand-enkhuizen` zijn waarschijnlijk dezelfde
plek (twee slugs, 10:00 en 11:00). Dat is een zaak voor de dubbelencontrole, niet voor deze taak.
