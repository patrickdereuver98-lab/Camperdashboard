import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Cookiebeleid (art. 11.7a Telecommunicatiewet): elke sleutel die de site in de browser opslaat, staat in de tabel op
// /cookies. Poetsronde 1 december 2026: de tabel miste er zestien. Deze test leest de broncode, zodat een nieuwe
// sleutel zonder regel in het cookiebeleid meteen opvalt.

const SRC = join(import.meta.dirname, "..", "src");
const COOKIES = readFileSync(join(SRC, "app", "(site)", "cookies", "page.tsx"), "utf8");

/** Geen opslag maar namen van events of van history.state */
const NOT_STORAGE = new Set(["vrijstaan:bewaard", "vrijstaan:cookie-instellingen", "vrijstaanSheet"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "admin" ? [] : files(p);
    return /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

function storageKeys(): Set<string> {
  const keys = new Set<string>();
  for (const f of files(SRC)) {
    for (const m of readFileSync(f, "utf8").matchAll(/["'`](vrijstaan[:-][a-zA-Z0-9-]+)/g)) {
      const key = m[1].replace(/[:-]$/, "");
      if (key !== "vrijstaan" && !NOT_STORAGE.has(key)) keys.add(key);
    }
  }
  return keys;
}

test("elke opslagsleutel uit de code staat in het cookiebeleid", () => {
  const keys = storageKeys();
  assert.ok(keys.size >= 20, `verwacht minstens 20 sleutels, gevonden ${keys.size}`);
  // Hele sleutel: `["vrijstaan:reis"` mag niet gevonden worden via `["vrijstaan:reis-plekken"`
  const missing = [...keys].filter((k) => !COOKIES.includes(`["${k}"`) && !COOKIES.includes(`["${k}:`));
  assert.deepEqual(missing, []);
});

test("het cookiebeleid noemt geen sleutel die de code niet meer gebruikt", () => {
  const keys = storageKeys();
  const listed = [...COOKIES.matchAll(/\["(vrijstaan[:-][a-zA-Z0-9-]+)/g)].map((m) => m[1]);
  assert.deepEqual(listed.filter((k) => !keys.has(k)), []);
});
