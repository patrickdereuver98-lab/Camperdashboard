import { strict as assert } from "node:assert";
import { test } from "node:test";
import { daySeries, shiftDay } from "../src/lib/admin-stats.ts";

test("shiftDay rekent over maand- en jaargrenzen en zomertijd heen", () => {
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDay("2026-10-25", 1), "2026-10-26");
});

test("daySeries geeft precies zoveel dagen als gevraagd, ontbrekende dagen als 0", () => {
  const s = daySeries([{ day: "2026-12-07T00:00:00+00:00", page_views: 5, sessions: 2 }], 3, "2026-12-07");
  assert.deepEqual(s, [
    { day: "2026-12-05", views: 0, sessions: 0 },
    { day: "2026-12-06", views: 0, sessions: 0 },
    { day: "2026-12-07", views: 5, sessions: 2 },
  ]);
});

test("daySeries eindigt vandaag als er vandaag nog geen bezoek is, en negeert niets stilzwijgend", () => {
  const s = daySeries([{ day: "2026-12-06", page_views: 4, sessions: 1 }], 2, "2026-12-08");
  assert.deepEqual(s.map((d) => d.day), ["2026-12-07", "2026-12-08"]);
  assert.equal(s.reduce((n, d) => n + d.views, 0), 0);
});

test("daySeries zonder rijen of met 0 dagen blijft leeg of nul, nooit NaN", () => {
  assert.equal(daySeries([], 0, "2026-12-08").length, 0);
  assert.deepEqual(daySeries([], 1, "2026-12-08"), [{ day: "2026-12-08", views: 0, sessions: 0 }]);
});
