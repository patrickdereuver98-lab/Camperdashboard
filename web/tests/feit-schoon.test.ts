import { test } from "node:test";
import assert from "node:assert/strict";
import { schoneMail, schoneWebsite, schoonFeit, schoonNummer } from "../src/lib/feit-schoon.ts";

const url = "https://zoek.officielebekendmakingen.nl/gmb-2025-1.html";

test("contact: gidsen en het gemeentenummer vallen af", () => {
  assert.equal(schoneWebsite("camperbasecamp.nl"), "https://camperbasecamp.nl/");
  assert.equal(schoneWebsite("https://www.campercontact.com/nl/md/1"), null);
  assert.equal(schoneWebsite("https://www.facebook.com/plek"), null);
  assert.equal(schoonNummer("+31 6 12245163"), "+31 6 12245163");
  assert.equal(schoonNummer("14 0412"), null);
  assert.equal(schoonNummer("0412"), null);
  assert.equal(schoneMail(" Info@Plek.NL "), "info@plek.nl");
  assert.equal(schoneMail("geen mail"), null);
});

test("feit: het getal moet in het citaat staan", () => {
  assert.deepEqual(schoonFeit({ field: "capacity", value: 18, quote: "het realiseren van 18 camperplaatsen", url }), { field: "capacity", value: 18 });
  assert.equal(schoonFeit({ field: "capacity", value: 20, quote: "het realiseren van 18 camperplaatsen", url }), null);
  assert.deepEqual(schoonFeit({ field: "max_stay_nights", value: 3, quote: "maximaal 3 nachten achter elkaar", url }), { field: "max_stay_nights", value: 3 });
  assert.deepEqual(schoonFeit({ field: "price_eur", value: "12,50", quote: "Tarief per nacht € 12,50 inclusief toeristenbelasting", url }), { field: "price_eur", value: 12.5 });
  assert.equal(schoonFeit({ field: "price_eur", value: 15, quote: "Tarief per nacht € 12,50 inclusief toeristenbelasting", url }), null);
  assert.deepEqual(schoonFeit({ field: "price_eur", value: 0, quote: "Overnachten is hier gratis voor campers", url }), { field: "price_eur", value: 0 });
  assert.deepEqual(schoonFeit({ field: "checkout_until", value: "11.00", quote: "Vertrek vóór 11.00 uur graag", url }), { field: "checkout_until", value: "11:00" });
});

test("feit: formaat, kort citaat en bron", () => {
  assert.equal(schoonFeit({ field: "power", value: "ja", quote: "Stroom aanwezig op alle plekken", url }), null);
  assert.deepEqual(schoonFeit({ field: "power", value: true, quote: "Stroom aanwezig op alle plekken", url }), { field: "power", value: true });
  assert.equal(schoonFeit({ field: "power", value: true, quote: "stroom", url }), null);
  assert.equal(schoonFeit({ field: "power", value: true, quote: "Stroom aanwezig op alle plekken", url: "http://x.nl" }), null);
  assert.equal(schoonFeit({ field: "departure", value: "11:00", quote: "Vertrek vóór 11.00 uur graag", url }), null);
  assert.deepEqual(schoonFeit({ field: "season", value: "1 april – 31 oktober", quote: "Geopend van 1 april tot 31 oktober", url }), { field: "season", value: "1 april – 31 oktober" });
  assert.equal(schoonFeit({ field: "onzin", value: 1, quote: "een lange zin met inhoud", url }), null);
});

test("feit: getallen voluit, uren als nachten en korte gidsregels als voorstel", () => {
  const u = "https://www.campercontact.com/nl/md/1";
  assert.deepEqual(schoonFeit({ field: "capacity", value: 2, quote: "wijst twee parkeervakken aan voor campers", url }), { field: "capacity", value: 2 });
  assert.deepEqual(schoonFeit({ field: "max_stay_nights", value: 3, quote: "Maximale verblijfsduur: 72 uur", url }), { field: "max_stay_nights", value: 3 });
  assert.equal(schoonFeit({ field: "capacity", value: 2, quote: "plaats voor 12 campers hier", url }), null);
  assert.equal(schoonFeit({ field: "dogs", value: true, quote: "Dogs allowed", url: u }), null);
  assert.deepEqual(schoonFeit({ field: "dogs", value: true, quote: "Dogs allowed", url: u }, { kort: true }), { field: "dogs", value: true });
  assert.deepEqual(schoonFeit({ field: "price_eur", value: 19.5, quote: "EUR 19.5", url: u }, { kort: true }), { field: "price_eur", value: 19.5 });
});
