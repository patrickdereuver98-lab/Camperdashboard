// Backlog taak 23 (9 december 2026): een vol Google-quotum (429) maakt de dagelijkse run `google-cijfers` niet rood;
// een geweigerde sleutel (401, 403) wel. Unit-tests op lib/google-stop.ts en een echte run van beide scripts met een
// nagebootste fetch (geen netwerk, geen sleutel).
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { GoogleHttpError } from "../src/lib/google-rating.ts";
import { googleExitCode, googleStop, googleStopLine } from "../src/lib/google-stop.ts";

test("429 stopt meteen en is groen", () => {
  const stop = googleStop(new GoogleHttpError(429), 1);
  assert.equal(stop, "quotum");
  assert.equal(googleExitCode(stop), 0);
});

test("401 en 403 stoppen meteen en zijn rood", () => {
  for (const status of [401, 403]) {
    const stop = googleStop(new GoogleHttpError(status), 1);
    assert.equal(stop, "sleutel");
    assert.equal(googleExitCode(stop), 1);
  }
});

test("andere fouten: pas na drie achter elkaar stoppen, dan rood", () => {
  assert.equal(googleStop(new GoogleHttpError(500), 1), null);
  assert.equal(googleStop(new Error("The operation was aborted due to timeout"), 2), null);
  assert.equal(googleStop(new GoogleHttpError(503), 3), "reeks");
  assert.equal(googleExitCode("reeks"), 1);
  assert.equal(googleExitCode(null), 0);
});

test("meldregel zegt wat er bewaard is, en niets als er niets te melden is", () => {
  assert.equal(googleStopLine("quotum", 0), "Google-quotum op (429): gestopt, niets geschreven. Morgen draait de job opnieuw.");
  assert.match(googleStopLine("quotum", 1) ?? "", /1 resultaat van vóór de stop bewaard/);
  assert.match(googleStopLine("quotum", 12) ?? "", /12 resultaten van vóór de stop bewaard/);
  assert.match(googleStopLine("sleutel", 0) ?? "", /GOOGLE_PLACES_API_KEY/);
  assert.equal(googleStopLine(null, 5), null);
});

// Een echte run van het script, met fetch nagebootst: Supabase geeft drie plekken; Google geeft eerst `ok` keer een
// geldig antwoord en daarna steeds `status`. Met `withId` hebben de plekken al een Google-id (details-route).
const WEB = fileURLToPath(new URL("..", import.meta.url));
function run(script: string, status: number, extra: string[] = [], opts: { ok?: number; withId?: boolean } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "google-stop-"));
  const calls = join(dir, "calls.txt");
  const mock = join(dir, "mock.mjs");
  const ids = opts.withId ? "[1, 2, 3].map((id) => ({ place_id: id, google_place_id: 'ChIJtestplaats' + id, checked_at: '2026-01-01T00:00:00Z' }))" : "[]";
  writeFileSync(
    mock,
    `import { appendFileSync, readFileSync, existsSync } from "node:fs";
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.includes("/rest/v1/places")) return json([1, 2, 3].map((id) => ({ id, name: "Plek " + id, town: "Ergens", lat: 52, lng: 5 })));
  if (u.includes("/rest/v1/place_google")) return json(${ids});
  if (u.includes("googleapis.com")) {
    const n = existsSync(${JSON.stringify(calls)}) ? readFileSync(${JSON.stringify(calls)}, "utf8").length : 0;
    appendFileSync(${JSON.stringify(calls)}, "x");
    if (n < ${opts.ok ?? 0}) return json(u.includes("searchText") ? { places: [] } : { rating: 4.2, userRatingCount: 7 });
    return json({ error: { status: "X" } }, ${status});
  }
  throw new Error("onverwachte url " + u);
};`,
  );
  const summary = join(dir, "summary.md");
  const out = join(dir, "out.json");
  const res = spawnSync(process.execPath, ["--no-warnings", "--import", "./tests/register.mjs", "--import", mock, script, "--out", out, ...extra], {
    cwd: WEB,
    encoding: "utf8",
    env: { ...process.env, GOOGLE_PLACES_API_KEY: "test", SUPABASE_DB_URL: "", GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: summary },
    timeout: 30_000,
  });
  const read = (f: string) => (existsSync(f) ? readFileSync(f, "utf8") : "");
  return { code: res.status, stdout: res.stdout, stderr: res.stderr, google: read(calls).length, summary: read(summary), out: read(out) };
}

test("google-ratings: quotum op na één aanroep, groene run met melding", () => {
  const r = run("scripts/google-ratings.mjs", 429, ["--limit", "3"]);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.google, 1, "na de eerste 429 belt het script Google niet meer");
  assert.match(r.summary, /Google-quotum op \(429\): gestopt, niets geschreven/);
  assert.match(r.stdout, /::warning title=Google-cijfers::/);
  assert.deepEqual(JSON.parse(r.out), []);
});

test("google-ratings: quotum midden in de run bewaart wat al gelezen is en blijft groen", () => {
  const r = run("scripts/google-ratings.mjs", 429, ["--limit", "3"], { ok: 2 });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.google, 3);
  assert.equal(JSON.parse(r.out).length, 2, "de twee plekken van vóór de 429 staan in het bestand");
  assert.match(r.summary, /2 resultaten van vóór de stop bewaard/);
});

test("google-ratings: details-route (plek met Google-id) stopt ook bij de eerste 429", () => {
  const r = run("scripts/google-ratings.mjs", 429, ["--limit", "3", "--again"], { ok: 1, withId: true });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.google, 2);
  const saved = JSON.parse(r.out);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].result.rating, 4.2);
  assert.match(r.summary, /1 resultaat van vóór de stop bewaard/);
});

test("google-ratings: proefrun met quotum op schrijft geen bestand", () => {
  const r = run("scripts/google-ratings.mjs", 429, ["--limit", "3", "--dry"]);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.out, "");
  assert.match(r.summary, /niets geschreven/);
});

test("google-ratings: geweigerde sleutel is rood", () => {
  const r = run("scripts/google-ratings.mjs", 403, ["--limit", "3"]);
  assert.equal(r.code, 1);
  assert.equal(r.google, 1);
  assert.match(r.summary, /weigert de sleutel/);
  assert.match(r.stdout, /::error title=Google-cijfers::/);
});

test("google-ratings: drie serverfouten achter elkaar blijven rood", () => {
  const r = run("scripts/google-ratings.mjs", 500, ["--limit", "3"]);
  assert.equal(r.code, 1);
  assert.equal(r.google, 3);
  assert.match(r.summary, /Drie fouten achter elkaar/);
});

test("google-discover: quotum op is groen en stopt meteen", () => {
  const r = run("scripts/google-discover.mjs", 429, ["--bbox", "52,5,52.1,5.1"]);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.google, 1);
  assert.match(r.summary, /Google-quotum op \(429\)/);
});

test("google-discover: geweigerde sleutel is rood", () => {
  const r = run("scripts/google-discover.mjs", 401, ["--bbox", "52,5,52.1,5.1"]);
  assert.equal(r.code, 1);
  assert.equal(r.google, 1);
  assert.match(r.summary, /weigert de sleutel/);
});
