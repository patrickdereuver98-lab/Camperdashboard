# Onderzoek 11 december 2026: regels en risico's

Vrijdag-onderwerp uit het [rooster](README.md). Alle bronnen zijn op **11 december 2026** geraadpleegd, tenzij anders vermeld.
Wat ik niet kon controleren, staat onderaan onder "Niet gelukt of onbekend". Dit is geen juridisch advies; waar een jurist
nodig is, staat dat erbij.

## Vraag

Welke regels en risico's raken VrijStaan nu het meest? Drie deelvragen:

1. Wat is bekend over wildkamperen en camperregels per gemeente, en wat betekent dat voor wat wij tonen?
2. Wat zeggen toezichthouders over AVG en scrapen, en raakt dat onze eigen werkwijze (Google-reviews, mail aan eigenaren)?
3. Wat staat er in de voorwaarden van bronnen waar wij uit lezen (Google, Campercontact, park4night)?

## Bevindingen

### 1. Wildkamperen en camperregels per gemeente

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 1.1 | De model-APV van de VNG bevat een verbod op het plaatsen van kampeermiddelen voor recreatief nachtverblijf buiten een kampeerterrein (art. 4:18). Art. 4:17 geeft de definitie, art. 4:19 laat het college kampeerterreinen aanwijzen waar het verbod niet geldt. De ontheffing van het verbod "kan omgezet worden in een vergunningplicht". De pagina is van 31 juli 2023, laatst bijgewerkt 4 september 2024. Of en hoe een gemeente dit overneemt, staat er niet; over handhaving en boetes zegt de pagina niets. | [VNG: kamperen buiten kampeerterreinen](https://vng.nl/artikelen/kamperen-buiten-kampeerterreinen) | 11 dec 2026 |
| 1.2 | Er is dus geen landelijke regel, de gemeente beslist in de eigen APV. Mijn zoekresultaten gaven ook cijfers over parkeerduur (3 tot 5 dagen) en een boete van € 130 in 2026, maar die komen van commerciële sites en nieuwssites. Die heb ik niet bij een APV gecontroleerd en gebruik ik niet. | zie 1.1; zoekopdracht "wildkamperen camper verbod APV gemeente 2026" | 11 dec 2026 |
| 1.3 | Een voorbeeld van een gemeentelijke camperplaats op de openbare weg: Coevorden (4 plaatsen bij het E D S plein). Verordening campergeld 2026, in werking 1 januari 2026. Maximaal "drie aaneengesloten etmalen"; "etmaal" is "een periode van 24 uren, gemeten vanaf 16.00 uur 's middags". € 10,50 per camper per etmaal "inclusief toeristenbelasting p.p."; stroom € 0,50 per kWh; tarieven inclusief btw; barbecue verboden. Art. 11: begint de belastingplicht tijdens een etmaal, dan is het recht voor een "volledig etmaal" verschuldigd. Of een bezoeker die na 16.00 uur vertrekt een extra etmaal betaalt, volgt hier niet uit; dat staat niet in wat ik las. | [Gemeenteblad 2025, nr. 569352 (30 december 2025)](https://zoek.officielebekendmakingen.nl/gmb-2025-569352.pdf) | 11 dec 2026 |
| 1.4 | Het Texel-bericht dat mijn zoekopdracht gaf (flyers tegen wildkamperen met campers, bosbeheerders die campers aanspreken, een boete alleen met een BOA erbij) is van 25 april 2023, dus oud. Het noemt geen bedrag. Ik gebruik het alleen als voorbeeld dat eilanden en natuurgebieden handhaven, niet als stand van nu. | [NH Nieuws](https://www.nhnieuws.nl/nieuws/318028/texel-pakt-wildkampeerders-aan-leidt-tot-verstoring-natuur-in-de-nacht) | 11 dec 2026 |
| 1.5 | Wat wij zelf al hebben (uit de documenten, geen webbron): wildkamperen en plekken zonder toestemming om te overnachten staan als "niet" in de [PRD](../specs/01-PRD.md) (regel 143). In de code van `web/src` vond ik geen tekst die bezoekers dat vertelt (zoekopdracht op "wildkamp" en "mag ik hier staan"; de snapshot is hierbij niet meegeteld). | `docs/specs/01-PRD.md`, `web/src` | 11 dec 2026 |

**Lezing:** de regels zijn per gemeente verschillend en we hebben geen eigen overzicht; de VNG-modeltekst is het enige
landelijke aanknopingspunt. Het Coevorden-voorbeeld laat zien dat een gemeentelijke verordening harde feiten bevat die wij
tonen (prijs per etmaal, toeristenbelasting inbegrepen of niet, stroom apart, max. nachten, hoe laat een etmaal begint),
en dat zij openbaar en officieel zijn.

### 2. AVG en scrapen

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 2.1 | Autoriteit Persoonsgegevens (AP), richtlijn van 1 mei 2024, zoals samengevat door Pinsent Masons: scrapen van persoonsgegevens is volgens de AP "almost always a violation" van de AVG; dat gegevens openbaar zijn, geeft geen vrijbrief ("widespread misunderstanding"). Een gerechtvaardigd belang moet worden aangetoond; volgens de AP tellen "purely commercial interests" niet, een standpunt dat "under review" is. Betrokkenen moeten worden geïnformeerd en kunnen bezwaar maken. Dit is een tweedehands samenvatting; de AP-pagina zelf kon ik niet openen (zie onderaan). | [Pinsent Masons Out-Law](https://pinsentmasons.com/out-law/news/dutch-web-scraping-guidance-warn-businesses-gdpr-breach-risk) | 11 dec 2026 |
| 2.2 | EDPB, nieuwsbericht van 8 juli 2026: richtsnoeren over web scraping voor generatieve AI zijn aangenomen als versie 1, maar staan open voor publieke raadpleging tot 30 oktober 2026 en zijn dus niet definitief. Over bijzondere persoonsgegevens: verwerking is "in beginsel verboden", er is een grondslag uit art. 6 én een uitzondering uit art. 9(2) nodig. Aanbevolen: gegevens uit onbetrouwbare bronnen verwijderen, tijdstempels bewaren, gegevens controleren vóór gebruik. Een Nederlands nieuwsbericht (22 november 2026) dat de EDPB definitieve richtsnoeren over gerechtvaardigd belang zou hebben aangenomen, gaf een 403; niet bevestigd. | [EDPB, 8 juli 2026](https://www.edpb.europa.eu/news/edpb-sheds-light-on-anonymisation-and-web-scraping-for-generative-ai-and-adopts-final-version_nl) | 11 dec 2026 |
| 2.3 | ACM over spam: ongevraagde reclame via e-mail, sms of app zonder toestemming is verboden ("Spam is verboden"). Uitzondering voor een bedrijf waar u klant bent. Elke mail moet een eenvoudige afmelding hebben en na afmelden mag de afzender niet meer ongevraagd mailen. De pagina noemt eenmanszaken niet apart en maakt geen onderscheid tussen zakelijke en consumentenontvangers. Een zoekresultaat zegt dat de ACM de regel eerder tegen eenmanszaken heeft toegepast; dat is een samenvatting van oude besluiten die ik niet zelf las. | [ACM: spam](https://www.acm.nl/nl/spam) | 11 dec 2026 |
| 2.4 | Wat wij zelf doen (uit de documenten): [bronnenbeleid §3c](../bronnenbeleid.md) bewaart tot vijf Google-reviews per plek (tekst, cijfer, taal, datum, zonder naam van de schrijver) intern in `private.place_google_reviews`, laat Gemini ze lezen en toont ze nooit. De outreach-mail (specs-nummer 135) heeft privacylink, afmeldlink en sluit free-mail uit; "juridisch niet getoetst" voor eenmanszaken, de jurist moet dat bevestigen. Beide risico's zijn door Patrick bewust aanvaard; ik beoordeel dat besluit niet. | `docs/bronnenbeleid.md` §3c, `docs/specs/README.md` nr. 135 en 141 | 11 dec 2026 |

**Lezing:** toezichthouders blijven streng over scrapen met persoonsgegevens, en het enige nieuwe stuk van 2026 (EDPB)
is nog geen definitief. Reviewteksten kunnen persoonsgegevens bevatten ook zonder naam van de schrijver (een bijnaam, een
aanwijzing over iemands reis). Of onze reviewopslag AVG-proof is, weet ik niet; daarvoor is een jurist nodig.

### 3. Voorwaarden van bronnen

| # | Bevinding | Bron | Geraadpleegd |
|---|---|---|---|
| 3.1 | Google Places-beleid: "Cache or store Google Maps Content only as expressly permitted under the Google Maps Platform Service Specific Terms." Place-ID's mogen onbeperkt bewaard worden; coördinaten mogen "up to 30 consecutive calendar days" in cache. Bij het tonen van reviews: de auteur moet altijd worden genoemd, de bezoeker moet de bron op Google Maps kunnen zien (`googleMapsUri`), en er moet een duidelijke melding komen over volgorde en filtering. Attributie bij voorkeur met het Google Maps-logo. Wat de Service Specific Terms zelf over het bewaren van cijfers en reviewteksten zeggen, kon ik niet lezen (zie onderaan). | [Google Places API policies](https://developers.google.com/maps/documentation/places/web-service/policies) | 11 dec 2026 |
| 3.2 | Campercontact, gebruiksvoorwaarden voor locatiebeheerders: ik vond geen clausule over scrapen of het kopiëren van gegevens. Wel een auteursrechtvermelding: ontwerp, teksten en software zijn "Copyright © 2025, Campercontact. ALLE RECHTEN VOORBEHOUDEN." De pagina heeft geen versiedatum. De voorwaarden voor consumenten (andere URL's) gaven een 404; die las ik niet. | [Campercontact: voorwaarden locatiebeheerder](https://www.campercontact.com/nl/content/gebruiksvoorwaarden-locatiebeheerder-campercontact) | 11 dec 2026 |
| 3.3 | park4night, gebruiksvoorwaarden (Engelse versie), art. 5: "any databases appearing on the website" zijn beschermd en het bedrijf "does not grant any licence to the Website or its content"; elke "total or partial representation" van de site vraagt voorafgaande toestemming. Scrapen of bots worden niet genoemd. Geen versiedatum; art. 8 laat het bedrijf de voorwaarden "at any time and without prior notice" wijzigen. | [park4night: CGU](https://park4night.com/en/cgu) | 11 dec 2026 |
| 3.4 | Het Hof van Justitie (Ryanair/PR Aviation, C-30/14, 15 januari 2015) oordeelde volgens commentaren dat de databankrichtlijn niet verhindert dat een site-eigenaar scrapen van een niet door databankrecht beschermde databank contractueel verbiedt, en dat zo'n beding alleen tegen de contractpartij werkt. Ik las alleen commentaren, niet het arrest. Of een bezoeker zonder account contractueel gebonden is aan voorwaarden op een site, volgt hier niet uit. | [Pinsent Masons Out-Law](https://www.pinsentmasons.com/out-law/news/website-operators-can-prohibit-screen-scraping-of-unprotected-data-via-terms-and-conditions-says-eu-court-in-ryanair-case) (via zoekresultaat; niet zelf geopend) | 11 dec 2026 |

**Lezing en een tegenstrijdigheid.** [onderzoek.md](../onderzoek.md) zegt dat we niet scrapen bij Campercontact of
Park4Night omdat "hun voorwaarden verbieden dat". In de voorwaarden die ik las (Campercontact locatiebeheerder, park4night
art. 5) staat dat niet letterlijk; wat er staat zijn auteursrecht-, databank- en licentievermeldingen. Het besluit om geen
bulk uit directories te nemen blijft daarmee overeind (Databankenwet, [bronnenbeleid §1](../bronnenbeleid.md)), maar de
reden "voorwaarden verbieden dat" is niet bevestigd voor Campercontact. Ik pas `onderzoek.md` niet aan: dat is aan de
planner.

## Niet gelukt of onbekend

- **AP-pagina over scrapen**: de IAPP-pagina gaf een 404 en ik opende de AP-site niet; punt 2.1 is dus tweedehands (Pinsent Masons). De EDPB-richtsnoeren zelf (de PDF) las ik niet.
- **Google Maps Platform Service Specific Terms en de algemene voorwaarden (3.2.3)**: de pagina's werden afgekapt; ik kon niet lezen wat er staat over het bewaren van cijfers en reviewteksten, over afgeleide databanken of over een concurrerend product. Het Places-beleid (3.1) verwijst daarnaar.
- **Campercontact-voorwaarden voor consumenten, en de privacyverklaring van Campercontact en park4night**: de consumenten-URL's gaven een 404; niet verder gezocht.
- **Concrete APV's per gemeente**: ik controleerde geen enkele APV zelf. Zoekresultaten noemden Maassluis (camper als kampeermiddel in de APV 2026), Laren, Emmen en Hilvarenbeek (overnachten tussen zonsondergang en zonsopgang); dat zijn samenvattingen, geen gelezen artikelen, dus ik gebruik ze niet. Er is ook geen overzicht van hoeveel gemeenten art. 4:18 hebben overgenomen of wildkamperen hebben toegestaan; dat weet ik niet.
- **Boetehoogte en parkeerduur voor campers op straat**: onbekend (alleen commerciële bronnen; zie 1.2).
- **Rechtspraak**: een zoekopdracht naar uitspraken van de Raad van State of rechtbanken over camperverboden of over overnachten met campers gaf niets bruikbaars (de gevonden uitspraken gingen over campings, o.a. Terschelling en Zundert). Ik zeg daarom niet dat er geen rechtspraak is.
- **Het Nederlandse bericht over definitieve EDPB-richtsnoeren over gerechtvaardigd belang** (dutchitchannel.nl, 22 november 2026): 403.
- **Heiloo-raadsstuk en AP-cookiepagina** (uit het verslag van 10 december) heb ik niet opnieuw geprobeerd.
- **Telecommunicatiewet art. 11.7 en eenmanszaken**: de wettekst zelf heb ik niet gelezen; de vraag uit specs-nummer 135 blijft bij een jurist.

## Wat dit voor ons betekent

Drie voorstellen. De planner kiest; hier is niets besloten of uitgevoerd.

1. **De Google-voorwaarden voor het bewaren van reviews en velden laten lezen en het resultaat vastleggen (S).**
   Bewijs: 3.1 (bewaren alleen zoals "expressly permitted" in de Service Specific Terms; de 30-dagenregel geldt voor
   coördinaten; auteur en bronlink verplicht bij tonen) en 2.4 (we bewaren reviewteksten en alle API-velden intern;
   specs-nummer 141 zegt dat de 30-dagenregel voor cijfer en aantal "niet bevestigd" is). Voorstel: iemand leest
   de Places API-sectie van de Service Specific Terms en art. 3.2.3 van de algemene voorwaarden, en zet in
   [bronnenbeleid §3c](../bronnenbeleid.md) wat wel en niet mag. Patrick heeft het risico aanvaard; dit maakt alleen
   zichtbaar waar het uit bestaat. Daarbij hoort ook de logo-vermelding die specs 141 al noemt.

2. **Eén zin op de plekpagina's en bij "Hoe het werkt" dat staan buiten een kampeerplek in veel gemeenten niet mag (S).**
   Bewijs: 1.1 (de model-APV verbiedt kampeermiddelen buiten kampeerterreinen; gemeenten wijzen terreinen aan), 1.5 (de
   PRD sluit wildkamperen uit, maar in `web/src` staat geen tekst daarover). Voorstel: een korte, neutrale zin met verwijzing
   naar de APV van de gemeente, in de stijl van `vrijstaan-stijl`, zonder bedragen of dagen te noemen (die heb ik niet bij
   een bron). Onbekend blijft onbekend: we zeggen niet wat per gemeente geldt. Omvang S, plus een stijlcheck.

3. **Campergeldverordeningen als bron voor gemeentelijke camperplaatsen onderzoeken (M).**
   Bewijs: 1.3 (de verordening van Coevorden bevat prijs per etmaal incl. toeristenbelasting, stroomtarief, max. nachten
   en het begin van het etmaal om 16.00 uur, en staat in het Gemeenteblad). Het [bronnenbeleid](../bronnenbeleid.md) geeft
   gemeente- en overheidssites tier 1 (één bron is genoeg). Voorstel: een proef met een paar gemeenten (zoeken op
   "campergeld" in officielebekendmakingen.nl en lokaleregelgeving.overheid.nl), kijken of de velden prijs, toeslagen en
   max. nachten bij ons leeg staan voor die plekken, en pas dan beslissen. Onbekend: hoeveel gemeenten zo'n verordening
   hebben en of het etmaalbegin om 16.00 uur ergens anders ook zo vaak voorkomt. Raakt ook de woensdagonderwerpen
   (bronnen); de planner kan het daar plaatsen.
