// Taak 7 deel 2 (9 december 2026): motion (±50 kB gz) zit niet meer in de code die Mijn reis nodig heeft voor de
// eerste weergave. Deze test loopt de statische imports vanaf page.tsx na (dynamische `import()` telt niet mee) en faalt
// als motion er weer in komt, bijvoorbeeld door een `import { Reorder } from "motion/react"` in stop-list.tsx.
import { strict as assert } from "node:assert";
import { join } from "node:path";
import { test } from "node:test";
import { SRC, staticPackages } from "./static-imports.ts";

// De pagina zelf en de layouts eromheen (de site-chrome laadt motion alleen lui, via sheet.tsx en deferred.tsx)
for (const entry of ["app/(site)/mijn-reis/page.tsx", "app/(site)/layout.tsx", "app/layout.tsx"]) {
  test(`Mijn reis laadt motion niet statisch: ${entry}`, () => {
    const { packages, files } = staticPackages(join(SRC, entry));
    if (entry.endsWith("page.tsx")) assert.ok([...files].some((f) => f.endsWith("stop-list.tsx")), "de walker vindt stop-list.tsx");
    for (const pkg of ["motion/react", "motion", "framer-motion"]) {
      assert.equal(packages.has(pkg), false, `${pkg} via ${packages.get(pkg)?.join(" → ")}`);
    }
  });
}

test("de walker ziet een statische motion-import wel (stop-drag.tsx)", () => {
  const { packages } = staticPackages(join(SRC, "app/(site)/mijn-reis/stop-drag.tsx"));
  assert.ok(packages.has("motion/react"));
});
