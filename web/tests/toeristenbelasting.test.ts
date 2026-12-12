// Backlog 64 (T2): toeristenbelasting 2027. Registerzoeker en het doorvoerscript met datumslot, zonder ingevulde
// tarieven (een bedrag komt alleen uit de vastgestelde verordening 2027, op of na 1 januari).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  isVerordeningVoorJaar,
  parseRegister,
  registerQuery,
  toeristenToeslagen,
} from "../scripts/toeristenbelasting.mjs";

const DOORVOER = new URL("../../docs/data/toeristenbelasting-2027-2026-12-12/doorvoer-2027-01-01.sql", import.meta.url);

test("toeristenToeslagen pakt alleen de toeristenbelasting", () => {
  const extras = [
    { label: "Stroom", amount: 2.5 },
    { label: "Toeristenbelasting", amount: 1.3, unit: "per persoon per nacht" },
    { label: "Toeristen belasting", amount: 2 },
  ];
  assert.deepEqual(toeristenToeslagen(extras).map((e) => e.amount), [1.3, 2]);
  assert.deepEqual(toeristenToeslagen(null), []);
});

test("registerQuery zoekt toeristen- en verblijfsbelasting en weigert vreemde invoer", () => {
  const q = registerQuery("Súdwest-Fryslân", "2026-06-01");
  assert.match(q, /dt\.creator=="Súdwest-Fryslân"/);
  assert.match(q, /verblijfsbelasting/);
  assert.throws(() => registerQuery('Zwolle" or dt.creator==*', "2026-06-01"));
  assert.throws(() => registerQuery("Zwolle", "1 juni"));
});

test("parseRegister leest titel, datum, gemeente en link (Gemeenteblad, Bronckhorst 2027)", () => {
  const xml = `<sru:searchRetrieveResponse><sru:numberOfRecords>1</sru:numberOfRecords><sru:records><sru:record>
    <dcterms:title>Verordening op de heffing en de invordering van toeristenbelasting Bronckhorst 2027</dcterms:title>
    <dcterms:creator scheme="overheid:Gemeente">Bronckhorst</dcterms:creator><dcterms:available>2026-11-30</dcterms:available>
    <gzd:preferredUrl>https://zoek.officielebekendmakingen.nl/gmb-2026-556975.html</gzd:preferredUrl></sru:record></sru:records>
    </sru:searchRetrieveResponse>`;
  const { totaal, records } = parseRegister(xml);
  assert.equal(totaal, 1);
  assert.deepEqual(records[0], {
    titel: "Verordening op de heffing en de invordering van toeristenbelasting Bronckhorst 2027",
    datum: "2026-11-30",
    gemeente: "Bronckhorst",
    url: "https://zoek.officielebekendmakingen.nl/gmb-2026-556975.html",
  });
  assert.deepEqual(parseRegister("<sru:numberOfRecords>0</sru:numberOfRecords>"), { totaal: 0, records: [] });
});

test("isVerordeningVoorJaar: alleen de verordening van dat jaar telt", () => {
  assert.ok(isVerordeningVoorJaar("Verordening op de heffing en de invordering van toeristenbelasting 2027", "2027"));
  assert.ok(isVerordeningVoorJaar("Verordening verblijfsbelasting Teylingen 2027", "2027"));
  assert.ok(!isVerordeningVoorJaar("Verordening op de heffing en de invordering van toeristenbelasting 2026", "2027"));
  assert.ok(!isVerordeningVoorJaar("Uitvoeringsregeling toeristenbelasting Zwolle 2027", "2027"));
  assert.ok(!isVerordeningVoorJaar("Verordening toeristenbelasting 20270", "2027"));
});

test("doorvoerscript: datumslot, geen ingevulde tarieven, back-up vóór de wijziging en een slot", () => {
  const sql = readFileSync(DOORVOER, "utf8");
  const code = sql
    .split("\n")
    .filter((r) => !r.trimStart().startsWith("--"))
    .join("\n");
  assert.match(code, /current_date < date '2027-01-01'/);
  assert.match(code, /raise exception/);
  // Geen tarief 2027 zonder vastgestelde verordening: in de code staat geen enkele insert in `tarief`.
  assert.doesNotMatch(code, /insert into tarief/i);
  assert.match(code, /bron_url ~ '\^https:\/\/\(zoek\\\.officielebekendmakingen\\\.nl\|lokaleregelgeving\\\.overheid\\\.nl\)\//);
  // Back-up komt vóór de update, en de update zet het slot en de bron.
  assert.ok(code.indexOf("insert into private.b64_toeristenbelasting_2027") < code.indexOf("update public.places"));
  assert.match(code, /union select 'price_extras'/);
  assert.match(code, /'\{toeristenbelasting\}'/);
  assert.match(code, /set local vrijstaan\.bron = 'beheer'/);
  // Inbegrepen toeristenbelasting blijft buiten schot, en alleen gepubliceerde plekken.
  assert.match(code, /coalesce\(p\.tourist_tax_included, false\) = false/);
  assert.match(code, /p\.status = 'published'/);
  // De tien plekken uit de telling van 12 december.
  const plekken = [...code.matchAll(/^\s+\('([a-z0-9-]+)', '(Zwolle|Nunspeet|Ooststellingwerf)'\)/gm)];
  assert.equal(plekken.length, 10);
  assert.ok(code.trimEnd().endsWith("commit;"));
});
