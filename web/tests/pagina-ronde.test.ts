// Backlog 34a (pagina-ronde 10 december 2026): aantallen overal met een punt per duizendtal, en de stijlcontrole van
// scripts/pagina-ronde.mjs vindt gedachtestreepjes, middenpunten, pijltjes, "..." en uitroeptekens in zichtbare tekst.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { aantal, pluralize } from "../src/lib/format";
import { jsonPad, samenvatting, stijlFouten } from "../scripts/pagina-ronde.mjs";

test("aantal: een punt per duizendtal, zoals de kop van zoeken", () => {
  assert.equal(aantal(7), "7");
  assert.equal(aantal(2186), "2.186");
  assert.equal(aantal(12500), "12.500");
  assert.equal(pluralize(2186, "plek", "plekken"), "2.186 plekken");
});

test("stijlFouten: vindt de tekens die de huisstijl niet wil", () => {
  assert.deepEqual(stijlFouten("Geen vaste vertrektijd\n€ 18 per nacht"), []);
  assert.deepEqual(
    stijlFouten("Rustig — eerlijk\nA · B\nBekijk →\nLaden...\nWelkom!").map((f) => f.naam),
    ["gedachtestreepje", "middenpunt", "pijltje", "drie punten", "uitroepteken"],
  );
  // Een bereik zonder spaties ("april–oktober") telt niet als gedachtestreepje
  assert.deepEqual(stijlFouten("april–oktober"), []);
});

test("Mijn reis kapt de naam van een stop niet af (stijlgids 11a)", () => {
  const src = readFileSync(new URL("../src/app/(site)/mijn-reis/stop-list.tsx", import.meta.url), "utf8");
  const naam = src.split("\n").filter((r) => r.includes("{s.place.name}") || r.includes("href={`/plek/${s.slug}`}"));
  assert.ok(naam.length >= 2);
  for (const r of naam) assert.doesNotMatch(r, /\btruncate\b/);
});

test("jsonPad: de ruwe cijfers gaan buiten git, nooit in de uitmap (taak T1, 11 december)", () => {
  assert.equal(jsonPad("../docs/review/34b", false, undefined, "/tmp"), "/tmp/pagina-ronde/34b/ronde.json");
  assert.equal(jsonPad("../docs/review/34b", true, undefined, "/tmp"), "/tmp/pagina-ronde/34b/ronde-offline.json");
  assert.equal(jsonPad("../docs/review/34b", false, "/elders"), "/elders/ronde.json");
  assert.ok(!jsonPad("../docs/review/34b", false).includes("docs/review"));
});

test("samenvatting: per pagina één tabelregel met de som over de standen", () => {
  const rij = (pad: string, extra: object = {}) => ({
    pad, zijwaarts: false, kleineTekst: [], kleinVlak: [], stijl: [], fouten: [], bronfouten: [], axe: [], ...extra,
  });
  const tabel = samenvatting([
    rij("/melden"),
    rij("/melden", { kleinVlak: [{}], axe: [{ aantal: 2 }, { aantal: 1 }] }),
    rij("/bestaat-niet", { zijwaarts: true, bronfouten: ["404"] }),
  ]).split("\n");
  assert.equal(tabel.length, 4);
  assert.equal(tabel[2], "| `/melden` | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 3 |");
  assert.equal(tabel[3], "| `/bestaat-niet` | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |");
});
