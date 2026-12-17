import { strict as assert } from "node:assert";
import { test } from "node:test";
import { distanceKm } from "../src/lib/geo.ts";
import { NEARBY_RINGS, nearest, nearestIds, ringFilter, ringRadiusKm, type Located } from "../src/lib/nearby-rings.ts";

/** Vast pseudo-willekeurig, zodat een fout altijd terugkomt */
function rng(seed: number) {
  // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** PostgREST-filter uit ringFilter toepassen zoals de database dat doet */
function applyFilter(rows: Located[], filter: string): Located[] {
  const conds = filter.split("&").map((c) => {
    const m = /^(lat|lng)=(gte|lte)\.(-?\d+\.\d+)$/.exec(c);
    assert.ok(m, c);
    return { col: m[1] as "lat" | "lng", op: m[2], v: Number(m[3]) };
  });
  return rows.filter((r) => conds.every(({ col, op, v }) => (op === "gte" ? r[col] >= v : r[col] <= v)));
}

function dataset(n: number, seed = 7): Located[] {
  const r = rng(seed);
  // Nederland, met een dichte kern en een lege rand: zowel het kleine als het grote vak komt aan bod
  return Array.from({ length: n }, (_, i) => {
    const dense = r() < 0.6;
    return {
      id: `p${i}`,
      lat: dense ? 52 + r() * 0.4 : 50.8 + r() * 2.6,
      lng: dense ? 4.6 + r() * 0.6 : 3.4 + r() * 3.6,
    };
  });
}

test("ringFilter geeft hetzelfde vakfilter als de oude query", () => {
  assert.equal(
    ringFilter({ lat: 52.1, lng: 5.2 }, { dLat: 0.5, dLng: 0.8 }),
    "lat=gte.51.600&lat=lte.52.600&lng=gte.4.400&lng=lte.6.000",
  );
});

test("ringRadiusKm: geen plek buiten het vak ligt dichterbij dan de grens", () => {
  const r = rng(3);
  for (const ring of NEARBY_RINGS) {
    for (let i = 0; i < 200; i++) {
      const c = { lat: 50.7 + r() * 3, lng: 3.3 + r() * 4 };
      const bound = ringRadiusKm(c, ring);
      let outside = 0;
      for (let j = 0; j < 400; j++) {
        const p = { id: String(j), lat: c.lat + (r() - 0.5) * 4 * ring.dLat, lng: c.lng + (r() - 0.5) * 4 * ring.dLng };
        if (applyFilter([p], ringFilter(c, ring)).length) continue;
        outside++;
        assert.ok(distanceKm(c, p) >= bound, `${JSON.stringify(c)} ${JSON.stringify(p)} ${bound}`);
      }
      assert.ok(outside > 100, "genoeg plekken buiten het vak getoetst");
    }
  }
});

test("nearestIds geeft precies de dichtstbijzijnde plekken binnen het grote vak, zoals vroeger", async () => {
  const rows = dataset(1500);
  const big = NEARBY_RINGS[NEARBY_RINGS.length - 1];
  let smallOnly = 0;
  for (const c of rows.slice(0, 300)) {
    const calls: string[] = [];
    const got = await nearestIds(c, 6, async (f) => (calls.push(f), applyFilter(rows, f)));
    const want = nearest(c, applyFilter(rows, ringFilter(c, big)), 6).map((x) => x.row.id);
    assert.deepEqual(got.map((x) => x.id), want);
    assert.ok(!got.some((x) => x.id === c.id), "de plek zelf staat er niet tussen");
    if (calls.length === 1) smallOnly++;
  }
  // In de dichte kern volstaat het kleine vak meestal; het grote vak blijft nodig aan de rand
  assert.ok(smallOnly > 100 && smallOnly < 300, `kleine vak volstond ${smallOnly} keer`);
});

test("nearestIds valt terug op het grote vak bij te weinig plekken dichtbij", async () => {
  const c = { id: "c", lat: 52, lng: 5 };
  const rows: Located[] = [c, { id: "a", lat: 52.01, lng: 5 }, { id: "b", lat: 52.3, lng: 5.5 }, { id: "ver", lat: 53, lng: 5 }];
  const calls: string[] = [];
  const got = await nearestIds(c, 6, async (f) => (calls.push(f), applyFilter(rows, f)));
  assert.equal(calls.length, 2);
  assert.deepEqual(got.map((x) => x.id), ["a", "b"]);
});

test("nearestIds stopt na het kleine vak als dat bewijsbaar genoeg is", async () => {
  const c = { id: "c", lat: 52, lng: 5 };
  const rows: Located[] = [c, ...Array.from({ length: 8 }, (_, i) => ({ id: `n${i}`, lat: 52 + (i + 1) * 0.005, lng: 5 }))];
  const calls: string[] = [];
  const got = await nearestIds(c, 6, async (f) => (calls.push(f), applyFilter(rows, f)));
  assert.equal(calls.length, 1);
  assert.deepEqual(got.map((x) => x.id), ["n0", "n1", "n2", "n3", "n4", "n5"]);
});
