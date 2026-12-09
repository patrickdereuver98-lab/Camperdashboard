// D.1: steekproef op juistheid van de vertrekregel. Trekking (veilige SQL), telling per laag en het Wilson-interval.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { tabel, telling, trekSql, wilson } from "../scripts/steekproef.mjs";

const r = (x: number) => Math.round(x * 1000) / 1000;

test("wilson: bekende waarden en randgevallen", () => {
  // 27 van 36: de eerste steekproef (review 16 november) gaf 75%, 59 tot 86%.
  const w = wilson(27, 36)!;
  assert.equal(r(w.p), 0.75);
  assert.equal(Math.round(w.laag * 100), 59);
  assert.equal(Math.round(w.hoog * 100), 86);
  const alles = wilson(10, 10)!;
  assert.equal(alles.hoog, 1);
  assert.ok(alles.laag > 0.69 && alles.laag < 0.73);
  assert.equal(wilson(0, 0), null);
  assert.equal(wilson(0, 5)!.laag, 0);
  assert.throws(() => wilson(6, 5), /Ongeldige telling/);
  assert.throws(() => wilson(1.5, 5), /Ongeldige telling/);
});

test("trekSql: zaad, laaggroottes en uitgesloten slugs worden gecontroleerd", () => {
  const sql = trekSql({ zaad: "steekproef-2026-12-08", vast: 20, vrij: 10, uitsluiten: ["a-b", "a-b", "c"] });
  assert.match(sql, /md5\(p\.id::text \|\| 'steekproef-2026-12-08'\)/);
  assert.match(sql, /slug not in \('a-b','c'\)/);
  assert.match(sql, /laag = 'vast' and rn <= 20/);
  assert.match(sql, /departure_check is distinct from 'afgewezen'/);
  assert.doesNotMatch(trekSql({ zaad: "x", vast: 1, vrij: 1 }), /not in/);
  assert.throws(() => trekSql({ zaad: "x'; drop table places; --", vast: 1, vrij: 1 }), /Ongeldig zaad/);
  assert.throws(() => trekSql({ zaad: "x", vast: 1, vrij: 1, uitsluiten: ["o'brien"] }), /Ongeldige slug/);
  assert.throws(() => trekSql({ zaad: "x", vast: -1, vrij: 1 }), /Ongeldige laaggrootte/);
});

test("telling: per laag, twijfel buiten de noemer, ontbrekende en onbekende plekken", () => {
  const steekproef = [
    { slug: "a", laag: "vast" },
    { slug: "b", laag: "vast" },
    { slug: "c", laag: "vast" },
    { slug: "d", laag: "vrij_per24" },
    { slug: "e", laag: "vrij_per24" },
  ];
  const res = telling(steekproef, [
    { slug: "a", vertrek: { oordeel: "juist" } },
    { slug: "b", vertrek: { oordeel: "fout" } },
    { slug: "c", vertrek: { oordeel: "twijfel" } },
    { slug: "d", vertrek: { oordeel: "juist" } },
  ]);
  const vast = res.lagen.find((l) => l.laag === "vast")!;
  assert.equal(vast.juist, 1);
  assert.equal(vast.fout, 1);
  assert.equal(vast.twijfel, 1);
  assert.equal(vast.juistheid!.p, 0.5);
  assert.equal(res.totaal.juist, 2);
  assert.equal(r(res.totaal.juistheid!.p), 0.667);
  assert.deepEqual(res.ontbreekt, ["e"]);
  assert.throws(() => telling(steekproef, [{ slug: "z", vertrek: { oordeel: "juist" } }]), /onbekende plek/);
  // Rondes optellen mag, maar dezelfde plek in twee trekkingen zou dubbel tellen.
  assert.throws(() => telling([...steekproef, { slug: "a", laag: "vast" }], []), /dubbel in de steekproef/);
  assert.throws(() => telling(steekproef, [{ slug: "a", vertrek: { oordeel: "misschien" } }]), /Onbekend oordeel/);
  assert.throws(
    () => telling(steekproef, [{ slug: "a", vertrek: { oordeel: "juist" } }, { slug: "a", vertrek: { oordeel: "fout" } }]),
    /Dubbele uitkomst/,
  );
  const md = tabel(res);
  assert.match(md, /\| vast \| 1 \| 1 \| 1 \| 0 \| 0 \| 50% \|/);
  assert.match(md, /\| \*\*Totaal\*\* \| 2 \| 1 \|/);
});

test("tabel: laag zonder juist of fout toont n.v.t.", () => {
  const res = telling([{ slug: "a", laag: "vast" }], [{ slug: "a", vertrek: { oordeel: "site_zegt_niets" } }]);
  assert.match(tabel(res), /n\.v\.t\. \| n\.v\.t\./);
});
