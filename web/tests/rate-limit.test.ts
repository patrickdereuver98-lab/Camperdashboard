// Backlog 2 (R76 rest): de limiet van de API-routes telt per adres uit `x-forwarded-for` (Vercel overschrijft die
// header) en per scope apart. De limiet per afzender in de database staat in tests/herbouw/08 en is live gemeten met
// scripts/afzender-proef.mjs.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { rateLimited } from "../src/lib/rate-limit";
import { rijGoed, verschil } from "../scripts/afzender-proef.mjs";

const verzoek = (headers: Record<string, string>) => new Request("https://vrijstaan.nl/api/test", { headers });

test("na max verzoeken per minuut: 429 met Retry-After", async () => {
  const h = { "x-forwarded-for": "192.0.2.10" };
  for (let i = 0; i < 3; i++) assert.equal(rateLimited(verzoek(h), 3, "t1"), null);
  const r = rateLimited(verzoek(h), 3, "t1");
  assert.equal(r?.status, 429);
  assert.ok(Number(r?.headers.get("Retry-After")) > 0);
  assert.match((await r!.json()).error, /Te veel verzoeken/);
});

test("eerste adres uit de lijst telt; wat erachter staat verandert de teller niet", () => {
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.20" }), 1, "t2"), null);
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.20, 198.51.100.9" }), 1, "t2")?.status, 429);
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": " 192.0.2.20 ,198.51.100.10" }), 1, "t2")?.status, 429);
});

test("x-real-ip telt niet naast x-forwarded-for", () => {
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.30" }), 1, "t3"), null);
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.30", "x-real-ip": "198.51.100.11" }), 1, "t3")?.status, 429);
});

test("zonder x-forwarded-for: x-real-ip, en anders één gedeelde emmer", () => {
  assert.equal(rateLimited(verzoek({ "x-real-ip": "192.0.2.40" }), 1, "t4"), null);
  assert.equal(rateLimited(verzoek({ "x-real-ip": "192.0.2.40" }), 1, "t4")?.status, 429);
  assert.equal(rateLimited(verzoek({}), 1, "t4"), null);
  assert.equal(rateLimited(verzoek({}), 1, "t4")?.status, 429);
});

test("een ander adres of een andere scope heeft een eigen teller", () => {
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.50" }), 1, "t5"), null);
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.51" }), 1, "t5"), null);
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.50" }), 1, "t5b"), null);
  assert.equal(rateLimited(verzoek({ "x-forwarded-for": "192.0.2.50" }), 1, "t5")?.status, 429);
});

test("afzender-proef: verschil tussen twee standen van rate_counter", () => {
  const voor = [{ bucket: "track:dag:ip:aaa", hits: 2 }];
  assert.deepEqual(verschil(voor, [{ bucket: "track:dag:ip:aaa", hits: 3 }]), [{ bucket: "track:dag:ip:aaa", erbij: 1 }]);
  assert.deepEqual(verschil(voor, [...voor, { bucket: "track:dag:ip:bbb", hits: 1 }]), [{ bucket: "track:dag:ip:bbb", erbij: 1 }]);
  assert.deepEqual(verschil(voor, voor), []);
});

test("afzender-proef: wanneer is een uitkomst goed", () => {
  assert.equal(rijGoed({ "x-forwarded-for": "198.51.100.21" }, 204, 1), true);
  assert.equal(rijGoed({ "x-forwarded-for": "198.51.100.21" }, 204, 0), false, "doorgekomen maar niet geteld");
  assert.equal(rijGoed({ "x-forwarded-for": "198.51.100.21" }, 204, 2), false, "in twee emmers geteld");
  assert.equal(rijGoed({ "cf-connecting-ip": "198.51.100.25" }, 403, 0), true, "Cloudflare weigert een vervalste cf-connecting-ip");
  assert.equal(rijGoed({ "x-real-ip": "198.51.100.24" }, 403, 0), false, "403 zonder vervalste cf-connecting-ip is een fout");
});
