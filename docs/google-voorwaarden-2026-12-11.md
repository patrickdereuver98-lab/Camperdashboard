# Google-voorwaarden voor het bewaren van Places-gegevens (11 december 2026)

> Bouwer 20:08 UTC, backlog 59 (onderzoek 11 december, voorstel 1). Doel: per soort veld vastleggen wat de voorwaarden
> van Google zeggen, met bron en datum. **Dit beoordeelt het besluit van Patrick niet** (21 en 22 november 2026,
> [bronnenbeleid §3c](bronnenbeleid.md), README 141): hij heeft het risico bewust aanvaard. Dit is alleen de feitenlijst.

## Hoe ik gelezen heb en wat dat waard is

Drie pagina's opgehaald op 11 december 2026 (de ophaaltool gaf een opgeslagen kopie van 20 tot 27 oktober en vat de
pagina samen; de aanhalingen hieronder komen uit die samenvatting en zijn niet naast de live pagina gelegd). Wat ik niet kon
lezen staat als "niet gelezen". De EEA-tak is niet volledig gelezen: de verwijzing naar de "Places API EEA Permitted Uses"
leidt naar een pagina die ik niet heb.

| Bron | Datum op de pagina |
|---|---|
| [Google Maps Platform Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) (niet-EEA) | laatst gewijzigd 15 oktober 2026 |
| [EEA Service Specific Terms](https://cloud.google.com/terms/maps-platform/eea/maps-service-terms) | laatst gewijzigd 10 juni 2026 |
| [Policies and attributions for Places API](https://developers.google.com/maps/documentation/places/web-service/policies) | laatst bijgewerkt 23 oktober 2026 |

**Vraag aan Patrick (open):** welke set voorwaarden geldt hangt af van het factuuradres van het Google-account (de
niet-EEA-pagina zegt dat ze voor klanten zonder EEA-factuuradres gelden). Staat de sleutel `GOOGLE_PLACES_API_KEY` op een
account met een Nederlands of ander EEA-factuuradres? Beide sets zeggen over opslaan hetzelfde voor zover ik ze las.

## Per soort veld

| Veld | Wat de tekst zegt | Mag? | Wat wij doen |
|---|---|---|---|
| `place_id` | Service Specific Terms A.3: "Customer may cache the Google ID values from the Services that return such field and allow caching … For example, Customer may cache (a) place_id from Places API …". Beleidspagina: "You can therefore store place ID values indefinitely." | **Mag** | bewaren onbeperkt (bronnenbeleid §1) |
| Coördinaten | Niet-EEA B.14.3 en EEA 15.4: "Customer may temporarily cache latitude and longitude values from the Places API for up to 30 consecutive calendar days, after which Customer must delete the cached latitude and longitude values." | **Mag, hoogstens 30 aaneengesloten kalenderdagen** | `place_google` en `private.place_google_details` hebben geen aparte wisroutine voor coördinaten die ik kon vinden; niet nagekeken in de code |
| Cijfer en aantal (`rating`, `userRatingCount`) | Niet genoemd in de twee voorwaardenpagina's. Beleidspagina: "You must not pre-fetch, cache, or store Places API content beyond the allowed exceptions." Als uitzonderingen noemt ze place ID (onbeperkt) en, via de voorwaarden, de coördinaten | **Niet te lezen als toegestaan.** Er is geen uitzondering voor dit veld gelezen | bewaard in `place_google`, na 30 dagen vernieuwd of niet meer getoond (README 141) |
| Reviewtekst en reviewcijfer | Niet genoemd in de voorwaardenpagina's; dezelfde algemene zin over niet opslaan | **Niet te lezen als toegestaan** | bewaard intern in `private.place_google_reviews` (§3c), nooit op de site |
| Overige velden (adres, website, telefoon, openingstijden, voorzieningen) | Idem | **Niet te lezen als toegestaan** | bewaard intern in `private.place_google_details` (§3c, 22 november) |
| Foto's | Niet genoemd; wij bewaren geen foto's van Google | n.v.t. | geen |
| Attributie bij tonen | A.2: "Customer will attribute all the Services in accordance with the Documentation." Beleidspagina: "Attribution should take the form of the Google Maps logo whenever possible", en "You must always credit the author when displaying photos or reviews." | Verplicht bij tonen | wij tonen alleen cijfer, aantal en voorbehoud; geen reviews of foto's. Of het cijfer een Google-logo of -naam moet dragen is niet nagekeken |
| Google-inhoud met een kaart | EEA 15.1: "Other than latitude, longitude, and place_id, Customer must not use Google Maps Content from the Places API With any Map." | Beperkt | onze kaart is MapLibre met OpenStreetMap; niet nagekeken of Google-gegevens ooit op die kaart staan |

## Wat dit zegt, zonder het besluit te beoordelen

- Uitdrukkelijk toegestaan en gelezen: `place_id` (onbeperkt) en coördinaten (hoogstens 30 dagen).
- Voor cijfer, aantal, reviewtekst en de overige velden vond ik **geen uitzondering** en wel de algemene zin dat opslaan
  buiten de uitzonderingen niet mag. Dat komt overeen met wat het bronnenbeleid al als risico noemt.
- **Niet gelezen:** de "Places API EEA Permitted Uses", de Documentation waar A.2 naar verwijst, en of er een aparte regel
  voor `rating` bestaat in de veldlijst van de Places API (New). Een volgende ronde kan die pagina's lezen.
- Niet veranderd: code, data, besluiten. `place_google` en de 30-dagenregel (README 141, nummer "niet bevestigd") blijven
  zoals ze waren; dit verslag bevestigt dat de 30 dagen voor coördinaten in beide sets van voorwaarden staan.
