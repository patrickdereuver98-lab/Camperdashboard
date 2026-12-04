import { test } from "node:test";
import assert from "node:assert/strict";
import { adressenUitTitel, pdokPast, punt, soortBekendmaking } from "../src/lib/bekendmaking-adres.ts";

test("soort: besluit, aanvraag of negatief", () => {
  assert.equal(soortBekendmaking("Omgevingsvergunning regulier Verleend: realiseren van 18 camperplaatsen, Noordervaart 188, 1841 JD Stompetoren"), "besluit");
  assert.equal(soortBekendmaking("Toestemming voor het inrichten van 6 camperplaatsen aan Oudestraat 1 te Bakel"), "besluit");
  assert.equal(soortBekendmaking("Kennisgeving besluit op aanvraag omgevingsvergunning voor het aanleggen van camperplaatsen - Lindsterlaan 43 in Marum"), "besluit");
  assert.equal(soortBekendmaking("Aanvraag vergunning voor het realiseren van een camperplaats aan Lange Maat 6 te Groenlo"), "aanvraag");
  assert.equal(soortBekendmaking("Ontwerpbesluit voor het realiseren van een theetuin, camperplaatsen en een bijgebouw aan Rolafweg Zuid 2 te Lopik"), "aanvraag");
  assert.equal(soortBekendmaking("Verlenging beslistermijn Oude Kerkpad 9B in Ter Aar - het realiseren van camperplaatsen"), "aanvraag");
  assert.equal(soortBekendmaking("Verkeersbesluit opheffen camperplaatsen Prins Willem Alexanderlaan"), "negatief");
  assert.equal(soortBekendmaking("Intrekken ingediende aanvraag omgevingsvergunning, het aanleggen van een camperplaats, Sint Philipsland"), "negatief");
});

test("adres uit de titel", () => {
  assert.deepEqual(adressenUitTitel("Toestemming voor het inrichten van 6 camperplaatsen aan Oudestraat 1 te Bakel"), [
    { straat: "Oudestraat", nummer: 1, toevoeging: null, postcode: null },
  ]);
  const st = adressenUitTitel("Verleend: realiseren van 18 camperplaatsen en een schuur , Noordervaart 188, 1841 JD Stompetoren");
  assert.deepEqual(st[0], { straat: "Noordervaart", nummer: 188, toevoeging: null, postcode: "1841JD" });
  assert.deepEqual(adressenUitTitel("Verleende omgevingsvergunning voor het realiseren van camperplaatsen aan Steenlaan 3A, 8751 TB Zurich")[0],
    { straat: "Steenlaan", nummer: 3, toevoeging: "A", postcode: "8751TB" });
  assert.equal(adressenUitTitel("het realiseren van 50 camperplaatsen en een sanitair gebouw, de Wetering 2, 7943 KV Meppel")[0].straat, "Wetering");
  assert.equal(adressenUitTitel("omgevingsvergunning verleend voor het exploiteren van een camperplaats met maximaal 15 campers 't Muurke 5, 5446XH Wanroij")[0].straat, "'t Muurke");
  assert.equal(adressenUitTitel("Rolafweg Zuid 2, 3411 ND Lopik")[0].straat, "Rolafweg Zuid");
  // Aantallen, jaartallen en zaaknummers zijn geen adres
  assert.deepEqual(adressenUitTitel("Aanwijzing vijf camperplaatsen op golfterrein IJsselweide (APV Gouda 2009)"), []);
  assert.deepEqual(adressenUitTitel("het realiseren van maximaal 13 camperplaatsen"), []);
});

test("PDOK-adres moet bij de titel passen", () => {
  const titel = "Verleend: 18 camperplaatsen, Noordervaart 188, 1841 JD Stompetoren";
  const a = adressenUitTitel(titel)[0];
  const d = { straatnaam: "Noordervaart", huisnummer: 188, postcode: "1841JD", woonplaatsnaam: "Stompetoren", gemeentenaam: "Alkmaar", centroide_ll: "POINT(4.789 52.617)" };
  assert.ok(pdokPast(titel, a, d));
  assert.ok(!pdokPast(titel, a, { ...d, huisnummer: 186 }));
  assert.ok(!pdokPast(titel, a, { ...d, postcode: "1841JE" }));
  assert.ok(!pdokPast(titel, a, { ...d, straatnaam: "Noorderweg" }));
  assert.ok(pdokPast("aan de Wetering 2, 7943 KV Meppel", adressenUitTitel("aan de Wetering 2, 7943 KV Meppel")[0],
    { ...d, straatnaam: "De Wetering", huisnummer: 2, postcode: "7943KV" }));
});

test("punt binnen Nederland", () => {
  assert.deepEqual(punt("POINT(4.7890088 52.6174777)"), { lat: 52.6174777, lng: 4.7890088 });
  assert.equal(punt("POINT(10 52)"), null);
  assert.equal(punt("onzin"), null);
});
