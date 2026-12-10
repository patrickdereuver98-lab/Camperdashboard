// Doorway-meting (backlog 44): de telling van landingspagina's volgt dezelfde regels als de sitemap.
import { test } from "node:test";
import assert from "node:assert/strict";
import { drempelEffect, dunste, landingRows } from "../src/lib/seo-doorway";
import { MIN_PLACES } from "../src/lib/seo-pages";
import type { PlaceSummary } from "../src/lib/types";

let n = 0;
function place(over: Partial<PlaceSummary>): PlaceSummary {
  n++;
  return { id: `id${n}`, slug: `plek-${n}`, name: `Plek ${n}`, lat: 52, lng: 5, town: "Ergens", province: "Utrecht", ratingCount: 0, completeness: 0.5, ...over } as PlaceSummary;
}

const stad = (town: string, count: number, over: Partial<PlaceSummary> = {}) => Array.from({ length: count }, () => place({ town, departure: "vrij", ...over }));

test("een plaats met MIN_PLACES plekken staat in de sitemap, een met één minder niet", () => {
  const rows = landingRows([...stad("Zeist", MIN_PLACES), ...stad("Odijk", MIN_PLACES - 1)]);
  assert.equal(rows.find((r) => r.path.endsWith("/zeist"))?.inSitemap, true);
  assert.equal(rows.find((r) => r.path.endsWith("/odijk"))?.inSitemap, false);
});

test("provinciepagina's staan altijd in de sitemap, ook zonder plekken", () => {
  const rows = landingRows([]);
  assert.equal(rows.filter((r) => r.kind === "provincie").length, 12);
  assert.ok(rows.filter((r) => r.kind === "provincie").every((r) => r.inSitemap && r.places === 0));
});

test("bekende vertrektijd en prijsbereik: onbekend blijft leeg, niets verzonnen", () => {
  const rows = landingRows([
    place({ town: "Zeist", departure: "vast", checkoutUntil: "11:00", priceEur: 10 }),
    place({ town: "Zeist", departure: "vrij", priceEur: 20 }),
    place({ town: "Zeist" }),
  ]);
  const r = rows.find((x) => x.path.endsWith("/zeist"))!;
  assert.equal(r.places, 3);
  assert.equal(r.knownDeparture, 2);
  assert.equal(r.priced, 2);
  assert.deepEqual([r.priceMin, r.priceMax], [10, 20]);
  const leeg = landingRows([...stad("Odijk", 3)]).find((x) => x.path.endsWith("/odijk"))!;
  assert.equal(leeg.priceMin, undefined);
  assert.equal(leeg.priceMax, undefined);
});

test("drempelEffect: een hogere drempel laat alleen de grotere pagina's over, provincies blijven", () => {
  const rows = landingRows([...stad("Zeist", 3), ...stad("Soest", 5)]);
  const [d3, d5] = drempelEffect(rows, [3, 5]);
  assert.equal(d3.perSoort.plaats, 2);
  assert.equal(d5.perSoort.plaats, 1);
  assert.equal(d5.perSoort.provincie, 12);
  assert.equal(d3.totaal, Object.values(d3.perSoort).reduce((a, b) => a + b, 0));
});

test("dunste: minste plekken eerst, geen provincies en geen pagina's buiten de sitemap", () => {
  const rows = landingRows([...stad("Zeist", 3), ...stad("Soest", 5), ...stad("Odijk", 2)]);
  const top = dunste(rows, 5);
  assert.ok(top.every((r) => r.kind !== "provincie" && r.inSitemap));
  assert.equal(top[0].path.endsWith("/zeist"), true);
});

test("drempelEffect telt dezelfde pagina's als de sitemap bij de huidige drempel", () => {
  const all = [...stad("Zeist", 3), ...stad("Soest", 4), ...stad("Odijk", 3, { departure: undefined }), ...stad("Bunnik", 3).map((p, i) => (i === 0 ? p : { ...p, departure: undefined }))];
  const rows = landingRows(all);
  const [nu] = drempelEffect(rows, [MIN_PLACES]);
  assert.equal(nu.perSoort.plaats, rows.filter((r) => r.kind === "plaats" && r.inSitemap).length);
  assert.equal(nu.perSoort.plaats, 2, "Odijk (geen vertrektijd) en Bunnik (één) vallen af");
});
