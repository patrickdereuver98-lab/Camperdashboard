import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { SKIP_ON_REMOTE } from "../e2e/remote";

// Tegen een echte site (E2E_BASE_URL) mag geen spec draaien met een nagemaakte inlogsessie: één onbeschermde aanroep
// schrijft echt. Elk bestand dat ./session gebruikt moet dus in SKIP_ON_REMOTE staan.
test("elke e2e-spec met een nagemaakte sessie slaat zich over op een echte site", () => {
  const dir = new URL("../e2e/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".spec.ts"));
  const metSessie = files.filter((f) => /from "\.\/session"/.test(readFileSync(new URL(f, dir), "utf8")));
  assert.ok(metSessie.length >= 10, "er zijn specs met een sessie gevonden");
  assert.deepEqual(
    metSessie.filter((f) => !SKIP_ON_REMOTE.test(f)),
    [],
  );
});
