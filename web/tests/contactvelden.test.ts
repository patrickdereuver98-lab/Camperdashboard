// R75: de site vraagt telefoon en e-mail niet meer in bulk op; contact komt per plek uit place_contact(), beheer leest
// via places_beheer. Deze test bewaakt de broncode; de rechten zelf staan in supabase/tests/herbouw/08_*.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readPlaceColumns } from "../scripts/place-columns.mjs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("kolomlijsten van de site bevatten geen telefoon, e-mail of bronnen", () => {
  const cols: string[] = readPlaceColumns().split(",");
  for (const c of ["phone", "email", "sources"]) assert.ok(!cols.includes(c), `${c} staat in PLACE_COLUMNS`);
  const places = read("../src/lib/places.ts");
  const summary = /const SUMMARY_COLUMNS =([\s\S]*?);/.exec(places)?.[1] ?? "";
  assert.ok(summary.length > 0);
  for (const c of ["phone", "email", "sources"]) assert.ok(!new RegExp(`\\b${c}\\b`).test(summary), `${c} staat in SUMMARY_COLUMNS`);
});

test("snapshot (terugval en offline build) bevat geen telefoon, e-mail of bronnen (backlog 21)", () => {
  const snap = JSON.parse(read("../src/data/snapshot.json")) as { places: Record<string, unknown>[] };
  assert.ok(snap.places.length >= 500);
  for (const c of ["phone", "email", "sources"]) {
    const n = snap.places.filter((p) => c in p).length;
    assert.equal(n, 0, `${n} plekken met ${c} in src/data/snapshot.json`);
  }
});

test("plekpagina haalt contact per plek via place_contact", () => {
  const places = read("../src/lib/places.ts");
  assert.ok(places.includes("rpc/place_contact"));
  assert.ok(/fetchContact\(slug\)/.test(places));
});

test("beheer leest contactvelden via places_beheer, niet uit de tabel", () => {
  // Sinds 30a (10 december) staat de lees-aanroep van de editor in editor.tsx; lijst en editor samen mogen nergens select(*) op places doen
  const plekken = read("../src/app/admin/plekken/page.tsx") + read("../src/app/admin/plekken/editor.tsx");
  const tijden = read("../src/app/admin/vertrektijden/page.tsx");
  assert.ok(plekken.includes('from("places_beheer").select("*")'));
  assert.ok(tijden.includes('from("places_beheer").select(COLUMNS)'));
  assert.ok(!/from\("places"\)\s*\.select\("\*"\)/.test(plekken), "select(*) op places leest de dichte kolommen");
});

test("migratie sluit email, phone en sources voor anon en authenticated", () => {
  const dicht = read("../supabase/migrations/20261208170100_contactvelden_dicht.sql");
  assert.ok(/revoke select on table public\.places from anon, authenticated/.test(dicht));
  assert.ok(/not in \('email', 'phone', 'sources'\)/.test(dicht));
});
