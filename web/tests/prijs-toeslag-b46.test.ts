// Backlog 46 (12 december 2026): nachtprijs gelijk aan een toeslag. Gouden gevallen met het totaal dat de site zelf
// noemt, in de vorm waarin ze nu in de database staan. Legt vast hoe `nightTotal` die vorm telt ("Per persoon" telt
// mee, "Extra persoon" niet); de live data zelf leest deze test niet. Verslag:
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

test("A-Hoeve: de site rekent '2 personen € 11,40 | € 2,60 | € 14,00' (met toeristenbelasting)", () => {
  // Het bedrag van € 1,75 in de eerste rij heeft geen naam en is geen toeslag geworden; € 15,75 staat in de notitie
  const t = nightTotal({
    priceEur: 11.4,
    priceExtras: [
      { label: "Toeristenbelasting", amount: 1.3, unit: PPPN },
      { label: "Kind", amount: 1.95 },
    ],
  });
  assert.equal(t.total, 14);
});

test("Tellershoeve: 'Toerplaats per nacht: 2 pers. incl. kampeermiddel, auto, electriciteit, toeristenbelasting € 30,50'", () => {
  const t = nightTotal({
    priceEur: 30.5,
    touristTaxIncluded: true,
    priceExtras: [
      { label: "Toeristenbelasting", amount: 2, unit: PPPN },
      { label: "Extra persoon", amount: 9, unit: PPPN },
      { label: "Douche", amount: 0.5 },
    ],
  });
  assert.equal(t.total, 30.5);
});

test("De Groene Donk: plaats en persoon kosten allebei € 9; 'Per persoon' telt mee, 'Extra persoon' niet", () => {
  const plek = (label: string) =>
    nightTotal({ priceEur: 9, priceExtras: [{ label, amount: 9 }, { label: "Toeristenbelasting", amount: 1.55, unit: PPPN }] });
  const nu = plek("Per persoon");
  assert.equal(nu.total, 30.1); // 9 + 2 × 9 + 2 × 1,55
  assert.equal(nu.assumed?.length, 1); // de site zegt "per persoon", niet "per nacht": aanname, en dat staat erbij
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
