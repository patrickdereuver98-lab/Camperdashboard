// Taak 8: de cookiebalk staat in de HTML en een inline script verbergt hem vóór de eerste weergave voor wie al koos.
// Het script en bannerHidden (en dus CookieBanner) moeten dezelfde beslissing nemen; het meetscript moet de versie
// gebruiken die de site verwacht (tot 9 december vast 1, waardoor de balk in elke lab-meting stond).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  bannerHidden,
  CONSENT_KEY,
  CONSENT_VERSION,
  COOKIE_BANNER_SCRIPT,
  EARLY_BANNER_ATTR,
  NO_BANNER_ATTR,
  WELCOME_KEY,
} from "../src/lib/cookie-keuze.ts";
import { consentVersion } from "../scripts/lab-meting.mjs";

/** Draai het echte inline script met nagebootste opslag; geeft terug of de balk verborgen wordt */
function runScript(path: string, store: Record<string, string>, opts: { throws?: boolean } = {}): boolean {
  const attrs = new Map<string, string>();
  const localStorage = {
    getItem(k: string) {
      if (opts.throws) throw new Error("SecurityError");
      return k in store ? store[k] : null;
    },
  };
  const document = { documentElement: { setAttribute: (k: string, v: string) => attrs.set(k, v) } };
  new Function("localStorage", "location", "document", COOKIE_BANNER_SCRIPT)(localStorage, { pathname: path }, document);
  return attrs.has(NO_BANNER_ATTR);
}

const keuze = (o: Record<string, unknown>) => JSON.stringify({ id: "x", analytics: false, at: "2026-12-09T00:00:00Z", ...o });
const huidige = keuze({ version: CONSENT_VERSION });
const oude = keuze({ version: "2025-01" });
const welkom = JSON.stringify("2026-11");

const gevallen: { naam: string; path: string; store: Record<string, string>; verborgen: boolean }[] = [
  { naam: "nieuwe bezoeker op zoeken: balk staan", path: "/zoeken", store: {}, verborgen: false },
  { naam: "keuze met de huidige versie: weg", path: "/zoeken", store: { [CONSENT_KEY]: huidige }, verborgen: true },
  { naam: "keuze met een oude versie: opnieuw vragen", path: "/zoeken", store: { [CONSENT_KEY]: oude }, verborgen: false },
  { naam: "keuze zonder id telt niet", path: "/zoeken", store: { [CONSENT_KEY]: JSON.stringify({ version: CONSENT_VERSION }) }, verborgen: false },
  { naam: "kapotte opslag telt als geen keuze", path: "/zoeken", store: { [CONSENT_KEY]: "{kapot" }, verborgen: false },
  { naam: "start zonder keuze en zonder welkom: eerst de uitleg", path: "/", store: {}, verborgen: true },
  { naam: "start zonder keuze, welkom gezien: balk", path: "/", store: { [WELCOME_KEY]: welkom }, verborgen: false },
  { naam: "start met oude keuze: balk (geen welkom-wachten)", path: "/", store: { [CONSENT_KEY]: oude }, verborgen: false },
  { naam: "welkom als getal telt niet als gezien", path: "/", store: { [WELCOME_KEY]: "3" }, verborgen: true },
  { naam: "beheer: nooit", path: "/admin/plekken", store: {}, verborgen: true },
  { naam: "plekpagina zonder keuze: balk", path: "/plek/aagtekerke-middelburg", store: {}, verborgen: false },
];

for (const g of gevallen) {
  test(`script en bannerHidden gelijk: ${g.naam}`, () => {
    const parse = (k: string) => {
      try {
        return k in g.store ? JSON.parse(g.store[k]) : null;
      } catch {
        return null;
      }
    };
    assert.equal(bannerHidden(g.path, parse(CONSENT_KEY), parse(WELCOME_KEY)), g.verborgen);
    assert.equal(runScript(g.path, g.store), g.verborgen);
  });
}

test("geblokkeerde opslag: balk blijft staan, script gooit niet", () => {
  assert.equal(runScript("/zoeken", {}, { throws: true }), false);
});

test("store.ts gebruikt dezelfde sleutels en versie (geen tweede bron)", () => {
  const store = readFileSync(new URL("../src/lib/store.ts", import.meta.url), "utf8");
  assert.match(store, /createStore<Consent \| null>\(CONSENT_KEY,/);
  assert.match(store, /createStore<string \| null>\(WELCOME_KEY,/);
  assert.doesNotMatch(store, /"vrijstaan:toestemming"|"vrijstaan:welkom"/);
});

test("CSS verbergt de balk uit de HTML met dezelfde attributen", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.ok(css.includes(`html[${NO_BANNER_ATTR}] [${EARLY_BANNER_ATTR}]`));
});

test("lab-meting leest de versie van de cookiekeuze uit de broncode", () => {
  assert.equal(consentVersion(), CONSENT_VERSION);
  assert.equal(consentVersion('export const CONSENT_VERSION = "2030-01";'), "2030-01");
  assert.throws(() => consentVersion("niets"), /CONSENT_VERSION niet gevonden/);
});
