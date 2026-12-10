// Backlog 34a (pagina-ronde 10 december 2026): aantallen overal met een punt per duizendtal, en de stijlcontrole van
// scripts/pagina-ronde.mjs vindt gedachtestreepjes, middenpunten, pijltjes, "..." en uitroeptekens in zichtbare tekst.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { aantal, pluralize } from "../src/lib/format";
import { stijlFouten } from "../scripts/pagina-ronde.mjs";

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
