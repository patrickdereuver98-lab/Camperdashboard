// Taak 19 (B1): telling vóór en na een herlees-portie. Veilige SQL, telling per kernfeit en de lat van 3%.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { STOP_VOORSTELLEN, VELDEN, perPlek, telling, tellingSql, uitkomst, verslag } from "../scripts/herlees-telling.mjs";

const leeg = Object.fromEntries(VELDEN.map((f) => [f, null]));
const rij = (o: Record<string, unknown>) => ({
  place_id: "p",
  reason: "kernfeit",
  status_voor: "published",
  status_na: "published",
  voor: { ...leeg },
  na: { ...leeg },
  gelezen: true,
  fout: null,
  voorstel_wissen: [],
  voorstel_wijzigen: [],
  ...o,
});

test("tellingSql: alleen een tabel private.herlees_jjjjmmdd, geen contactvelden", () => {
  const sql = tellingSql("private.herlees_20261209");
  assert.match(sql, /from private\.herlees_20261209 b/);
  assert.match(sql, /'departure', to_jsonb\(b\.departure\)/);
  assert.match(sql, /u\.created_at >= b\.snap_at/);
  assert.match(sql, /u\.status <> 'rejected'/);
  assert.match(sql, /as wis_vooraf/);
  assert.match(sql, /count\(\*\)::int from public\.updates_queue u[\s\S]*as voorstellen/);
  assert.match(sql, /p\.slug/);
  assert.match(sql, /as bron/);
  assert.ok(sql.includes(String.raw`'^([a-z]+://)?(www\.)?([^/:?#]+).*$', '\3'`), "schema optioneel, domein zonder www");
  assert.doesNotMatch(sql, /email|phone/);
  assert.throws(() => tellingSql("public.places"), /Ongeldige tabel/);
  assert.throws(() => tellingSql("private.herlees_20261209; drop table x"), /Ongeldige tabel/);
  assert.throws(() => tellingSql(""), /Ongeldige tabel/);
});

test("telling: gevuld, gewijzigd, gewist en voorstellen per veld; open telt niet in de noemer", () => {
  const t = telling([
    rij({ place_id: "a", na: { ...leeg, departure: "vast", checkout_until: "12:00" } }),
    rij({ place_id: "b", voor: { ...leeg, price_eur: 20 }, na: { ...leeg, price_eur: 22 } }),
    rij({ place_id: "c", voor: { ...leeg, checkout_until: "11:00" }, na: { ...leeg } }),
    rij({ place_id: "d", voor: { ...leeg, price_eur: 15 }, na: { ...leeg, price_eur: 15 }, voorstel_wissen: ["price_eur"] }),
    rij({ place_id: "e", gelezen: false, voor: { ...leeg, price_eur: 9 }, na: { ...leeg } }),
    rij({ place_id: "f", fout: "geblokkeerd: 403", status_voor: "concept", status_na: "concept" }),
    rij({ place_id: "g", wis_vooraf: ["departure"] }),
  ]);
  assert.equal(t.totaal, 7);
  assert.equal(t.gepubliceerd_voor, 6);
  assert.equal(t.gelezen, 6);
  assert.equal(t.gelezen_zonder_fout, 5, "f is met een fout afgesloten en telt niet in de noemer");
  assert.equal(t.met_open_wisvoorstel_vooraf, 1);
  assert.equal(t.open, 1);
  assert.equal(t.gelezen_met_fout, 1);
  assert.equal(t.per_veld.departure.gevuld, 1);
  assert.equal(t.per_veld.checkout_until.gevuld, 1);
  assert.equal(t.per_veld.checkout_until.gewist, 1);
  assert.equal(t.per_veld.price_eur.gewijzigd, 1);
  assert.equal(t.per_veld.price_eur.gewist, 0, "e is niet gelezen en telt niet");
  assert.equal(t.per_veld.price_eur.voorstel_wissen, 1);
  assert.equal(t.nieuwe_vertrekregel, 1);
  assert.equal(t.met_nieuw_kernfeit, 1);
  assert.equal(t.met_gewist_kernfeit, 2, "c (gewist) en d (voorstel om te wissen)");
  assert.equal(t.aandeel_gewist, 2 / 5);
  // Een fout gelezen plek drukt het aandeel niet
  assert.equal(telling([rij({ fout: "time-out" })]).aandeel_gewist, null);
  assert.equal(t.binnen_lat, false);
});

test("telling: lat van 3% en statuswissels", () => {
  const rijen = Array.from({ length: 34 }, (_, i) => rij({ place_id: `p${i}` }));
  rijen[0] = rij({ place_id: "x", voor: { ...leeg, season: "apr-okt" }, na: { ...leeg } });
  rijen[1] = rij({ place_id: "y", status_voor: "concept", status_na: "published", na: { ...leeg, departure: "vrij_per24" } });
  rijen[2] = rij({ place_id: "z", status_na: "concept" });
  const t = telling(rijen);
  assert.equal(t.met_gewist_kernfeit, 1);
  assert.equal(t.binnen_lat, true, "1 van 34 is 2,9%");
  // Gewiste toeslagen staan in de tabel maar tellen niet voor de lat
  const toeslag = telling([rij({ voor: { ...leeg, price_extras: [{ label: "stroom" }] }, na: { ...leeg } })]);
  assert.equal(toeslag.per_veld.price_extras.gewist, 1);
  assert.equal(toeslag.met_gewist_kernfeit, 0);
  assert.equal(t.concept_naar_gepubliceerd, 1);
  assert.equal(t.gepubliceerd_naar_concept, 1);
  assert.deepEqual(t.uit_publicatie, ["z"]);
  assert.equal(telling([]).binnen_lat, null);
  assert.equal(telling([rij({ gelezen: false })]).aandeel_gewist, null);
});

test("verslag: leesbare samenvatting met tabel per veld", () => {
  const tekst = verslag(telling([rij({ place_id: "a", na: { ...leeg, price_eur: 18 } }), rij({ place_id: "b", status_na: "concept" })]));
  assert.match(tekst, /gelezen 2, nog open 0, gelezen met fout 0, zonder fout 2/);
  assert.match(tekst, /Bovengrens: nog 0 gelezen plekken/);
  assert.match(tekst, /nieuwe prijs 1/);
  assert.match(tekst, /lat 3%: gehaald/);
  assert.match(tekst, /\| `price_eur` \| 1 \| 0 \| 0 \| 0 \| 0 \|/);
  assert.match(tekst, /Uit de publicatie gevallen: b/);
  assert.match(verslag(telling([])), /nog niets gelezen/);
});

test("uitkomst: per plek in gewone woorden", () => {
  assert.equal(uitkomst(rij({ gelezen: false })), "nog niet gelezen");
  assert.equal(uitkomst(rij({ fout: "Startpagina niet te lezen" })), "fout: Startpagina niet te lezen");
  assert.equal(uitkomst(rij({})), "gelezen, geen nieuw kernfeit");
  assert.equal(
    uitkomst(rij({ voor: { ...leeg, price_eur: 20, season: "apr-okt" }, na: { ...leeg, departure: "vast", price_eur: 22 } })),
    "vertrekregel erbij (vast); prijs 20 → 22; seizoen gewist (was apr-okt)",
  );
  assert.equal(
    uitkomst(rij({ voorstel_wissen: ["price_eur", "price_extras"], voorstel_wijzigen: ["departure"], status_na: "concept" })),
    "voorstel wissen: prijs; voorstel wijzigen: vertrekregel; published → concept",
  );
  assert.equal(uitkomst(rij({ voor: { ...leeg, price_extras: [{ label: "Hond" }] } })), "toeslagen anders");
});

test("perPlek: tabel met bron, wijzigingen eerst, | in een cel ontsnapt", () => {
  const tabel = perPlek([
    rij({ place_id: "1", slug: "zz-open", bron: "a.nl", gelezen: false }),
    rij({ place_id: "2", slug: "bb-niets", bron: "b.nl" }),
    rij({ place_id: "3", slug: "cc-nieuw", bron: "c.nl", na: { ...leeg, price_eur: 18 } }),
    rij({ place_id: "4", slug: "aa-fout", bron: "", fout: "403 | geblokkeerd" }),
  ]).split("\n");
  assert.equal(tabel[0], "| Plek | Bron | Uitkomst |");
  assert.equal(tabel[2], "| `cc-nieuw` | c.nl | prijs erbij (18) |");
  assert.equal(tabel[3], "| `bb-niets` | b.nl | gelezen, geen nieuw kernfeit |");
  assert.equal(tabel[4], "| `aa-fout` | – | fout: 403 \\| geblokkeerd |");
  assert.equal(tabel[5], "| `zz-open` | a.nl | nog niet gelezen |");
  const lang = perPlek([rij({ slug: "x", fout: `a\\b \`c\` ${"z".repeat(200)}` })]).split("\n")[2];
  assert.match(lang, /fout: a\\\\b 'c' z+…/);
  assert.ok(lang.length < 200);
});

test("telling: nieuwe voorstellen in de inbox en de stopgrens van backlog 66", () => {
  const open = telling([rij({ place_id: "a", voorstellen: 40 }), rij({ place_id: "b", gelezen: false, voorstellen: 20 })]);
  assert.equal(open.nieuwe_voorstellen, 60, "ook een plek die nog open staat telt mee");
  assert.equal(open.volgende_portie, null, "nog niet uitgelezen: geen oordeel");
  assert.match(verslag(open), /portie nog niet uitgelezen/);
  const onder = telling([rij({ place_id: "a", voorstellen: 40 }), rij({ place_id: "b", voorstellen: 20 })]);
  assert.equal(onder.volgende_portie, true, "precies 60 is niet meer dan 60");
  const boven = telling([rij({ voorstellen: STOP_VOORSTELLEN + 1 })]);
  assert.equal(boven.volgende_portie, false);
  assert.match(verslag(boven), /Nieuwe voorstellen in de Triage Inbox voor de plekken van deze portie .*: 61; grens 60 .*geen volgende portie/);
  assert.equal(telling([rij({})]).nieuwe_voorstellen, 0, "zonder kolom (oude uitvoer) telt 0");
});
