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

test("ronde 4 (11 december): bestanden passen bij elkaar, oordelen met bron, telling zoals in het verslag", async () => {
  const { readFileSync } = await import("node:fs");
  const lees = (f: string) => JSON.parse(readFileSync(new URL(`../../docs/data/steekproef-2026-12-11/${f}`, import.meta.url), "utf8"));
  const trekking: { slug: string; laag: string }[] = lees("steekproef.json");
  const uitkomst: { slug: string; vertrek: { oordeel: string; citaat: string | null; url: string | null } }[] = lees("uitkomst.json");
  assert.equal(trekking.length, 30);
  const res = telling(trekking, uitkomst);
  assert.deepEqual(res.ontbreekt, []);
  // Een oordeel juist of fout staat altijd op een letterlijke zin met de pagina erbij.
  for (const u of uitkomst) {
    if (u.vertrek.oordeel === "juist" || u.vertrek.oordeel === "fout") {
      assert.ok(u.vertrek.citaat && /^https?:\/\//.test(u.vertrek.url ?? ""), `bron ontbreekt bij ${u.slug}`);
    }
  }
  // Geen e-mailadres of telefoonnummer in de vastgelegde citaten en bronzinnen.
  const contact = /[\w.+-]+@[\w-]+\.\w+|\b0\d{1,3}[- ]?\d{6,8}\b/;
  assert.doesNotMatch(JSON.stringify(uitkomst), contact);
  assert.doesNotMatch(JSON.stringify(trekking), contact);
  const vast = res.lagen.find((l) => l.laag === "vast")!;
  assert.deepEqual([vast.juist, vast.fout, vast.twijfel, vast.niet_leesbaar], [16, 1, 2, 1]);
  const vrij = res.lagen.find((l) => l.laag === "vrij_per24")!;
  assert.deepEqual([vrij.juist, vrij.fout, vrij.niet_leesbaar], [8, 1, 1]);
});

test("ronde 5 (12 december): bestanden passen bij elkaar, oordelen met bron, telling zoals in het verslag", async () => {
  const { readFileSync } = await import("node:fs");
  const lees = (d: string, f: string) => JSON.parse(readFileSync(new URL(`../../docs/data/${d}/${f}`, import.meta.url), "utf8"));
  const trekking: { slug: string; laag: string }[] = lees("steekproef-2026-12-12", "steekproef.json");
  const uitkomst: { slug: string; vertrek: { oordeel: string; citaat: string | null; url: string | null } }[] = lees(
    "steekproef-2026-12-12",
    "uitkomst.json",
  );
  // 26 vast en 4 zonder vertrektijd: meer plekken op Zonder vertrektijd waren er na vier rondes niet over.
  assert.equal(trekking.length, 30);
  assert.equal(trekking.filter((p) => p.laag === "vrij_per24").length, 4);
  const res = telling(trekking, uitkomst);
  assert.deepEqual(res.ontbreekt, []);
  for (const u of uitkomst) {
    if (u.vertrek.oordeel === "juist" || u.vertrek.oordeel === "fout") {
      assert.ok(u.vertrek.citaat && /^https?:\/\//.test(u.vertrek.url ?? ""), `bron ontbreekt bij ${u.slug}`);
    }
  }
  const contact = /[\w.+-]+@[\w-]+\.\w+|\b0\d{1,3}[- ]?\d{6,8}\b/;
  assert.doesNotMatch(JSON.stringify(uitkomst), contact);
  assert.doesNotMatch(JSON.stringify(trekking), contact);
  const vast = res.lagen.find((l) => l.laag === "vast")!;
  assert.deepEqual([vast.juist, vast.fout, vast.twijfel, vast.niet_leesbaar], [22, 0, 3, 1]);
  const vrij = res.lagen.find((l) => l.laag === "vrij_per24")!;
  assert.deepEqual([vrij.juist, vrij.fout], [4, 0]);
  // Geen plek uit een eerdere ronde opnieuw getrokken (telling gooit bij een dubbele slug), en de vier rondes samen
  // zoals in het verslag (de ondergrens van 89% is het getal dat LANCERING D.1 noemt).
  const rondes = ["steekproef-2026-12-08", "steekproef-2026-12-09", "steekproef-2026-12-11", "steekproef-2026-12-12"];
  const alle = telling(
    rondes.flatMap((d) => lees(d, "steekproef.json")),
    rondes.flatMap((d) => lees(d, "uitkomst.json")),
  );
  const samen = alle.lagen.find((l) => l.laag === "vast")!;
  assert.deepEqual([samen.juist, samen.fout], [72, 3]);
  assert.equal(Math.round(samen.juistheid!.laag * 100), 89);
});

test("ronde 6 (12 december, alleen vast): bestanden passen bij elkaar, geen herhaling, vijf rondes samen boven 90%", async () => {
  const { readFileSync } = await import("node:fs");
  const lees = (d: string, f: string) => JSON.parse(readFileSync(new URL(`../../docs/data/${d}/${f}`, import.meta.url), "utf8"));
  const trekking: { slug: string; laag: string }[] = lees("steekproef-2026-12-12-ronde6", "steekproef.json");
  const uitkomst: {
    slug: string;
    vertrek: { oordeel: string; citaat: string | null; url: string | null };
    aankomst: { oordeel: string };
  }[] = lees("steekproef-2026-12-12-ronde6", "uitkomst.json");
  assert.equal(trekking.length, 30);
  assert.ok(trekking.every((p) => p.laag === "vast"));
  const res = telling(trekking, uitkomst);
  assert.deepEqual(res.ontbreekt, []);
  for (const u of uitkomst) {
    if (u.vertrek.oordeel !== "niet_leesbaar") {
      assert.ok(u.vertrek.citaat && /^https?:\/\//.test(u.vertrek.url ?? ""), `bron ontbreekt bij ${u.slug}`);
    }
  }
  const contact = /[\w.+-]+@[\w-]+\.\w+|\b0\d{1,3}[- ]?\d{6,8}\b/;
  assert.doesNotMatch(JSON.stringify(uitkomst), contact);
  assert.doesNotMatch(JSON.stringify(trekking), contact);
  const vast = res.lagen.find((l) => l.laag === "vast")!;
  assert.deepEqual([vast.juist, vast.fout, vast.twijfel, vast.niet_leesbaar], [27, 0, 2, 1]);
  // Aankomst (bijvangst): één fout en drie ontbrekende, live rechtgezet (correcties-steekproef6.sql).
  const aankomst = (o: string) => uitkomst.filter((u) => u.aankomst.oordeel === o).length;
  assert.deepEqual([aankomst("fout"), aankomst("ontbreekt_bij_ons")], [1, 3]);
  // Rondes 2 tot en met 6: geen plek dubbel (telling gooit dan), en de ondergrens van vast komt boven 90%.
  const rondes = [
    "steekproef-2026-12-08",
    "steekproef-2026-12-09",
    "steekproef-2026-12-11",
    "steekproef-2026-12-12",
    "steekproef-2026-12-12-ronde6",
  ];
  const alle = telling(
    rondes.flatMap((d) => lees(d, "steekproef.json")),
    rondes.flatMap((d) => lees(d, "uitkomst.json")),
  );
  const samen = alle.lagen.find((l) => l.laag === "vast")!;
  assert.deepEqual([samen.juist, samen.fout, samen.twijfel], [99, 3, 8]);
  assert.equal(Math.round(samen.juistheid!.p * 100), 97);
  assert.equal(Math.round(samen.juistheid!.laag * 100), 92);
  // Ook de eerste steekproef (16 november) is uitgesloten: geen slug daarvan in ronde 6.
  const eerste = ["steekproef-vast.json", "steekproef-vrij.json", "steekproef-leeg.json"].flatMap((f) =>
    lees("review-2026-11-16", f).map((p: { slug: string }) => p.slug),
  );
  assert.ok(trekking.every((p) => !eerste.includes(p.slug)));
});
