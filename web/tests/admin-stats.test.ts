import { strict as assert } from "node:assert";
import { test } from "node:test";
import { DOORKLIKS_SINDS, GROEI_TEGELS, daySeries, groeiLeeg, groeiWaarde, groeiZin, shiftDay, vorigeGemeten, type Groei } from "../src/lib/admin-stats.ts";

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

// A7: Groei-zone. Echte vorm van admin_groei(7) op live (10 december 2026, droge proef)
const leeg = { bezoeken: 0, weergaven: 0, zoekopdrachten: 0, websites: 0, gebeld: 0, routes: 0 };
const groei = (o: Partial<Groei> = {}): Groei => ({
  generated_at: "2026-12-10T02:07:05Z",
  dagen: 7,
  grens: "2026-12-03T02:07:05Z",
  van: "2026-11-26T02:07:05Z",
  eerste_meting: "2026-10-12T05:39:39Z",
  nu: { ...leeg, bezoeken: 192, weergaven: 662 },
  vorige: { ...leeg, bezoeken: 51, weergaven: 261 },
  toestemming: { keuzes: 1, statistieken: 1 },
  ...o,
});

test("groeiZin: meer dan de vorige periode is goed, met verschil, procent en het oude getal", () => {
  assert.deepEqual(groeiZin(groei(), "bezoeken"), { tekst: "+141 (+276%) tegen de vorige 7 dagen (51)", toon: "goed" });
  assert.deepEqual(groeiZin(groei({ nu: { ...leeg, weergaven: 200 } }), "weergaven"), { tekst: "−61 (−23%) tegen de vorige 7 dagen (261)", toon: "slecht" });
  assert.deepEqual(groeiZin(groei({ nu: { ...leeg, bezoeken: 51 } }), "bezoeken"), { tekst: "Gelijk aan de vorige 7 dagen", toon: "gelijk" });
});

test("groeiZin: geen procent als de vorige periode 0 had (anders oneindig)", () => {
  assert.deepEqual(groeiZin(groei({ nu: { ...leeg, zoekopdrachten: 3 } }), "zoekopdrachten"), { tekst: "+3 tegen de vorige 7 dagen (0)", toon: "goed" });
  assert.equal(groeiZin(groei({ dagen: 1 }), "bezoeken").tekst, "+141 (+276%) tegen de vorige dag (51)");
  // 1 op 300 is minder dan een half procent: geen "(+0%)"
  assert.equal(groeiZin(groei({ nu: { ...leeg, weergaven: 301 }, vorige: { ...leeg, weergaven: 300 } }), "weergaven").tekst, "+1 tegen de vorige 7 dagen (300)");
});

test("groeiZin: geen vergelijking als de vorige periode niet helemaal gemeten is (nooit een verzonnen 0)", () => {
  // 30 dagen: de vorige periode begint 11 oktober, de eerste meting is van 12 oktober
  const g30 = groei({ dagen: 30, van: "2026-10-11T02:07:05Z", grens: "2026-11-10T02:07:05Z" });
  assert.deepEqual(groeiZin(g30, "bezoeken"), { tekst: "Geen vergelijking: gemeten sinds 12 oktober", toon: "geen" });
  // Doorkliks worden pas sinds R45 (7 november) geteld, ook als de rest al langer gemeten wordt
  assert.equal(groeiZin(g30, "doorkliks").tekst, "Geen vergelijking: gemeten sinds 7 november");
  assert.equal(groeiZin(groei({ eerste_meting: null }), "bezoeken").tekst, "Nog niets gemeten");
});

test("vorigeGemeten: doorkliks pas vanaf R45, de rest vanaf de oudste meting", () => {
  const voorR45 = groei({ van: "2026-11-01T00:00:00Z" });
  assert.equal(vorigeGemeten(voorR45, "bezoeken"), true);
  assert.equal(vorigeGemeten(voorR45, "doorkliks"), false);
  assert.equal(vorigeGemeten(groei({ van: DOORKLIKS_SINDS }), "doorkliks"), true);
  assert.equal(vorigeGemeten(groei({ eerste_meting: "2026-11-27T00:00:00Z" }), "weergaven"), false);
});

test("groeiWaarde: doorkliks zijn website plus telefoon, zoals admin_stats", () => {
  assert.equal(groeiWaarde({ ...leeg, websites: 4, gebeld: 2, routes: 9 }, "doorkliks"), 6);
  assert.equal(groeiWaarde({ ...leeg, routes: 9 }, "routes"), 9);
});

test("groeiLeeg alleen als beide periodes overal 0 zijn; elke tegel noemt zijn bron", () => {
  assert.equal(groeiLeeg(groei({ nu: leeg, vorige: leeg })), true);
  assert.equal(groeiLeeg(groei({ nu: leeg, vorige: { ...leeg, gebeld: 1 } })), false);
  assert.equal(groeiLeeg(groei()), false);
  for (const t of GROEI_TEGELS) assert.match(t.bron, /^events: /);
});
