// Taak 7 deel 3 (9 december 2026): de tabs Kaart, Kosten en Uitgaven en het kiezen van een eigen punt laden pas als je ze
// opent (of na het laden van de pagina). Vooral de kaart telt: place-map.tsx brengt de CSS van maplibre-gl mee (±11 kB
// gz), en CSS blokkeert het tekenen van de hele pagina. Deze test loopt de statische imports vanaf page.tsx na en faalt
// als een van die bestanden weer statisch binnenkomt, bijvoorbeeld door `import { NL_BOUNDS } from "@/components/place-map"`.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { SRC, staticPackages } from "./static-imports.ts";

const PAGE = join(SRC, "app/(site)/mijn-reis/page.tsx");
const LUI = [
  "components/place-map.tsx",
  "app/(site)/mijn-reis/kaart-tab.tsx",
  "app/(site)/mijn-reis/kosten-tab.tsx",
  "app/(site)/mijn-reis/expenses-panel.tsx",
  "app/(site)/mijn-reis/add-point.tsx",
  "app/(site)/mijn-reis/route-prefs-panel.tsx",
  "app/(site)/mijn-reis/export-panel.tsx",
];

test("Mijn reis laadt de kaart en de tabs niet statisch", () => {
  const { packages, files } = staticPackages(PAGE);
  const rel = new Set([...files].map((f) => f.slice(SRC.length + 1)));
  assert.ok(rel.has("app/(site)/mijn-reis/trip-app.tsx"), "de walker vindt trip-app.tsx");
  for (const f of LUI) assert.equal(rel.has(f), false, `${f} zit statisch in Mijn reis`);
  for (const css of ["maplibre-gl/dist/maplibre-gl.css", "maplibre-gl"]) {
    assert.equal(packages.has(css), false, `${css} via ${packages.get(css)?.join(" → ")}`);
  }
});

test("de walker ziet de kaart-CSS wel vanaf de kaart-tab en het punt kiezen", () => {
  for (const f of ["app/(site)/mijn-reis/kaart-tab.tsx", "app/(site)/mijn-reis/add-point.tsx"]) {
    assert.ok(staticPackages(join(SRC, f)).packages.has("maplibre-gl/dist/maplibre-gl.css"), f);
  }
});

test("trip-app.tsx laadt elke luie tab met een melding als het laden mislukt", () => {
  const code = readFileSync(join(SRC, "app/(site)/mijn-reis/trip-app.tsx"), "utf8");
  for (const name of ["KaartTab", "KostenTab", "ExpensesPanel", "AddPoint"]) {
    assert.match(code, new RegExp(`const ${name} = dynamic\\(\\(\\) => orNotLoaded\\(`), `${name} via dynamic() met orNotLoaded`);
  }
});
