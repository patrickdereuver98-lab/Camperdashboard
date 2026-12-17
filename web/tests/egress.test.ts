import { strict as assert } from "node:assert";
import { test } from "node:test";
import { BYTES, egressAlarm, grootte, haalSchatting, LOGS_SQL, perCyclusGB, regel, schatEgress } from "../scripts/egress.mjs";

test("schatEgress: rijen maal bytes per rij van de kolomset, plus de kop per verzoek", () => {
  const s = schatEgress([
    { soort: "samenvatting", verzoeken: 3, rijen: 2495 },
    { soort: "volledig", verzoeken: 1, rijen: 1 },
    { soort: "klein", verzoeken: "10", rijen: "36" },
  ]);
  assert.equal(s.verzoeken, 14);
  assert.equal(s.bytes, 14 * BYTES.kop + 2495 * BYTES.samenvatting + BYTES.volledig + 36 * BYTES.klein);
  assert.deepEqual(s.perSoort.klein, { verzoeken: 10, rijen: 36 });
});

test("schatEgress: onbekende soort telt als klein, lege invoer als nul", () => {
  assert.equal(schatEgress([{ soort: "anders", verzoeken: 1, rijen: 10 }]).bytes, BYTES.kop + 10 * BYTES.klein);
  assert.deepEqual(schatEgress([]), { verzoeken: 0, bytes: 0, perSoort: {} });
});

test("egressAlarm: alleen boven 4 GB per 30 dagen", () => {
  assert.equal(egressAlarm({ verzoeken: 1, bytes: 133e6 }), null); // 3,99 GB
  const a = egressAlarm({ verzoeken: 1, bytes: 140e6 });
  assert.equal(a?.sleutel, "egress");
  assert.match(a?.bericht ?? "", /4,2 GB per 30 dagen \(boven 4 GB; Gratis-plan 5 GB\): ±140 MB/);
  assert.equal(egressAlarm({ verzoeken: 0, bytes: NaN }), null);
  // Al open: pas onder 3,5 GB opgelost (geen mail per uur rond de grens)
  assert.equal(egressAlarm({ verzoeken: 1, bytes: 125e6 }, true)?.sleutel, "egress"); // 3,75 GB
  assert.equal(egressAlarm({ verzoeken: 1, bytes: 110e6 }, true), null); // 3,3 GB
});

test("regel en grootte in het Nederlands", () => {
  assert.equal(grootte(35e6), "35 MB");
  assert.equal(grootte(1.25e9), "1,3 GB");
  assert.equal(perCyclusGB(1e8), 3);
  assert.equal(regel({ verzoeken: 2719, bytes: 39e6 }), "Supabase-egress (schatting, 24 uur): 2719 REST-verzoeken, ±39 MB; prognose ±1,2 GB per 30 dagen (grens Gratis-plan 5 GB)");
});

test("haalSchatting: vraagt 24 uur logs met de SQL en leest het resultaat", async () => {
  let url = "";
  let auth = "";
  const nep = (async (u: string, init: RequestInit) => {
    url = u;
    auth = (init.headers as Record<string, string>).Authorization;
    return new Response(JSON.stringify({ result: [{ soort: "samenvatting", verzoeken: 1, rijen: 506 }] }));
  }) as unknown as typeof fetch;
  const s = await haalSchatting(nep, "sbp_test", new Date("2026-12-17T20:00:00Z"));
  const q = new URL(url).searchParams;
  assert.equal(q.get("sql"), LOGS_SQL);
  assert.match(LOGS_SQL, /select=\*/, "een brede select op places telt als volledig");
  assert.equal(q.get("iso_timestamp_start"), "2026-12-16T20:00:00.000Z");
  assert.equal(q.get("iso_timestamp_end"), "2026-12-17T19:59:00.000Z");
  assert.equal(auth, "Bearer sbp_test");
  assert.equal(s.bytes, BYTES.kop + 506 * BYTES.samenvatting);
});

test("haalSchatting: zonder sleutel, bij een HTTP-fout of zonder resultaat een fout (nooit een verzonnen nul)", async () => {
  const ok = (async () => new Response("{}")) as unknown as typeof fetch;
  await assert.rejects(haalSchatting(ok, ""), /SUPABASE_ACCESS_TOKEN ontbreekt/);
  await assert.rejects(haalSchatting(ok, "x"), /logs gaven geen resultaat/);
  const fout = (async () => new Response("{}", { status: 429 })) as unknown as typeof fetch;
  await assert.rejects(haalSchatting(fout, "x"), /HTTP 429/);
});
