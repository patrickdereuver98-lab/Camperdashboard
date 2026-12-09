# Droge proef van de lezer vóór de uitrol (9 december 2026)

> Bouwer 01:00, backlog 16. Doel: vóór de uitrol van de nieuwe lezer meten wat er live verandert, zonder live iets te
> wijzigen. Uitkomst: parser 48 (PR #250) had een regressie; die is gerepareerd als **parser 49**. De uitrol zelf wacht
> (de orchestrator rolt uit na de merge).

## Werkwijze

- Bron: alle 3.363 websiteteksten in `private.page_texts` (opgeslagen tussen 20 november en 8 december 2026, ingekort tot
  hoogstens 12.000 tekens, per pagina een kopregel `### <adres>`).
- Elke tekst terug naar eenvoudige HTML (één alinea per regel) en gelezen met drie versies van `extract.ts`: parser 47
  (live, uitgerold 3 december, commit `2a2053e`), parser 48 (#250) en parser 49 (deze branch).
- Vergeleken: `departure`, `checkout_until` en `checkin_from`.
- Beperking: de echte herlezing gebruikt de volledige HTML van de site; de ingekorte en platgeslagen tekst geeft een
  indicatie, geen voorspelling per plek. De gelezen teksten zijn niet in de repository gezet (websitetekst, deels met
  contactgegevens).

## Cijfers

| Vergelijking | Plekken met een ander tijdveld |
|---|---|
| 47 → 48 | 22 |
| 47 → 49 | 23 |
| 48 → 49 | 3 (De Huttert, Nij Wybranda, 't Zwammetje; alle drie juist volgens de bron) |

Met een vertrekregel uit de tekst: 47: 1.389, 48: 1.393, 49: 1.394.

## Regressie in parser 48

Parser 48 telt "Bed & Breakfast" en samengestelde woorden als verhuur. Daardoor gold de tarievenpagina van De Huttert
(Luttenberg) als "pagina die alleen over verhuur gaat" (`rentalOnlyPage`): de inleiding noemt "tarieven voor Camping,
Bed & Breakfast, Appartementen en De Huttert Stee" en dat zijn twee verhuurwoorden zonder het woord camper of
kampeerplaats. De hele pagina viel weg en daarmee "Aankomst na 13:00 uur".

Parser 49: verhuurwoorden in een zin die camping en verhuur naast elkaar opsomt (hoogstens drie woorden, dan een
komma, "en", "&" of "/", dan hoogstens drie woorden) tellen niet mee. Een eerste, bredere variant (elke zin met
"camping" overslaan) is verworpen: die maakte de safaritentenpagina van Weilust en de visbootpagina van 't Oude
Veerhuis tot campingpagina's en las daar de verhuurtijd (11:00 en 14:00).

Vastgelegd in de gouden set (`huttert-tarieven`) en in `tests/extract.test.ts` (beide falen op parser 48).

## Verschillen per plek (47 → 49)

`B` = veld staat vast door Beheer (`sources.beheer`); een herlezing verandert het dan niet.

| Plek | Veld | 47 | 49 | Live | Oordeel |
|---|---|---|---|---|---|
| camping-zwaakse-weel-goes | vertrek | leeg | vast 11:00 | vast 11:00 | beter |
| camping-de-peel-someren | vertrek | leeg | vast 11:00 | vast 11:00 | beter |
| ginsterveld-burgh-haamstede | vertrek | leeg | vast 11:00 | vast 11:00 | beter |
| de-molenhof-tubbergen | vertrek | leeg | vast 11:00 | vast 11:00 | beter |
| de-paal-bergeijk | vertrek, aankomst | leeg, 15:00 | vast 12:00, leeg | 12:00 B, 14:00 B | beter (B) |
| nij-wybranda-makkum | vertrek | leeg | vast 12:00 | 12:00 B | beter |
| t-zwammetje-gennep | aankomst | leeg | 13:00 | 13:00 | beter |
| de-huttert-luttenberg | aankomst | 13:00 | 13:00 | 13:00 | gelijk (48 verloor hem) |
| camping-t-veerhuys-blitterswijck | aankomst | leeg | 14:00 | leeg | nieuw |
| camping-eldorado-plasmolen | aankomst | leeg | 13:00 | leeg | nieuw |
| klein-canada-afferden-l | aankomst | leeg | 14:00 | leeg | nieuw |
| camping-hoeve-de-schaaf-heijen | aankomst | leeg | 13:00 | leeg | nieuw (D.1 noemde 13:00 als ontbrekend) |
| camping-sint-maartenszee-schagen | aankomst | leeg | 12:00 | leeg | nieuw |
| burgerfarm-dirkshorn, bergzicht-goor | aankomst | leeg | 14:00 | 14:00 B | gelijk aan Beheer |
| heetveld-sint-jansklooster | vertrektijd | 12:00 | 11:00 | 11:00 B | gelijk aan Beheer |
| de-zwinhoeve-retranchement | aankomst | 15:30 | leeg | 13:00 B | verhuurtijd weg (D.1) |
| ardoer-camping-duinoord-burgh-haamstede | aankomst | 15:00 | leeg | 15:00 | verhuurtijd weg, zie hieronder |
| domein-groot-besselink-almen | aankomst | 20:00 | leeg | 20:00 | onjuiste lezing weg, zie hieronder |
| mounewetter-witmarsum | vertrek, aankomst | vast 11:00, 15:00 | leeg | vast 11:00, 15:00 | zie hieronder |
| kallumaan-vollenhove | vertrek | vast 10:00 | leeg | vast 12:00 B | (B) |
| de-schans-alphen | vertrek, aankomst | vast 14:00, 12:00 | leeg | vast 12:00 B, 14:00 B | 47 verwisselde de tijden (B) |
| hofstede-elzenoord-vrouwenpolder, camperplaats-ureterp-drachten | aankomst | leeg | 14:00, 22:00 | | concept |

Wordt een vertrekregel of prijs leeg, dan wist `apply_scrape` die niet stil maar zet een voorstel in de Triage Inbox
(migratie `20261203100000_kernfeit_niet_stil_wissen`).

## Live gevonden, niet gewijzigd (voor de volgende dataronde)

Deze waarden staan nu live en kloppen volgens de bron niet. Ze zijn niet aangepast: dat is een aparte datataak met
back-up, net als D.1.

| Plek | Live | Volgens de site |
|---|---|---|
| ardoer-camping-duinoord-burgh-haamstede | aankomst 15:00 | "Als u een kampeerplaats gereserveerd heeft, kunt u vanaf 14.00 uur op de plaats en dient u uiterlijk 11.00 uur te vertrekken." 15:00 is de verhuuraccommodatie |
| domein-groot-besselink-almen | aankomst 20:00 | "Aankomst op de camping met voertuig is na 20:00 uur niet toegestaan" (laatste aankomst, geen begintijd) |
| mounewetter-witmarsum | aankomst 15:00 | "Aankomst kampeervelden na 13.00 uur en vertrek voor 11.00 uur (hoogseizoen)." 15:00 is verhuur |
| weilust-den-burg | vertrek 11:00 | "Uitchecken voor 12.00 uur (safaritenten 11.00 uur)" |
