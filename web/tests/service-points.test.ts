import { strict as assert } from "node:assert";
import { test } from "node:test";
import { cleanServicePoints, serviceFee, serviceGeoJSON, serviceHours, serviceLabel } from "../src/lib/service-points.ts";

test("loospunten en waterpunten: ongeldige rijen en punten buiten Nederland vallen weg", () => {
  const rows = [
    { id: 1, type: "dump", water: true, fee: false, name: " Camperstop ", opening_hours: "24/7", lat: 52.1, lng: 5.1 },
    { id: 2, type: "water", water: true, fee: null, name: "", opening_hours: null, lat: 51.5, lng: 4.2 },
    { id: 3, type: "toilet", lat: 52, lng: 5 },
    { id: 4, type: "dump", lat: 48.8, lng: 2.3 },
    { type: "dump", lat: 52, lng: 5 },
    "rommel",
  ];
  const pts = cleanServicePoints(rows);
  assert.deepEqual(pts.map((p) => p.id), [1, 2]);
  assert.equal(pts[0].name, "Camperstop");
  assert.equal(pts[1].name, null);
  assert.deepEqual(cleanServicePoints(null), []);
});

test("teksten: soort, kosten en openingstijden alleen als ze bekend zijn", () => {
  assert.equal(serviceLabel({ type: "dump", water: true }), "Loospunt met water");
  assert.equal(serviceLabel({ type: "dump", water: null }), "Loospunt");
  assert.equal(serviceLabel({ type: "water", water: true }), "Waterpunt");
  assert.equal(serviceFee({ fee: true }), "Betaald");
  assert.equal(serviceFee({ fee: false }), "Gratis");
  assert.equal(serviceFee({ fee: null }), null);
  assert.equal(serviceHours({ openingHours: "24/7" }), "Altijd open");
  assert.equal(serviceHours({ openingHours: "Mo-Fr 08:00-17:00" }), null);
  assert.deepEqual(serviceGeoJSON([{ id: 7, type: "water", water: true, fee: null, name: null, openingHours: null, lat: 52, lng: 5 }]).features[0].geometry.coordinates, [5, 52]);
});
