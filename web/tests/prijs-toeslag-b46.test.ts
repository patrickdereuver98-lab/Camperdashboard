// Backlog 46 (12 december 2026): nachtprijs gelijk aan een toeslag. Gouden gevallen met het totaal dat de site zelf
// noemt, zodat een volgende wijziging aan `nightTotal` of aan de data dezelfde fout niet terugbrengt. Verslag:
// docs/data/prijs-gelijk-aan-toeslag-2026-12-12.md.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { nightTotal } from "../src/lib/trip-extras.ts";

const PPPN = "per persoon per nacht";

test("de prijs voor 2 personen ook als 'Per persoon' telt het totaal dubbel (de fout van vóór 12 december)", () => {
  // Camping De Boskamp vóór de correctie: "2 personen: € 24,00 per nacht", en de lezer zette er "Per persoon 24" bij
  const voor = nightTotal({ priceEur: 24, touristTaxIncluded: true, priceExtras: [{ label: "Per persoon", amount: 24, unit: "per nacht" }] });
  assert.equal(voor.total, 72);
  const na = nightTotal({ priceEur: 26, touristTaxIncluded: true, priceExtras: [{ label: "Extra persoon", amount: 6, unit: PPPN }] });
  assert.equal(na.total, 26);
});

test("A-Hoeve: de site rekent € 11,40 + € 2,60 toeristenbelasting + € 1,75 = € 15,75", () => {
  const t = nightTotal({
    priceEur: 11.4,
    priceExtras: [
      { label: "Toeristenbelasting", amount: 1.3, unit: PPPN },
      { label: "Stroom", amount: 1.75, unit: "per nacht" },
      { label: "Kind", amount: 1.95 },
    ],
  });
  assert.equal(t.total, 15.75);
});

test("Tellershoeve: 'Toerplaats per nacht: 2 pers. incl. kampeermiddel, auto, electriciteit, toeristenbelasting € 30,50'", () => {
  const t = nightTotal({
    priceEur: 30.5,
    touristTaxIncluded: true,
    priceExtras: [
      { label: "Toeristenbelasting", amount: 2, unit: PPPN },
      { label: "Extra persoon", amount: 9, unit: PPPN },
      { label: "Douche", amount: 0.5, unit: "per keer" },
    ],
  });
  assert.equal(t.total, 30.5);
});

test("De Groene Donk: plaats en persoon kosten allebei € 9; 'Per persoon' telt mee, 'Extra persoon' niet", () => {
  const plek = (label: string) =>
    nightTotal({ priceEur: 9, priceExtras: [{ label, amount: 9, unit: PPPN }, { label: "Toeristenbelasting", amount: 1.55, unit: PPPN }] });
  assert.equal(plek("Per persoon").total, 30.1); // 9 + 2 × 9 + 2 × 1,55
  assert.equal(plek("Extra persoon").total, 12.1); // het oude etiket: de personen vielen weg
});

test("Klein Haneveld: € 19 voor 2 personen plus € 1,50 toeristenbelasting p.p.p.n. = € 22 (de site: '€ 21 voor SVR-donateurs, € 1 extra voor niet-donateurs')", () => {
  const t = nightTotal({
    priceEur: 19,
    touristTaxIncluded: false,
    priceExtras: [
      { label: "Toeristenbelasting", amount: 1.5, unit: PPPN },
      { label: "Extra persoon", amount: 5, unit: PPPN },
      { label: "Bezoek", amount: 6.25, unit: PPPN },
      { label: "Kind", amount: 3.5, unit: PPPN },
    ],
  });
  assert.equal(t.total, 22);
});
