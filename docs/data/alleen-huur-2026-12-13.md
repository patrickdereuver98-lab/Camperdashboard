# Plekken met alleen huurverblijven nagelopen (13 december 2026)

> Bouwer 02:00 UTC, backlog 67d. De controle `node web/scripts/alleen-huur.mjs` (backlog 67c) meldde 15 gepubliceerde
> plekken. Per plek de website gelezen (13 december) en besloten: heeft de plek kampeer- of camperplaatsen voor losse
> gasten, en hoort de getoonde tijd daarbij? Onbekend blijft leeg.

## Uitkomst

| Plek | Wat de website zegt | Besluit | Status na |
|---|---|---|---|
| `camping-vis-west-terschelling` | Website is verhuurder De Haan: "Beschikbare accommodaties op deze camping: Stern Ibis". De 10:00 hoort bij een midweek in die huurchalets | tijd leeg (twijfel: of de camping zelf plaatsen heeft, staat er niet) | concept |
| `campland-arcen-arcen` | "Drie type podhouses"; "Inchecken kan vanaf 15:00, uitchecken is rond 10:30" staat bij de pods | tijd leeg | concept |
| `de-akker-ommeren` | "Heerlijk overnachten in één van onze pipowagens", 2 pipowagens; "Uitchecktijd: 11:00" | tijd leeg | gepubliceerd (seizoen en stroom) |
| `de-pindabult-nijverdal` | Scouting De Reggegroep: "Primitief kampterrein geschikt voor maximaal 40 personen", verhuur aan groepen; de 12.00 is de dag van de blokhuthuur | tijd leeg | concept |
| `de-roerdomp-oost-west-en-middelbeers` | "groepsaccommodatie voor groepen van 10 tot 300 personen", kamperen alleen als groep; "De slaapzalen moeten om 10.00u al leeg zijn" | tijd leeg | gepubliceerd (seizoen en stroom) |
| `schreiershoek-dokkum` | Vakantiepark met vakantiehuizen; FAQ: "Je kunt vanaf 15:00 uur inchecken in jouw vakantieverblijf". Geen kampeerplaats op de site | tijd leeg | concept |
| `waterpark-langelille-langelille` | Dormio Waterpark Langelille: "Luxe strandlodges en watervilla's"; 16.00 / 10.00 horen daarbij | tijd leeg | concept |
| `waterpark-langelille-langelille-2` | Zelfde park (andere OSM-vorm, website `dormio.nl`) | tijd leeg | concept |
| `vakantiepark-mooi-oavelt-havelte` | "Een jaarplaats in Drenthe voor uw stacaravan of chalet"; geen plaats voor een nacht | niets (tijd was al leeg) | gepubliceerd |
| `erve-raewyck-radewijk` | [Kamperen](https://www.raewyck.nl/huren/kamperen/): 12 kampeerplaatsen voor tent, caravan of camper. [Goed om te weten](https://www.raewyck.nl/het-park/goed-om-te-weten/): "Wanneer je verbleef op een kampeerplaats dien je voor 12.00 uur uit te checken." en "Kom je kamperen dan kan je vanaf 13.00 uur inchecken." | 12:00 klopte; aankomst 13:00 en notitie met deze zinnen | gepubliceerd |
| `natuurkampeerterrein-gloeiend-groen-gassel` | [Natuurkampeerterrein](https://www.gloeiend-groen.nl/natuurkampeerterrein/): "Je bent welkom vanaf 13:00 uur. Op de dag van vertrek vragen we je om je plek om 12:00 uur vrij te maken" | 12:00 klopte; aankomst 13:00 en notitie bijgewerkt | gepubliceerd |
| `landgoed-wilgenheerd-ulrum` | [Logeren op de camping](https://www.wilgenheerd.nl/logeren-op-de-camping/): 13 plekken voor tent, vouwwagen, kleine caravan en kampeerbusje tot 5 meter; "Welkom tussen 15-19 uur, vertrek voor 11.30 uur." | vertrek 11:30, aankomst 15:00 tot 19:00 met dat citaat (op 12 december leeggemaakt omdat de bewaarde tekst over de boerderij ging) | gepubliceerd |
| `het-zonnige-veld-heiloo` | [Tarieven camping](https://hetzonnigeveld.nl/tarieven-camping/): "De aankomsttijd voor de camping is vanaf 13:00 uur, de vertrektijd is uiterlijk 11:00 uur." | klopte, niets gewijzigd | gepubliceerd |
| `de-kreitsberg-zeeland` | [Boerderijcamping](https://www.dekreitsberg.nl/nl/boerderijcamping/): "vijfentwintig ruime plaatsen"; geen vertrektijd, wel "inchecken op de camping vanaf 14:00 uur tot maximaal 20:00 uur" | niets (tijd blijft leeg) | gepubliceerd |
| `de-tureluur-bladel` | Menu met "Minicamping, Informatie, Tarieven" naast de groepsaccommodatie; de tekst laadt met JavaScript, geen tijd gelezen | niets (tijd blijft leeg) | gepubliceerd |

**Hoe vaak klopte de melding?** 9 van de 15 plekken hebben geen kampeer- of camperplaats voor losse gasten (8 met een
verkeerde tijd, plus Mooi Oavelt zonder tijd). 6 zijn campings waarvan de bewaarde tekst de kampeerpagina miste: vals
alarm. Dat is 60% raak.

**Besluit over de publicatiestap: niet nu.** Bij 40% vals alarm zou een blokkade in `places_before_write` of in de
pipeline echte campings van de site halen. De controle blijft een los script, en de 15 besluiten staan in `NAGELOPEN` in
het script: een camping wordt niet meer gemeld, een plek zonder kampeerplaats alleen weer als er een tijd terugkomt. Voor
de 68 concepten geldt de controle als nakijklijst vóór het publiceren (`--concept`).

## Live gewijzigd (13 december, ±02:30 UTC)

Back-up vooraf: `private.b67d_alleen_huur_20261213` (11 rijen; RLS aan, geen rechten voor `anon` en `authenticated`).
Elk aangeraakt veld staat op slot in `sources.beheer` (R61). Terugzetten: zie de kop van
[`correcties.sql`](alleen-huur-2026-12-13/correcties.sql). De back-up mag weg na 13 maart 2027.

Telling vóór en na: gepubliceerd 2.504 → 2.498 (6 naar concept: Camping Vis, Campland, De Pindabult, Schreiershoek en
beide Langelille), gepubliceerd met vertrekregel 1.718 → 1.711 (8 leeg, Wilgenheerd erbij), concept 1.070 → 1.076. Geen
vertrekcontrole leeggemaakt (die was bij alle 11 leeg). Na de correctie meldt de controle 0 gepubliceerde plekken (9 al
nagelopen).

Wachtende voorstellen in de inbox voor deze plekken, niet aangeraakt (beslissen blijft bij de beheerder, P22): wissen van
de vertrekregel bij Camping Vis, De Akker, De Roerdomp en Schreiershoek (nu al leeg, dus zonder gevolg), en bij Erve
Raewyck en Gloeiend Groen (de tijd klopt: advies afwijzen); bij Wilgenheerd een wis-voorstel dat na deze correctie de
juiste 11:30 zou wissen (afwijzen). Verder prijs (Campland) en seizoen (Het Zonnige Veld).

## Open

> Beide punten hieronder zijn afgehandeld in backlog 67e ([verslag](geen-kampeerplaats-2026-12-13.md)): de vier plekken
> staan sinds 13 december 04:20 UTC als concept met `status_locked`.

- **Nog gepubliceerd zonder kampeerplaats voor losse gasten:** De Akker (pipowagens), De Roerdomp (groepen) en Mooi
  Oavelt (jaarplaatsen). Ze halen genoeg kernfeiten zonder vertrekregel. Van de site halen kan alleen met
  `status_locked`; dat is een productkeuze en staat als backlog 67e.
- **Landgoed Wilgenheerd is in 2027 dicht:** "In 2027 is Wilgenheerd gesloten voor gasten. We nemen een sabbatical"
  (beide pagina's). De plek staat gepubliceerd zonder seizoen. Ook backlog 67e.
- **Camping Vis:** of de camping zelf (Formerum 24) kampeerplaatsen heeft, vond ik niet; de website die wij hebben is
  van een verhuurder. Zonder eigen bron blijft de tijd leeg.
