// Statische imports van een bestand nalopen (dynamische `import()` en `import type` tellen niet mee). Gebruikt door de
// tests van Mijn reis (taak 7 deel 2 en 3): wat statisch bereikt wordt, zit in de code voor de eerste weergave.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../src");
const STATIC = /^\s*(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm;

export function resolveLocal(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const f = base + ext;
    if (/\.tsx?$/.test(f) && existsSync(f)) return f;
  }
  return null;
}

/** Alle pakketten die statisch bereikt worden vanaf `entry`, met het eerste pad ernaartoe */
export function staticPackages(entry: string) {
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
