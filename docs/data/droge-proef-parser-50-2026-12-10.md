# Droge proef parser 50: twee vertrektijden (10 december 2026)

> Bouwer 12:00 UTC, backlog 51. Doel: de lezer laat het vertrekveld niet meer leeg als de site een tijd voor kamperen
> én een tijd voor verhuur noemt, zonder dat er elders iets verkeerd bij komt. Live is niets gewijzigd; `pipeline`
> uitrollen doet de orchestrator na de merge.

## Aanleiding

Herlees-portie 2 ([verslag](herlees-portie-2-2026-12-10.md)) gaf bij De ReCreatie, Kallumaan en 't Haller een
voorstel om een juiste vertrekregel te wissen. Parser 49 zei "Twee vertrektijden op de site: niet ingevuld" (De ReCreatie,
't Haller) of vond helemaal geen tijd (Kallumaan).

## Wat parser 50 anders doet

1. **Twee tijden, de ene in een stuk over verhuur:** per tijd kijkt de lezer naar de 400 tekens ervoor. Is het laatst
   genoemde woord een verhuurwoord ("Hutjes", "vakantiewoning", "accommodatie", "safaritent") of een kampeerwoord
   ("kampeermiddel", "camper", "tent", "caravan", "standplaats")? Valt de verhuurtijd weg en blijft er precies één tijd
   over met een kampeerwoord ervoor, dan geldt die. Zonder kampeerwoord blijft het "Twee vertrektijden" (geen bewijs).
   "Camping" telt niet mee, want dat woord staat ook in verhuurstukken.
2. **"Tentplekken" en "tot" bij de kampeerplek:** "Uitchecken kan bij accomodaties tot 10:00 uur en voor kampeer-,
   camper- en tentplekken tot 12:00 uur" geeft 12:00. "Tot" telt alleen als het vertrekwoord in dezelfde zin staat;
   zo leest de lezer bij Siblu Lauwersoog niet de tijd van de Franse parken ("Voor kampeerplaatsen kun je tot 12:00 uur
   uitchecken", onder de vraag "Hoe laat mag ik uitchecken?").
3. **Twee fouten die de proef boven water bracht:**
   - "waar de veerboot van Wagenborg om 09.30 vertrekt" (De Rousant): staat de tijd vóór het werkwoord, dan kijkt de
     lezer 60 tekens terug naar het onderwerp (was 30), zodat "veerboot" de tijd uitsluit.
   - "Relax-vertrek vóór 13:00 uitrijden i.p.v. 11:00 | € 6,00" (De Rijnstrangen): een tijd met "i.p.v." of "in plaats
     van" erna is een betaalde optie, geen vertrektijd.

`PARSER` in `pipeline/index.ts` is opgehoogd naar 50.

## Werkwijze

- Bron: alle **3.387** websiteteksten in `private.page_texts` (stand 10 december 2026, 12:05 UTC), per pagina een
  kopregel `### <adres>`, terug naar eenvoudige HTML (één alinea per regel), gelezen met `extract()` van parser 49
  (`origin/acceptatie`) en parser 50 (deze branch). Vergeleken: `departure`, `checkout_until`, `checkin_from`.
- Zelfde beperking als op 9 december: de echte herlezing gebruikt de volledige HTML; dit is een indicatie per plek.
  De teksten zijn niet in de repository gezet (websitetekst, deels met contactgegevens).

## Cijfers

| | Parser 49 | Parser 50 |
|---|---|---|
| Teksten met een vertrekregel | 1.400 | 1.418 |
| "Twee vertrektijden: niet ingevuld" | 81 | 64 |
| Plekken met een ander tijdveld | | 20 |

## Verschillen per plek (49 → 50)

"Live" is de waarde in `places` op 10 december. Alle 18 nieuwe vertrekregels zijn gelijk aan de live waarde (die
kwam uit een oudere parser of van Beheer); geen enkele bestaande vertrekregel verandert in een andere tijd behalve
De Rijnstrangen, waar 50 de live waarde terugvindt.

| Plek | 49 (vertrek, aankomst) | 50 (vertrek, aankomst) | Live vertrek | Oordeel |
|---|---|---|---|---|
| de-recreatie-leusden | leeg, leeg | 12:00, leeg | 12:00 | beter (Hutjes 11 uur wijkt) |
| kallumaan-vollenhove | leeg, 15:00 | 12:00, 15:00 | 12:00 | beter (accommodaties 10:00 wijkt) |
| t-haller-vorden | leeg, 13:15 | 12:00, 13:15 | 12:00 | beter (vakantiewoning 10.30 wijkt) |
| de-broodkist-middelburg | leeg, 13:00 | 11:00, 13:00 | 11:00 | beter |
| de-carlton-noordwijk | leeg, 15:00 | 12:00, 15:00 | 12:00 | beter |
| de-veentjes-ijhorst | leeg, 13:00 | 12:00, 13:00 | 12:00 | beter |
| de-veldzijde-losser | leeg, 14:00 | 11:00, 14:00 | 11:00 | beter |
| landal-esonstad-anjum | leeg, leeg | 12:00, leeg | 12:00 | beter |
| minicamping-de-huifkar-drachtstercompagnie | leeg, 13:00 | 11:00, 13:00 | 11:00 | beter |
| pieter-s-farm-scherpenzeel | leeg, 15:00 | 11:00, 15:00 | 11:00 | beter |
| vakantiepark-de-sikkenberg-onstwedde | leeg, 16:00 | 12:00, 16:00 | 12:00 | beter |
| camping-appartementen-de-duinkant-terschelling-oosterend | leeg, leeg | 11:00, leeg | 11:00 | beter |
| camping-de-peelweide-grashoek | leeg, 13:00 | 12:00, 13:00 | 12:00 | beter |
| camping-de-rousant-ulrum | leeg, 14:00 | 12:00, 14:00 | 12:00 | beter (veerboot 09.30 telt niet meer) |
| camping-de-watertoren-landgraaf | leeg, 13:00 | 11:00, 13:00 | 11:00 | beter |
| camping-duin-en-strand-scharendijke | leeg, 14:00 | 12:00, 14:00 | 12:00 | beter |
| camping-rozenhof-vijlen | leeg, 13:00 | 11:00, 13:00 | 11:00 | beter |
| kampeerbos-de-simonshoek-meijel | leeg, 12:00 | 12:00, leeg | 12:00 | beter (12:00 was de vertrektijd, twee keer gelezen) |
| de-rijnstrangen-aerdt | 13:00, 12:00 | 11:00, 14:00 | 11:00 | beter (13:00 en 12:00 waren de betaalde "Relax"-tijden; "Inchecken kan vanaf 14:00 & uitchecken tot 11:00") |
| camping-heino-heino (concept) | leeg, 17:00 | leeg, leeg | leeg | beter (17:00 kwam uit een review: "Inchecken kon pas om 17:00 uur in plaats van 16:00 uur") |

## Gevolgen voor de live data

- Geen enkele plek kan door deze wijziging van gepubliceerd naar concept vallen (trigger `places_before_write`): parser
  50 wist in de proef geen vertrekregel en geen prijs; hij vult 18 vertrekregels in die live al zo staan, en
  verandert er één (De Rijnstrangen) naar de live waarde. Twee aankomsttijden vallen weg (Heino, concept; Simonshoek,
  gelijk aan de vertrektijd).
- De 7 wis-voorstellen van portie 2 die "afwijzen" kregen, worden bij De ReCreatie, Kallumaan en 't Haller na de
  volgende lezing met parser 50 niet opnieuw gemaakt. Appelscha, Victoria en De Stamhoeve blijven: daar las de
  stealth-lezer de pagina met de zin niet (tweede punt van taak 51, nog open).

## Nog open (tweede punt van taak 51)

Welke pagina's kiest de stealth-lezer, en waarom niet de FAQ of tarievenpagina met de vertrekzin (Appelscha, Victoria,
De Stamhoeve; 4 tot 7 pagina's per site)? Niet in deze PR: dat raakt de paginakeuze van de stealth-lezer, niet
`extract.ts`. Staat als vervolg in de backlog.

## Gouden set en tests

- Drie nieuwe gevallen in `web/tests/golden/gevallen.ts` (`recreatie-faq`, `kallumaan-faq`, `haller-tarieven`), met
  uitsneden zonder contactgegevens. Alle drie falen op parser 49 en slagen op 50. Gouden set 31/31.
- `web/tests/extract.test.ts`: drie tests (twee stukken, "tot" in dezelfde zin, veerboot en "i.p.v."), falen alle drie
  op parser 49.
