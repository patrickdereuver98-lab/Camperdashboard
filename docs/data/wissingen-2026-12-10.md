# Vier wissingen van 10 december (backlog 56, T5)

**Datum:** vrijdag 11 december 2026 · bouwer · bron: live database (`private.field_log`, `private.page_texts`,
`private.herlees_20261210`) en de websites zelf, opgehaald op 11 december rond 06:05 UTC.

`health()` gaf op 11 december `core_wiped_24h` 4. Alle vier de wissingen kwamen van dezelfde schrijver:
`public.apply_scrape`, aangeroepen door de stealth-lezer (`apply_stealth`) met parser 49, tijdens herlees-portie 2
(T4 van 10 december). Geen beheerder, geen inzending en geen AI-lezer.

## Per plek

| Plek | Veld en oude waarde | Waarom gewist | Staat het nog op de site? | Besluit |
|---|---|---|---|---|
| `stadsparkeerrerein-haagweg-leiden-leiden` (08:17 UTC, log 2889) | `times_note`: "4.2 De Parkeeraccommodaties van STADSPARKEERPLAN zijn 24 uur per dag opengesteld" (parser 45) | Parser 49 nam de zin niet meer over; de tijdnotitie had geen regel tegen stil wissen | **Ja.** De gelezen tekst van 10 december (pdf met de algemene voorwaarden van parkingleiden.com) bevat letterlijk: "4.2 De Parkeeraccommodaties van STADSPARKEERPLAN zijn 24 uur per dag opengesteld." | **Fout gewist. Teruggezet** met slot (`sources.beheer` bevat nu `times_note`), back-up `private.wissingen_20261211` ([correcties.sql](wissingen-2026-12-10/correcties.sql)) |
| `jagtveld-camperplaats-hoek-van-holland-hoek-van-holland` (08:40 UTC, log 2972) | `price_extras`: Stroom € 0,60 per kWh (parser 43) | Plek zonder nachtprijs; de regel van 9 december hield toeslagen alleen vast als er een prijs bleef | Nee. De zes gelezen pagina's noemen geen bedrag voor stroom; de FAQ zegt: "De prijzen verschillen per periode, type plaats en extra's. Bekijk alle tarieven via Zoek & Boek." | Terecht weg: de bron noemt het bedrag niet meer |
| `boscamping-appelscha-appelscha` (08:40 UTC, log 2973) | `price_extras`: Hond € 3,50 per nacht (parser 43) | Zelfde regel: geen nachtprijs | Nee. Zeven gelezen pagina's, geen bedrag voor een hond; de camperpagina noemt alleen het totaal per nacht ("€ 31,80") in een boekingstabel | Terecht weg: de bron noemt het bedrag niet meer |
| `minicamping-de-stamhoeve-haaren` (08:57 UTC, log 3007) | `price_extras`: Stroom € 1 per nacht (parser 43) | Zelfde regel: geen nachtprijs | Nee. De pagina "Tarieven minicamping 2027" (stamhoeve.nl/tarieven/, 11 december) heeft een kop maar geen bedragen; de faciliteitenpagina noemt alleen "6 tot zelfs 16 Ampère stroom aansluiting" | Terecht weg: de bron noemt het bedrag niet meer |

## Hadden het voorstellen moeten zijn?

Ja, alle vier. De kernbelofte is "nooit stil wissen", en `health()` telt `times_note` en `price_extras` mee als
kernfeit. Drie wissingen waren inhoudelijk juist, maar alleen achteraf te controleren; één was fout en bleef een dag
onopgemerkt. Migratie `20261211060000_notitie_en_toeslagen_niet_stil_wissen.sql` sluit beide gaten:

- toeslagen blijven ook zonder nachtprijs staan; het wissen wordt een voorstel in de Triage Inbox. Wist de lezing een
  bestaande prijs zelf, dan gaan de toeslagen mee (zoals sinds 9 december);
- de tijdnotitie blijft staan en het wissen wordt een voorstel; noemt de site later weer een notitie, dan vervalt het.
  Verandert de lezing een bestaande vertrekregel, dan gaat de oude notitie mee weg zoals voorheen: die is vaak de
  bronzin van de oude regel en zou de nieuwe tegenspreken (review);
- `private.apply_queue_row` aanvaardt nu `times_note`. Voorheen faalde goedkeuren van een `times_note`-voorstel met
  "Veld times_note kan niet via de inbox worden aangepast"; op 11 december wachtten er 29.

Herbouwtest `17_notitie_niet_stil_wissen` (nieuw) en `14_toeslagen_niet_stil_wissen` (geval 4 aangepast, 4b nieuw)
slagen samen met 02, 03, 06 en 07 droog
op live in een teruggedraaide transactie mét de migratie, en falen zonder ("notitie stil gewist", "toeslagen zonder
prijs stil gewist").

## Gevolg voor volgende lezingen

Op 11 december hebben 480 gepubliceerde plekken toeslagen zonder nachtprijs en 1.588 een tijdnotitie van de site (geen
van beide op slot). In de afgelopen 30 dagen gingen 27 notities en 58 toeslagen stil weg; voortaan worden dat
voorstellen. Geen plek valt door deze migratie terug naar concept: waarden blijven alleen langer staan.

## Uit de review (database-reviewer, één ronde)

| Bevinding | Ernst | Status |
|---|---|---|
| Toeslagen gingen nog stil weg bij een plek die al geen prijs had maar `price_eur` in `website_fields` had (6 plekken live) | belangrijk | Opgelost: alleen het wissen van een bestaande prijs neemt toeslagen mee; geval 4b in test 14 |
| Oude tijdnotitie kon blijven naast een nieuwe vertrekregel (1.606 plekken met notitie en regel) | belangrijk | Opgelost: bij een veranderde regel gaat de notitie mee weg; geval 7 in test 17 |
| Goedkeuren van een `times_note`-voorstel maakt de vertrekcontrole leeg (trigger `places_before_write`) | klein | Open, in de backlog onder "Opgemerkt" |
| Een verouderd wis-voorstel voor de notitie vervalt ook als de lezer de nieuwe notitie overslaat (vertrekregel blijft) | klein | Open, geen dataverlies; in de backlog |
| Goedgekeurd wissen van de notitie laat een vertrekregel zonder bronzin | klein | Bewust: beheer heeft dan gekozen; genoteerd |
