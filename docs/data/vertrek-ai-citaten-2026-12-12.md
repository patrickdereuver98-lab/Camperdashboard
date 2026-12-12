# Vertrektijden van de AI-lezer nagelopen (12 december 2026)

> Bouwer 02:00, backlog taak 46b (B6 rest, deel 2; LANCERING 1.2), aanvulling op
> [vertrektijden naast de bronzin](vertrektijd-bronzin-2026-12-12.md) (#332, zelfde nacht, andere sessie). Die ronde
> vergeleek `checkout_until` met `times_note`. Deze ronde kijkt naar de zin waar de waarde écht vandaan komt: bij 286
> plekken is de huidige vertrektijd op 21 november aanvaard uit een voorstel van de AI-lezer, met het citaat in
> `audit_log` (`update_accepted`, bron `ai-lezer`). De tijdnotitie is toen niet meegegaan, dus `times_note` en tijd
> spreken elkaar bij 53 van die plekken tegen. Elke wijziging heeft een citaat uit `private.page_texts` (en bij De Altena,
> De Pallegarste en Wilgenheerd ook de live pagina); onbekend blijft leeg.

## Regel

Een vertrektijd is verdacht als het citaat waar hij uit komt over iets anders gaat dan vertrekken van een gewone plaats:

- de tijd staat na **vanaf** of **na** (een aankomsttijd);
- de tijd is het **begin van een tijdvak** ("Check-out 08:00 - 11:00", "Vertrek tussen 10.00 - 12.00 uur");
- de tijd geldt **alleen op één dag** ("Vertrektijd op zondag voor 12.00 uur");
- het citaat gaat over een **bijzondere plaats** ("camperplek met hottub", "Kampeerplaats met Privé sanitair (Luxe)");
- het citaat noemt geen vertrekwoord maar wel **nachtrust, poort, openingstijden, een plek die gereserveerd blijft of
  een kort verblijf tegen een voordelig tarief**;
- of het citaat komt uit het **blok van een huuraccommodatie of een tariefregel** (bij nalezen, zie de tabel).

De eerste vijf staan nu in de AI-lezer zelf (`departureTimeProblem` in `web/supabase/functions/pipeline/ai.ts`): zo'n
citaat wordt geen voorstel meer. Op de 256 aanvaarde citaten met de huidige waarde weigert de regel er 14: 9 waren fout
(hieronder), 5 gaven de goede tijd via een omweg ("Net als bij vertrek na 12.00u", "Toeslag na 12:00 uur weg op dag
vertrek", "We houden een aankomsttijd vanaf 13:00 aan, dus ... voor die tijd te vertrekken", "vertrekken op maandag om
12:00" bij een TT-camping, "vanaf 12u de plaats gereed kunnen maken"). Die vijf worden voortaan geen voorstel; de
gewone lezer leest ze nog wel.

## Uitkomst

| | Aantal |
|---|---|
| Plekken waar de huidige vertrektijd uit een aanvaard AI-voorstel komt | 286 (248 gepubliceerd) |
| Citaat volgens de regel verdacht, of tijd en `times_note` tegenstrijdig: nagelezen | 111 |
| Fout gevonden | **14**, waarvan 4 ook door #332 (Groede, Het Vogelbos, Bosveen, Westerwolde: zelfde uitkomst, hier alleen tijdnotitie en slot bijgewerkt) |
| **Nieuw gecorrigeerd met citaat** | **3** (Loosterstee 17:00, De Nachtzwaluw 12:00, Entourage 12:00) |
| **Tijd geleegd, vertrekregel blijft "vast"** | **3** (Biesboschhoeve, Akkertien, De Pallegarste) |
| **Tijd en vertrekregel geleegd** (vóór 21 november ook leeg) | **3** (De Strohalm, Wilhelminahoeve, Stadspark Groningen) |
| **Vast → vrij** | **1** (Kleine Camping De Duin) |
| Van gepubliceerd naar concept | **1**: De Strohalm (zie hieronder) |

Back-up vóór de wijziging: `private.b46b_vertrek_20261212` (14 rijen: status, vertrekregel, tijd, aankomsttijd,
tijdnotitie, controle, sources; RLS aan, geen rechten voor `anon` en `authenticated`). De back-up is gemaakt ná #332,
dus terugzetten geeft de stand van #332. Terugzetten: zie de kop van
[`correcties.sql`](vertrek-ai-citaten-2026-12-12/correcties.sql), gemaakt door
[`besluiten.py`](vertrek-ai-citaten-2026-12-12/besluiten.py) (per plek de reden en het citaat). Bij alle 14 staan
`departure`, `checkout_until` en `times_note` in `sources.beheer`: een volgende lezing zet er niets stil overheen (R61).
De back-up mag weg na 12 maart 2027.

**De Strohalm naar concept.** De vertrekregel "vast, 10:00" kwam uit de tariefregel van het korte verblijf
("18:00-10:00 uur, bij meerdere nachten dient de plek helemaal leeg achter te worden gelaten. | € 16,50"); vóór
21 november stond hij leeg. Voor een gewone nacht noemt de site geen tijd. Zonder vertrekregel heeft de plek te weinig
kernfeiten voor publicatie. Een verzonnen kernfeit tonen is erger dan de plek even als concept; terugzetten is één regel
uit de back-up. Na de wijziging: 2.507 gepubliceerd (was 2.508), 1.722 met een vertrekregel.

## Per plek

| Plek | Was | Nu | Waarom (citaat van de site) |
|---|---|---|---|
| `camperplaats-loosterstee-vriescheloo` | 11:00 | **17:00** | "Op de dag van vertrek dient u uiterlijk om 17.00 uur de staanplaats te hebben verlaten"; 11:00 geldt voor de camperplek met hottub ("u mag altijd gebruik maken van een camperplek zonder hottub") |
| `de-nachtzwaluw-nieuwkoop` | 10:00 | **12:00** | "Op de dag van vertrek dient u voor 12:00 de plaats te hebben verlaten"; 10:00 kwam uit het huurblok "Vertrektijd: 10.00 uur (op zondag 17.00 uur) € 125,00 per dag" |
| `entourage-vlagtwedde` | 10:00 | **12:00** | "Vertrek tussen 10.00 - 12.00 uur" |
| `bosveen-klazienaveen` | 11:00 | 12:00 (#332) | "Aankomst na 13.00 uur, vertrek vóór 12.00 uur"; 11:00 staat in de tarieftabel bij weekend- en midweekpakketten |
| `minicamping-het-vogelbos-erica` | 08:00 | 11:00 (#332) | "Check-out : \| 08:00 - 11:00" |
| `strandcamping-groede-groede` | 10:00 | 12:00 (#332) | "Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven"; 10:00 kwam uit het kort verblijf "van 19:00 tot 10:00 uur ... tegen een voordelig tarief" |
| `biesboschhoeve-drimmelen` | 12:00 | vast, tijd leeg | "Vertrektijd op zondag voor 12.00 uur"; "Vertrek voor 11.00 uur" hoort bij de keten; voor andere dagen geen tijd |
| `camping-vakantiepark-t-akkertien-vollenhove` | 13:15 | vast, tijd leeg | Bij "Hoe laat moeten we op de dag van vertrek weer weg?" staan de aankomsttijden ("vanaf 13.15 uur", accommodaties "vanaf 15.00 uur", groepen "vanaf 17.00 uur") |
| `camping-de-pallegarste-marienberg` | 10:00 | vast, tijd leeg | "Kampeerplaats met Privé sanitair (Luxe): voor 10:00 uur" en "Accommodatie: voor 10:00 uur"; voor een gewone kampeerplaats geen tijd (ook live niet) |
| `de-strohalm-scharendijke` | vast 10:00 | leeg | Tariefregel kort verblijf (zie boven) |
| `camping-de-wilhelminahoeve-elsloo` | vast 13:00 | leeg | "een kampeerplek vaak maar tot een uur of 13.00 is gereserveerd": over aankomen |
| `camping-stadspark-groningen` | vast 12:00 | leeg | "Vrijdag om 12 uur gaat onze poort open, deze sluit om zondag 12 uur" (weekendcamping) |
| `landgoedcamping-westerwolde-hoog-soeren` | vast 08:00 | leeg (#332) | 08:00 is het einde van de nachtrust; "Uitchecktijd 11:00 uur" staat op de pagina van de Woodlodge |
| `kleine-camping-de-duin-blokzijl` | vast 11:00 | **vrij** | "U mag vrij aankomen en vertrekken tussen 8:00 en 22:00. Wij werken niet met vaste aankomst- vertrektijden"; 11:00 kwam uit de algemene voorwaarden |

## Nagelezen en goed gelaten

Bij de meeste tegenstrijdigheden had de AI-lezer gelijk en is de tijdnotitie verouderd: de scraper las de tijd van het
huisje of de accommodatie, de AI-lezer die van de kampeerplaats (bijvoorbeeld De Holterberg 11:00 naast verhuurcaravans
10:00, De Schans 12:00 naast accommodaties 11:00, Waalstrand 12:00 naast verhuur 10:00, Kallumaan 12:00 naast
accommodaties 10:00). Ook goed: De Groene Papegaai ("tussen 8.00 en 12.00 uur", tarief "tot de daaropvolgende dag om
12.00 uur"), Okkernoot 12:00 (tarieven 2027: "Net als bij vertrek na 12.00u"), De Graspol 11:30, De Kleine Wereld 12:00,
Weilust 12:00 ("safaritenten 11.00 uur"), Natuurcamping De Altena 14:00 (live: "Kampeerplaats voor 14.00 uur"), De
Vrolijk 13:00 (toeslag "vertrek na 13.00 uur"), Buitencentrum De Heikop en Scoutcentrum Harderhaven (de plek is zelf een
gehuurd terrein).

## Open

- **Tijdnotitie verouderd bij ±40 plekken** waar de AI-waarde klopt (zie boven): `times_note` noemt de tijd van het
  huisje. Niet zichtbaar op de site (alleen in Beheer als "Bron vertrektijden"), wel verwarrend bij nakijken. Bijwerken
  zet `departure_check` terug op leeg; voorstel: meenemen in een volgende ronde, alleen waar `departure_check` leeg is.
- **Niet te beslissen uit de bewaarde tekst:** Camperplaats Heusden (12:00 en 13:00 staan allebei op de site), De
  Maasterp (11:00 en 12:00), Torentjeshoek (comfortplekken 11:30, gewone plaatsen niet meer genoemd), De Kuilart, De Oase
  en De Solse Berg (twee tijden voor kampeerplaatsen), Otterberg en Buitengoed De Boomgaard (#332), Klepperstee en
  't Zwammetje (geen vertrekzin in de bewaarde tekst). Ongewijzigd; een volgende lezing of de eigenaar beslist.
- **Uitrollen:** de regel in `ai.ts` werkt pas als `pipeline` opnieuw is uitgerold (orchestrator,
  `web/scripts/deploy-pipeline.sh`). Geen parserversie erbij: de gewone lezer (`extract.ts`) is niet veranderd.
