// Plekken-zone (sprintplan A3): reeksen van 14 dagen zonder verzonnen punten, en dezelfde prijsregel in SQL als in
// price-check.ts (de dagstand telt verdachte prijzen in de database).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CAMPING_NAME, SUSPICIOUS_CAMPING_PRICE, SUSPICIOUS_RANGE_FACTOR } from "../src/lib/price-check.ts";
import { dagNaam, gemetenDagen, nieuwReeks, plekkenReeks, plusDagen, trendDagen, trendVerschil, trendZin, type PlekkenZone } from "../src/lib/plekken-trend.ts";

const telling = (n: number) => ({ gepubliceerd: n, concept: n, met_vertrekregel: n, zonder_prijs: n, verdachte_prijs: n, dubbelen: n });

const zone = (over: Partial<PlekkenZone> = {}): PlekkenZone => ({
  generated_at: "2026-12-09T04:00:00Z",
  vandaag: "2026-12-09",
  nu: { ...telling(0), gepubliceerd: 2510 },
  nieuw_vandaag: 3,
  nieuw_week: 10,
  nieuw_per_dag: [],
  dagstand: [],
  eerste_meting: null,
  ...over,
});

test("kalenderdagen: over de maand- en jaargrens, ook bij zomertijd", () => {
  assert.equal(plusDagen("2026-12-31", 1), "2027-01-01");
  assert.equal(plusDagen("2027-03-01", -1), "2027-02-28");
  assert.equal(plusDagen("2027-03-28", 1), "2027-03-29");
  const d = trendDagen("2026-12-09");
  assert.equal(d.length, 14);
  assert.equal(d[0], "2026-11-26");
  assert.equal(d[13], "2026-12-09");
});

test("zonder dagstand: alleen vandaag heeft een waarde, de rest blijft leeg", () => {
  const r = plekkenReeks(zone(), "gepubliceerd");
  assert.equal(r.length, 14);
  assert.deepEqual(r[13], { dag: "2026-12-09", waarde: 2510 });
  assert.ok(r.slice(0, 13).every((p) => p.waarde === null));
  assert.equal(trendVerschil(r), null);
});

test("gaten blijven gaten, vandaag komt uit nu en niet uit een oude meting", () => {
  const r = plekkenReeks(
    zone({
      dagstand: [
        { dag: "2026-12-01", ...telling(0), gepubliceerd: 2480 },
        { dag: "2026-12-05", ...telling(0), gepubliceerd: 2495 },
        // een vroege meting van vandaag telt niet: het actuele getal wint
        { dag: "2026-12-09", ...telling(0), gepubliceerd: 2500 },
        // buiten de 14 dagen
        { dag: "2026-11-20", ...telling(0), gepubliceerd: 1 },
      ],
    }),
    "gepubliceerd",
  );
  assert.equal(r.find((p) => p.dag === "2026-12-01")?.waarde, 2480);
  assert.equal(r.find((p) => p.dag === "2026-12-02")?.waarde, null);
  assert.equal(r.find((p) => p.dag === "2026-12-05")?.waarde, 2495);
  assert.equal(r[13].waarde, 2510);
  assert.equal(r.some((p) => p.waarde === 1), false);
  assert.deepEqual(trendVerschil(r), { verschil: 30, sinds: "2026-12-01" });
});

test("nieuw per dag: een dag zonder nieuwe plek is 0", () => {
  const r = nieuwReeks(zone({ nieuw_per_dag: [{ dag: "2026-12-08", n: 4 }, { dag: "2026-12-09", n: 3 }] }));
  assert.equal(r.length, 14);
  assert.equal(r[12].waarde, 4);
  assert.equal(r[13].waarde, 3);
  assert.equal(r[0].waarde, 0);
});

test("de SQL van de dagstand telt verdachte prijzen met dezelfde regel als price-check.ts", () => {
  // De nieuwste definitie van private.plekken_tellen() (B6: nagekeken prijzen tellen niet, zoals priceChecked)
  const sql = readFileSync(new URL("../supabase/migrations/20261209080000_verdachte_prijs_nagekeken.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("not coalesce(jsonb_typeof(p.sources -> 'beheer') = 'array' and p.sources -> 'beheer' ? 'price_eur', false)"), "nagekeken prijzen tellen mee in de dagstand");
  const getal = (re: RegExp) => Number(re.exec(sql)?.[1]);
  assert.equal(getal(/price_eur\s*<\s*([\d.]+)\)/), SUSPICIOUS_CAMPING_PRICE);
  assert.equal(getal(/hoog\s*\/\s*nullif\(v\.laag,\s*0\)\s*>\s*([\d.]+)\)/), SUSPICIOUS_RANGE_FACTOR);
  // Dezelfde woorden voor een camping op naam, met woordgrenzen (\b in JavaScript is \y in Postgres), hoofdletterongevoelig
  const vorm = /^\\b\(([a-z|]+)\)\\b$/.exec(CAMPING_NAME.source);
  assert.ok(vorm, `CAMPING_NAME heeft een andere vorm gekregen: ${CAMPING_NAME.source}; pas de SQL en deze test aan`);
  assert.equal(CAMPING_NAME.flags, "i");
  assert.ok(sql.includes(`~* '\\y(${vorm[1]})\\y'`), `campingwoorden wijken af: ${vorm[1]}`);
});

test("trendzin: zonder tweede meting eerlijk 'nog geen trend', met de dag van de eerste meting", () => {
  const r = plekkenReeks(zone({ dagstand: [{ dag: "2026-12-09", ...telling(0), gepubliceerd: 2502 }], eerste_meting: "2026-12-09" }), "gepubliceerd");
  assert.deepEqual(trendZin(r, "omhoog", "2026-12-09"), { tekst: "Nog geen trend: eerste meting 9 december", toon: "geen" });
  assert.deepEqual(trendZin(plekkenReeks(zone(), "concept"), "neutraal", null), {
    tekst: "Nog geen trend: er is nog geen dagstand gemeten",
    toon: "geen",
  });
});

test("trendzin: richting bepaalt de toon, met een echt minteken en duizendtallen", () => {
  const met = (gisteren: number, nu: number) =>
    plekkenReeks(zone({ nu: { ...telling(0), gepubliceerd: nu, verdachte_prijs: nu }, dagstand: [{ dag: "2026-12-08", ...telling(gisteren) }] }), "gepubliceerd");
  assert.deepEqual(trendZin(met(2490, 2502), "omhoog", "2026-12-08"), { tekst: "+12 sinds 8 december", toon: "goed" });
  assert.deepEqual(trendZin(met(3502, 2502), "omhoog", "2026-12-08"), { tekst: "−1.000 sinds 8 december", toon: "slecht" });
  assert.deepEqual(trendZin(met(2502, 2490), "omlaag", "2026-12-08"), { tekst: "−12 sinds 8 december", toon: "goed" });
  assert.deepEqual(trendZin(met(2490, 2502), "neutraal", "2026-12-08"), { tekst: "+12 sinds 8 december", toon: "gelijk" });
  assert.deepEqual(trendZin(met(2502, 2502), "omhoog", "2026-12-08"), { tekst: "Gelijk sinds 8 december", toon: "gelijk" });
});

test("dagnaam en gemeten dagen", () => {
  assert.equal(dagNaam("2027-01-01"), "1 januari");
  assert.equal(dagNaam("2026-12-09"), "9 december");
  const r = plekkenReeks(zone({ dagstand: [{ dag: "2026-12-01", ...telling(1) }] }), "dubbelen");
  assert.equal(gemetenDagen(r), 2);
});
