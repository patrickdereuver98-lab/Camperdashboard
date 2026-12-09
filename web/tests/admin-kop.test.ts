// A1: kop en zones van de beheer-startpagina. Begroeting en datum in Nederlandse tijd (ook rond middernacht UTC en in
// de zomertijd), dagen tot de livegang op kalenderdagen, en de stand: storing gaat voor aandacht, anders "Alles in orde".
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { LIVEGANG, ZONES, begroeting, dagenTot, kopDatum, kopStand, lanceerTekst } from "../src/lib/admin-kop.ts";

const t = (iso: string) => Date.parse(iso);

test("begroeting volgt de Nederlandse klok, niet UTC", () => {
  // 9 december 03:04 UTC is 04:04 in Amsterdam (wintertijd, UTC+1)
  assert.equal(begroeting(t("2026-12-09T03:04:00Z")), "Goedenacht");
  assert.equal(begroeting(t("2026-12-09T05:00:00Z")), "Goedemorgen"); // 06:00
  assert.equal(begroeting(t("2026-12-09T04:59:00Z")), "Goedenacht"); // 05:59
  assert.equal(begroeting(t("2026-12-09T11:00:00Z")), "Goedemiddag"); // 12:00
  assert.equal(begroeting(t("2026-12-09T17:00:00Z")), "Goedenavond"); // 18:00
  assert.equal(begroeting(t("2026-12-09T22:59:00Z")), "Goedenavond"); // 23:59
  assert.equal(begroeting(t("2026-12-09T23:00:00Z")), "Goedenacht"); // 00:00 op 10 december
  // Zomertijd (UTC+2): 04:30 UTC is 06:30
  assert.equal(begroeting(t("2026-07-01T04:30:00Z")), "Goedemorgen");
});

test("datum in de kop met weekdag, in Nederlandse tijd", () => {
  assert.equal(kopDatum(t("2026-12-09T03:04:00Z")), "woensdag 9 december 2026");
  // 23:30 UTC op 9 december is al 10 december in Amsterdam
  assert.equal(kopDatum(t("2026-12-09T23:30:00Z")), "donderdag 10 december 2026");
});

test("dagen tot de livegang tellen kalenderdagen in Amsterdam", () => {
  assert.equal(LIVEGANG, "2027-01-01");
  assert.equal(dagenTot(t("2026-12-09T03:04:00Z")), 23);
  assert.equal(dagenTot(t("2026-12-31T22:59:00Z")), 1); // 23:59 op 31 december
  assert.equal(dagenTot(t("2026-12-31T23:00:00Z")), 0); // middernacht: 1 januari
  assert.equal(dagenTot(t("2027-01-03T12:00:00Z")), -2);
});

test("lanceertekst per fase", () => {
  assert.equal(lanceerTekst(t("2026-12-09T03:04:00Z")), "Nog 23 dagen tot de livegang");
  assert.equal(lanceerTekst(t("2026-12-31T10:00:00Z")), "Morgen gaat de site live");
  assert.equal(lanceerTekst(t("2027-01-01T10:00:00Z")), "Vandaag gaat de site live");
  assert.equal(lanceerTekst(t("2027-01-05T10:00:00Z")), "Live sinds 1 januari 2027");
});

test("stand in de kop: storing gaat voor aandacht, anders alles in orde", () => {
  assert.deepEqual(kopStand(0, 0), { toon: "ok", tekst: "Alles in orde" });
  assert.deepEqual(kopStand(1, 0), { toon: "bad", tekst: "1 storing" });
  assert.deepEqual(kopStand(3, 2), { toon: "bad", tekst: "3 storingen" });
  assert.deepEqual(kopStand(0, 1), { toon: "warn", tekst: "1 aandachtspunt" });
  assert.deepEqual(kopStand(0, 4), { toon: "warn", tekst: "4 aandachtspunten" });
});

test("zeven zones in de vaste volgorde van het sprintplan, met unieke ankers", () => {
  assert.deepEqual(
    ZONES.map((z) => z.titel),
    ["Vandaag te doen", "Gezondheid", "Plekken", "Support", "Groei", "Updates", "Lancering"],
  );
  assert.equal(new Set(ZONES.map((z) => z.id)).size, ZONES.length);
  for (const z of ZONES) assert.match(z.id, /^[a-z]+$/);
});
