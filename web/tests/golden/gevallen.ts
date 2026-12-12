// Gouden set (dataplan november 2026, spoor 1.1; review R69): echte pagina's van camperplaatsen en campings met wat
// er volgens die pagina letterlijk klopt. Opgehaald op 20 november 2026 met pg_net (zelfde User-Agent als de lezer),
// alleen de tekst rond tarieven en tijden bewaard (paginas/<naam>.txt). De verwachting gaat over wat op déze pagina
// staat, niet over wat elders op de site staat.
//
// Velden:
// - vertrek: "vast" | "vrij" | "per24" of null (de pagina zegt niets bruikbaars: leeg laten)
// - tijd: vertrektijd bij "vast"
// - prijs: nachtprijs (laagste camper- of kampeerplaatsprijs) of null
// - extrasWel / extrasNiet: toeslagen die er wel of juist niet (met dat etiket) mogen staan
// - lengte / nachten: maximale camperlengte en maximaal aantal nachten
// - extra: meer pagina's van dezelfde site (paginas/<naam>), samen gelezen zoals de lezer een site leest
// - todo: bekend verschil dat nog open staat (de test meldt het, maar faalt er niet op)

export type Extra = { label: string; amount: number };
export type Geval = {
  naam: string;
  url: string;
  vertrek?: "vast" | "vrij" | "per24" | null;
  tijd?: string;
  vertrekNiet?: "vast" | "vrij" | "per24";
  aankomst?: string;
  prijs?: number | null;
  extrasWel?: Extra[];
  extrasNiet?: Extra[];
  lengte?: number;
  nachten?: number;
  extra?: string[];
  todo?: string;
};

export const GEVALLEN: Geval[] = [
  // Backlog 47 (12 december 2026): parser 49 las bij Keijser "Kind 6" (de 6 is de toeslag voor een derde persoon, kinderen
  // zijn 4,50) en bij De Horizon "Hond 10" (per boeking, alleen voor hutten). Halve toeslagen horen niet in een voorstel.
  // Uitsnede uit private.page_texts (10 december 2026).
  {
    naam: "keijser-den-burg",
    url: "https://www.texelseasperge.nl/boerencamping/",
    extrasWel: [
      { label: "Toeristenbelasting", amount: 2.65 },
      { label: "Extra persoon", amount: 6 },
      { label: "Kind", amount: 4.5 },
      { label: "Hond", amount: 2 },
    ],
    extrasNiet: [{ label: "Kind", amount: 6 }],
  },
  {
    naam: "de-horizon",
    url: "https://dehorizonmolenrij.nl/mini-camping",
    extrasWel: [{ label: "Toeristenbelasting", amount: 2 }],
    // 10 euro per boeking geldt alleen voor de hutten, niet voor een kampeerplek
    extrasNiet: [{ label: "Hond", amount: 10 }],
  },
  // Herlees-portie 2 (10 december 2026, backlog 51): de site noemt een vertrektijd voor kamperen én een voor verhuur.
  // Parser 49 liet het veld leeg ("Twee vertrektijden"); de tijd van de kampeerplek geldt. Uitsnede uit
  // private.page_texts (opgeslagen 10 december 2026), zonder contactgegevens.
  {
    naam: "recreatie-faq",
    url: "https://www.derecreatie.nl/veel-gestelde-vragen",
    // 11 uur is de tijd van de Hutjes (kopje "Voor de Hutjes:")
    vertrek: "vast",
    tijd: "12:00",
  },
  {
    naam: "kallumaan-faq",
    url: "https://www.netl.nl/campingkallumaan",
    // 10:00 is de tijd van de accommodaties, in dezelfde zin
    vertrek: "vast",
    tijd: "12:00",
    aankomst: "15:00",
  },
  {
    naam: "haller-tarieven",
    url: "https://thaller.nl/tarieven-huur-campingplaats-vakantiehuis-of-safaritent/",
    // 10.30 uur hoort bij de vakantiewoning, verderop op dezelfde tarievenpagina
    vertrek: "vast",
    tijd: "12:00",
    aankomst: "13:15",
  },
  // Herlees-portie 3 (11 december 2026, backlog 63): twee vertrektijden op één pagina, de kampeertijd staat er met
  // naam. Parser 50 liet het veld leeg ("Twee vertrektijden"). Uitsnede uit private.page_texts (11 december 2026).
  {
    naam: "blauwe-lantaarn-faq",
    url: "https://www.deblauwelantaarn.nl/veelgestelde-vragen",
    // 10.30 en 15.00 uur zijn voor wie iets gehuurd heeft; "13.oo uur" (letters o) knipte de zin met "Kampeerplaatsen" door
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:00",
  },
  {
    naam: "rollecate-huisregels",
    url: "https://minicampingrollecate.nl/over-de-camping/huisregels/",
    // 10.00 uur is "bij huur van een caravan"
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "14:00",
  },
  // Tweede steekproef (8 december 2026, backlog 16): twee tijden op één site, de kampeer- of camperpagina wint van de
  // verhuurpagina (B&B, appartement, chalet). Opgehaald op 9 december 2026.
  {
    naam: "huttert-tarieven",
    url: "https://www.dehuttert.nl/tarieven/",
    // Een campingpagina die B&B en appartementen opsomt naast "Camping" gaat niet alleen over verhuur (droge proef
    // parser 48 op private.page_texts, 9 december 2026: de tijden vielen weg)
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:00",
  },
  {
    naam: "bovenstebos-kampeer",
    url: "https://bovenstebos.nl/kampeerboomgaard/",
    extra: ["bovenstebos-landhuis"],
    // 11:00 en 15:00 zijn de tijden van het landhuis (B&B)
    vertrek: "vast",
    tijd: "12:00",
  },
  {
    naam: "kanhoeve-camping",
    url: "https://kanhoeve.nl/minicamping-friesland",
    extra: ["kanhoeve-appartementen"],
    // 10:00 en 15:00 zijn de tijden van de appartementen
    vertrek: "vast",
    tijd: "11:30",
    aankomst: "13:30",
  },
  {
    naam: "zwinhoeve-camper",
    url: "https://www.zwinhoeve.nl/nl/kampeerplaats-details/453/camperplaats",
    extra: ["zwinhoeve-chalet"],
    // Kopje en tijd in losse blokken van het boekingsblok; 15:30 en 10:30 horen bij de Zwinchalets en Zwinlodges
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:00",
  },
  {
    naam: "posthoorn-kamperen",
    url: "https://www.campingdeposthoorn.nl/verblijf/kort-kamperen/",
    extra: ["posthoorn-prijslijst"],
    // "Verhuur accomodaties" (zo gespeld) met 15:00 en 10:00 gaat over de stacaravans en suites
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:00",
  },
  {
    naam: "gideonse",
    url: "https://minicamping-gideonse.nl/tarieven/extra-opties/",
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:30",
    prijs: null,
    // € 8,18 is een logé, € 3,50 is bezoek: geen kind en geen verplichte prijs per persoon
    extrasNiet: [{ label: "Kind", amount: 8.18 }, { label: "Per persoon", amount: 3.5 }],
  },
  {
    naam: "mastendol",
    url: "https://www.mastendol.nl/verblijven/tarieven-2025",
    vertrek: "vast",
    tijd: "12:00",
    prijs: 27,
    extrasWel: [{ label: "Toeristenbelasting", amount: 1.75 }, { label: "Extra persoon", amount: 4.5 }],
  },
  {
    naam: "bloemenveld",
    url: "https://www.camperplaats-bloemenveld.nl/",
    vertrek: "per24",
    prijs: 16.5,
    extrasWel: [{ label: "Extra persoon", amount: 2.5 }],
  },
  {
    naam: "kluijthoek-chalets",
    url: "https://www.kluithoek.nl/tarieven-chalets/",
    // De tijden en prijzen op deze pagina gaan over de chalets
    vertrek: null,
    prijs: null,
  },
  {
    naam: "welgelegen",
    url: "https://www.campinghoevewelgelegen.nl/tarieven-svr-camping-hoeve-welgelegen-in-hijken-midden-drenthe/",
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:00",
    prijs: 20,
    extrasWel: [{ label: "Toeristenbelasting", amount: 1.45 }, { label: "Extra persoon", amount: 3.5 }],
    extrasNiet: [{ label: "Per persoon", amount: 1.45 }],
  },
  {
    naam: "deboerderij",
    url: "https://natuurcampingdeboerderij.nl/camping.html",
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:00",
    // € 18 is de tent voor 2 personen; de camper kost € 20
    prijs: 20,
    extrasNiet: [{ label: "Per persoon", amount: 18 }],
  },
  {
    naam: "wondert-bb",
    url: "https://www.waarhetwondert.nl/bedbreakfast/",
    // Vakantiehuisje en B&B, geen camperplaats
    vertrek: null,
    prijs: null,
  },
  {
    naam: "wondert-campers",
    url: "https://www.waarhetwondert.nl/campers/",
    vertrek: null,
    prijs: 25,
  },
  {
    naam: "sproakstee",
    url: "https://www.campingsproakstee.nl/tarieven/",
    vertrek: null,
    // € 20 is de trekkerstent, € 69 de pipowagen
    prijs: 22.5,
    extrasNiet: [{ label: "Per persoon", amount: 1.5 }],
  },
  {
    naam: "loenensebrug",
    url: "https://www.deloenensebrug.nl/tarieven",
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "14:00",
    prijs: 23,
    extrasWel: [{ label: "Extra persoon", amount: 5.5 }],
    extrasNiet: [{ label: "Per persoon", amount: 5.5 }],
  },
  {
    naam: "odahoeve",
    url: "https://www.odahoeve.nl/tarieven/",
    // "Vertrek na 12 uur (indien mogelijk) € 13": tot 12:00 is vertrekken gratis
    vertrek: "vast",
    tijd: "12:00",
    prijs: 22,
    extrasWel: [{ label: "Toeristenbelasting", amount: 1.3 }, { label: "Extra persoon", amount: 6 }],
  },
  {
    naam: "pekelder",
    url: "https://www.pekeldercampertuin.nl/huisregels/",
    // "voor de middag" is geen klokkijd: niets invullen
    vertrek: null,
  },
  {
    naam: "campsurf",
    url: "https://www.campensurfmarkermeer.nl/camperplaatsen",
    vertrek: "vast",
    tijd: "11:00",
    aankomst: "13:30",
    prijs: 20,
    extrasWel: [{ label: "Toeristenbelasting", amount: 1.25 }, { label: "Extra persoon", amount: 5 }],
  },
  {
    naam: "reterink",
    url: "https://hetreterink.nl/camping/",
    vertrek: "vast",
    tijd: "12:00",
    prijs: 29.5,
    extrasWel: [{ label: "Extra persoon", amount: 7.5 }],
  },
  {
    naam: "maastricht-marina",
    url: "https://www.maastrichtmarina.nl/",
    // 10:30 is voor de houseboats
    vertrek: "vast",
    tijd: "13:00",
    prijs: 30,
  },
  {
    naam: "vlisterhoeve",
    url: "https://www.vlisterhoeve.nl/de-camperplaats",
    vertrek: "vrij",
    prijs: null,
  },
  {
    naam: "urk",
    url: "https://www.camperpark-urk.nl/vragen",
    vertrek: "per24",
    prijs: null,
  },
  {
    naam: "zandman",
    url: "https://www.zandmanbeerze.nl/camping/camperplaats/",
    vertrek: "vrij",
    prijs: 22.5,
  },
  {
    naam: "maassluis",
    url: "https://www.ervaarmaassluis.nl/nl/locaties-overzicht/633115137/camperplaats",
    // Betalen van 12 uur tot 12 uur, hoogstens 2x24 uur: in elk geval geen "vrij"
    vertrekNiet: "vrij",
    prijs: 10.7,
    lengte: 8,
    nachten: 2,
  },
  {
    naam: "devleu",
    url: "https://devleu.nl/",
    vertrek: "vrij",
    prijs: 18,
    extrasWel: [{ label: "Extra persoon", amount: 5 }],
    extrasNiet: [{ label: "Per persoon", amount: 2.5 }],
  },
  {
    naam: "westerwijtwerd",
    url: "https://www.camperplaatswesterwijtwerd.nl/tarieven",
    vertrek: null,
    prijs: 19,
    extrasWel: [{ label: "Stroom", amount: 3 }, { label: "Extra persoon", amount: 3 }],
  },
  {
    naam: "remmelink",
    url: "https://www.boerencampingremmelink.nl/prijslijst/",
    vertrek: null,
    prijs: 21,
    extrasWel: [{ label: "Toeristenbelasting", amount: 1.75 }, { label: "Extra persoon", amount: 6 }],
  },
  {
    naam: "heiderust",
    url: "https://heiderust.nl/tarieven/",
    // De pagina is sinds de review veranderd: de zin met 12:00 staat er niet meer. Wat er nu staat is "vrij"
    vertrek: "vrij",
    prijs: null,
  },
];
