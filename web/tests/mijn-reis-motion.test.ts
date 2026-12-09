// Taak 7 deel 2 (9 december 2026): motion (±50 kB gz) zit niet meer in de code die Mijn reis nodig heeft voor de
// eerste weergave. Deze test loopt de statische imports vanaf page.tsx na (dynamische `import()` telt niet mee) en faalt
// als motion er weer in komt, bijvoorbeeld door een `import { Reorder } from "motion/react"` in stop-list.tsx.
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../src");
const STATIC = /^\s*(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm;

function resolveLocal(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const f = base + ext;
    if (/\.tsx?$/.test(f) && existsSync(f)) return f;
  }
  return null;
}

/** Alle pakketten die statisch bereikt worden vanaf `entry`, met het eerste pad ernaartoe */
function staticPackages(entry: string) {
  const seen = new Set<string>();
  const packages = new Map<string, string[]>();
  const walk = (file: string, trail: string[]) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(file, "utf8");
    for (const m of code.matchAll(STATIC)) {
      const spec = m[1];
      const local = resolveLocal(file, spec);
      if (local) walk(local, [...trail, local.slice(SRC.length + 1)]);
      else if (!spec.startsWith(".") && !spec.startsWith("@/") && !packages.has(spec)) packages.set(spec, trail);
    }
  };
  walk(entry, [entry.slice(SRC.length + 1)]);
  return { packages, files: seen };
}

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
