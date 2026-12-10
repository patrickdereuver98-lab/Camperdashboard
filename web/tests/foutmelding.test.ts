// T3 (backlog 37): alleen uitrollen op Vercel melden fouten in app_logs; lokale servers (lab-meting, e2e) niet.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isLokaleHost, serverOmgeving } from "../src/lib/foutmelding";

test("serverfout: productie en preview op Vercel melden, met de omgeving", () => {
  assert.equal(serverOmgeving({ VERCEL_ENV: "production" }), "production");
  assert.equal(serverOmgeving({ VERCEL_ENV: "preview" }), "preview");
});

test("serverfout: lokaal, CI, development en offline builds melden niet", () => {
  assert.equal(serverOmgeving({}), null);
  assert.equal(serverOmgeving({ VERCEL_ENV: "development" }), null);
  assert.equal(serverOmgeving({ VERCEL_ENV: "" }), null);
  assert.equal(serverOmgeving({ VERCEL_ENV: "production", VRIJSTAAN_OFFLINE: "1" }), null);
});

test("browserfout: lokale adressen melden niet, echte adressen wel", () => {
  for (const h of ["localhost", "LOCALHOST", "app.localhost", "127.0.0.1", "127.0.1.1", "[::1]", "::1", "0.0.0.0"])
    assert.equal(isLokaleHost(h), true, h);
  for (const h of ["camperdashboard.vercel.app", "www.vrijstaan.nl", "camperdashboard-git-acceptatie.vercel.app", "10.0.0.5", "localhost.example.com"])
    assert.equal(isLokaleHost(h), false, h);
});

test("instrumentation en reportError gebruiken de regel", () => {
  const instr = readFileSync(new URL("../src/instrumentation.ts", import.meta.url), "utf8");
  assert.match(instr, /const omgeving = serverOmgeving\(\{ VERCEL_ENV: process\.env\.VERCEL_ENV, VRIJSTAAN_OFFLINE: process\.env\.VRIJSTAAN_OFFLINE \}\);\s*if \(!omgeving\) return;/);
  assert.match(instr, /p_context: \{[^}]*omgeving/);
  const track = readFileSync(new URL("../src/lib/track.ts", import.meta.url), "utf8");
  assert.match(track, /export function reportError\([^)]*\) \{\s*if \(isLokaleHost\(location\.hostname\)\) return;/);
});
