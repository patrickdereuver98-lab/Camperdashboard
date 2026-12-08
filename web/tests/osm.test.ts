import { strict as assert } from "node:assert";
import { test } from "node:test";
import { isMotorhomePlace, mapOsm, mapPoint, osmBool, placeName, placesQuery } from "../supabase/functions/pipeline/osm.ts";

const el = (tags: Record<string, string>, extra: Record<string, unknown> = {}) => ({ type: "node", id: 1, lat: 52.1, lon: 5.1, tags, ...extra });

// ── Toelating ────────────────────────────────────────────────────────────────

test("toegelaten: caravan_site, motorhome=yes/designated en campings die campers niet uitsluiten (besluit B2)", () => {
  assert.equal(isMotorhomePlace({ tourism: "caravan_site" }), true);
  assert.equal(isMotorhomePlace({ amenity: "parking", motorhome: "yes" }), true);
  assert.equal(isMotorhomePlace({ tourism: "camp_site", motorhome: "designated" }), true);
  assert.equal(isMotorhomePlace({ tourism: "camp_site", motorhome: "Yes;fee" }), true);
  assert.equal(isMotorhomePlace({ tourism: "camp_site" }), true);
  assert.notEqual(mapOsm(el({ tourism: "camp_site", name: "De Wei" })), null);
});

test("geweigerd: motorhome=no, alleen tenten, gewone parkeerplaats", () => {
  assert.equal(isMotorhomePlace({ tourism: "camp_site", motorhome: "no" }), false);
  assert.equal(isMotorhomePlace({ tourism: "camp_site", tents: "only" }), false);
  assert.equal(isMotorhomePlace({ amenity: "parking" }), false);
  assert.equal(isMotorhomePlace({ amenity: "parking", motorhome: "unknown" }), false);
});

test("Overpass-query vraagt caravan_site, campings zonder uitsluiting en motorhome=yes|designated op", () => {
  const q = placesQuery("NL-UT");
  assert.match(q, /\["tourism"="caravan_site"\]/);
  assert.match(q, /\["tourism"="camp_site"\]\["motorhome"!="no"\]\["tents"!="only"\]/);
  assert.match(q, /\["motorhome"~"\^\(yes\|designated\)\$",i\]/);
});

test("geweigerd: privé, buiten gebruik, buiten Nederland, zonder coördinaten", () => {
  assert.equal(mapOsm(el({ tourism: "caravan_site", access: "private" })), null);
  assert.equal(mapOsm(el({ tourism: "caravan_site", access: "no" })), null);
  assert.equal(mapOsm(el({ tourism: "caravan_site", disused: "yes" })), null);
  assert.equal(mapOsm(el({ "disused:tourism": "caravan_site" })), null);
  assert.equal(mapOsm(el({ tourism: "caravan_site" }, { lat: 48.8, lon: 2.3 })), null);
  assert.equal(mapOsm({ type: "way", id: 2, tags: { tourism: "caravan_site" } }), null);
});

test("way/relation gebruikt het middelpunt", () => {
  const row = mapOsm({ type: "way", id: 9, center: { lat: 52.3, lon: 4.9 }, tags: { tourism: "caravan_site", name: "Haven" } });
  assert.equal(row?.lat, 52.3);
  assert.equal(row?.lng, 4.9);
  assert.equal(row?.osm_type, "way");
});

// ── Naam ─────────────────────────────────────────────────────────────────────

test("naam: name:nl gaat voor name, daarna official_name, alt_name, short_name, brand", () => {
  assert.equal(placeName({ name: "Stellplatz am See", "name:nl": "Camperplaats aan het meer" }), "Camperplaats aan het meer");
  assert.equal(placeName({ official_name: "Jachthaven De Kreupel" }), "Jachthaven De Kreupel");
  assert.equal(placeName({ alt_name: "Boerderij Ons Genoegen" }), "Boerderij Ons Genoegen");
  assert.equal(placeName({ brand: "Camperpark Nederland" }), "Camperpark Nederland");
});

test("naam: nietszeggende of lege namen tellen als ontbrekend (fallback in de database)", () => {
  for (const name of ["Camperplaats", "camperplaatsen", "P", "P3", "Parking", "Stellplatz", "Wohnmobilstellplatz", "yes", "  ", "-", "x"]) {
    assert.equal(placeName({ name }), undefined, name);
  }
  assert.equal(placeName({ name: "Camperplaats", alt_name: "De Groene Weide" }), "De Groene Weide");
  const row = mapOsm(el({ tourism: "caravan_site", name: "Camperplaats" }));
  assert.ok(row);
  assert.equal("name" in row, false);
});

test("naam: witruimte wordt opgeschoond", () => {
  assert.equal(placeName({ name: "  De   Kleine  Wielen " }), "De Kleine Wielen");
});

// ── Booleans ─────────────────────────────────────────────────────────────────

test("osmBool: alleen bekende waarden, de rest is onbekend", () => {
  for (const v of ["yes", "YES", " yes ", "designated", "customers", "permissive", "limited", "seasonal", "yes;fee"]) assert.equal(osmBool(v), true, v);
  for (const v of ["no", "No", "false", "0", "none", "private", "no;yes"]) assert.equal(osmBool(v), false, v);
  for (const v of [undefined, "", "unknown", "?", "maybe", "hot", "wlan", "leashed", "free"]) assert.equal(osmBool(v), undefined, String(v));
});

test("osmBool per tag: douche, internet, honden, stroom, reserveren, kosten", () => {
  assert.equal(osmBool("hot", "shower"), true);
  assert.equal(osmBool("no", "shower"), false);
  assert.equal(osmBool("wlan", "internet"), true);
  assert.equal(osmBool("unknown", "internet"), undefined);
  assert.equal(osmBool("leashed", "dog"), true);
  assert.equal(osmBool("CEE 16A", "power"), true);
  assert.equal(osmBool("ja hoor", "power"), undefined);
  assert.equal(osmBool("cee_blue", "power"), true);
  assert.equal(osmBool("required", "reservation"), true);
  assert.equal(osmBool("members_only", "reservation"), undefined);
  assert.equal(osmBool("free", "fee"), false);
  assert.equal(osmBool("donation", "fee"), undefined);
});

test("mapOsm: booleans zijn altijd echte true/false of afwezig", () => {
  const row = mapOsm(
    el({
      tourism: "caravan_site",
      name: "De Haven",
      power_supply: "yes",
      drinking_water: "no",
      sanitary_dump_station: "customers",
      toilets: "unknown",
      shower: "hot",
      internet_access: "unknown",
      dog: "leashed",
      reservation: "members_only",
    }),
  )!;
  assert.equal(row.power, true);
  assert.equal(row.water, false);
  assert.equal(row.dump_station, true);
  assert.equal("toilet" in row, false);
  assert.equal(row.shower, true);
  assert.equal("wifi" in row, false, "internet_access=unknown is geen wifi");
  assert.equal(row.dogs, true);
  assert.equal("reservation" in row, false, "onbekende reservering is niet 'nee'");
  for (const k of ["power", "water", "dump_station", "toilet", "shower", "wifi", "dogs", "reservation", "open_all_year"]) {
    if (k in row) assert.equal(typeof row[k], "boolean", k);
  }
});

test("mapOsm: tweede tag als de eerste onbekend is (electricity na power_supply)", () => {
  const row = mapOsm(el({ tourism: "caravan_site", power_supply: "unknown", electricity: "yes" }))!;
  assert.equal(row.power, true);
});

test("mapOsm: fee=no zonder charge is prijs onbekend, geen 0 (review nov. 2026, DATA-10)", () => {
  assert.equal(mapOsm(el({ tourism: "caravan_site", fee: "no" }))!.price_eur, undefined);
  assert.equal(mapOsm(el({ tourism: "caravan_site", fee: "no", charge: "gratis" }))!.price_eur, 0);
  assert.equal("price_eur" in mapOsm(el({ tourism: "caravan_site", fee: "yes" }))!, false);
  assert.equal(mapOsm(el({ tourism: "caravan_site", fee: "yes", charge: "12.50 EUR" }))!.price_eur, 12.5);
});

test("check_out na 14:00 is een openingstijd, geen vertrektijd (datareview 18 oktober)", () => {
  const a = mapOsm(el({ tourism: "caravan_site", check_out: "11:00" })) as Record<string, unknown>;
  assert.equal(a.departure, "vast");
  assert.equal(a.checkout_until, "11:00");
  const b = mapOsm(el({ tourism: "caravan_site", check_out: "22:00" })) as Record<string, unknown>;
  assert.equal(b.departure, undefined);
  assert.equal(b.checkout_until, undefined);
});

test("beheerder (operator) gaat mee als contact", () => {
  const a = mapOsm(el({ tourism: "caravan_site", operator: " Gemeente Leek " })) as Record<string, unknown>;
  assert.equal(a.operator, "Gemeente Leek");
  assert.equal((mapOsm(el({ tourism: "caravan_site" })) as Record<string, unknown>).operator, undefined);
});

// Dataplan november 2026, spoor 2.1 tot en met 2.3
test("OSM: hoogte, gewicht, betaalwijze, controledatum en ruwe tags", () => {
  const r = mapOsm({
    type: "node", id: 1, lat: 52.1, lon: 5.1,
    tags: { tourism: "caravan_site", name: "Camperplaats Test", maxheight: "3,5 m", maxweight: "7.5 t", "payment:coins": "yes",
      "payment:debit_cards": "yes", "payment:credit_cards": "no", "payment:app:easypark": "yes", check_date: "2025-06-01" },
  })!;
  assert.equal(r.max_height_m, 3.5);
  assert.equal(r.max_weight_t, 7.5);
  assert.deepEqual(r.payment, ["app", "contant", "pin"]);
  assert.equal(r._check_date, "2025-06-01");
  assert.equal((r._tags as Record<string, string>).maxheight, "3,5 m");
  const leeg = mapOsm({ type: "node", id: 2, lat: 52.1, lon: 5.1, tags: { tourism: "caravan_site", maxheight: "default", maxweight: "veel" } })!;
  assert.equal(leeg.max_height_m, undefined);
  assert.equal(leeg.max_weight_t, undefined);
  assert.equal(leeg.payment, undefined);
});

test("OSM: los- en waterpunten als eigen punt, privé telt niet", () => {
  const p = mapPoint({ type: "node", id: 9, lat: 52.2, lon: 5.2, tags: { amenity: "sanitary_dump_station", water_point: "yes", fee: "no", name: "Loospunt Haven" } })!;
  assert.equal(p.type, "dump");
  assert.equal(p.water, true);
  assert.equal(p.fee, false);
  assert.equal(p.name, "Loospunt Haven");
  assert.equal(mapPoint({ type: "node", id: 10, lat: 52.2, lon: 5.2, tags: { amenity: "water_point", access: "private" } }), null);
  assert.equal(mapPoint({ type: "node", id: 11, lat: 48, lon: 5.2, tags: { amenity: "water_point" } }), null);
});

test("OSM: een tijd met onmogelijke minuten wordt niet overgenomen", () => {
  const r = mapOsm({ type: "node", id: 3, lat: 52.1, lon: 5.1, tags: { tourism: "caravan_site", check_out: "10:75", check_in: "13:99" } })!;
  assert.equal(r.checkout_until, undefined);
  assert.equal(r.checkin_from, undefined);
});

test("soort: een camp_site die zich camperplaats of camperpark noemt is een camperplaats (plan 3 december 2026)", () => {
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Camperplaats Erfdijk" }))?.kind, "camperplaats");
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Camperpark Amsterdam" }))?.kind, "camperplaats");
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Camping De Wei" }))?.kind, "camping");
  // Boerderij en jachthaven gaan voor
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Camperplaats Hoeve Zonneveld" }))?.kind, "boerderij");
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Jachthaven De Kreek camperplaatsen" }))?.kind, "jachthaven");
});

test("soort: een gemengde naam met camperplaats telt als camperplaats (bewuste keuze, review 3 december 2026)", () => {
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Camping en Camperplaats 't Eyveld" }))?.kind, "camperplaats");
  assert.equal(mapOsm(el({ tourism: "camp_site", name: "Wohnmobilstellplatz am Deich" }))?.kind, "camperplaats");
});
