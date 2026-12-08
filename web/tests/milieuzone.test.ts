import { strict as assert } from "node:assert";
import { test } from "node:test";
import { distanceToEdgeM, inPolygons, milieuzoneFor, type Zone } from "../src/lib/milieuzone.ts";

// Vierkant van ±1,1 km rond (52.0, 5.0) met een gat in het midden
const square = (d: number): [number, number][] => [
  [5 - d, 52 - d],
  [5 + d, 52 - d],
  [5 + d, 52 + d],
  [5 - d, 52 + d],
  [5 - d, 52 - d],
];
const zone: Zone = {
  id: "z1",
  name: "milieuzone Proefstad",
  city: "Proefstad",
  validFrom: "2020-01-01T00:00:00Z",
  validTo: "2030-01-01T00:00:00Z",
  info: null,
  polygons: [[square(0.01), square(0.001)]],
};
const now = new Date("2026-12-03T12:00:00Z");

test("in het vlak, niet in het gat", () => {
  assert.equal(inPolygons(52.005, 5.005, zone.polygons), true);
  assert.equal(inPolygons(52.0, 5.0, zone.polygons), false, "in het gat");
  assert.equal(inPolygons(52.02, 5.0, zone.polygons), false);
});

test("milieuzone: in, vlak bij de grens (250 m), of niets", () => {
  assert.deepEqual(milieuzoneFor(52.005, 5.005, now, [zone])?.where, "in");
  // 0,0011 graad boven de rand is ±120 m
  assert.deepEqual(milieuzoneFor(52.0111, 5.0, now, [zone])?.where, "bij");
  assert.equal(milieuzoneFor(52.02, 5.0, now, [zone]), null);
  assert.equal(milieuzoneFor(undefined, 5.0, now, [zone]), null);
  assert.ok(Math.abs(distanceToEdgeM(52.0111, 5.0, zone.polygons) - 123) < 5);
});

test("milieuzone: alleen als de zone op die dag geldt", () => {
  assert.equal(milieuzoneFor(52.005, 5.005, new Date("2019-06-01"), [zone]), null);
  assert.equal(milieuzoneFor(52.005, 5.005, new Date("2030-01-01T00:00:00Z"), [zone]), null);
});

test("de echte zones: Camping Zeeburg ligt in de milieuzone van Amsterdam, Zandvoort niet", () => {
  // Coördinaten uit public.places (3 december 2026); Zandvoort ligt ver buiten elke zone
  assert.equal(milieuzoneFor(52.3644841, 4.9618455, now)?.zone.city, "Amsterdam");
  assert.equal(milieuzoneFor(52.3907843, 4.9300546, now)?.zone.city, "Amsterdam", "Camping Vliegenbos");
  assert.equal(milieuzoneFor(52.3713, 4.5331, now), null);
});
