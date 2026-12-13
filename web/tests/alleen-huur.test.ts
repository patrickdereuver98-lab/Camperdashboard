// Controle "alleen huurverblijven" (backlog 67c): meldt plekken zonder kampeer- of camperplaats, nooit een gewone
// camping of camperplaats. De teksten zijn nagebouwd op de gevallen uit steekproef ronde 5 en 6.
import { test } from "node:test";
import assert from "node:assert/strict";
import { huurSignaal, alNagelopen, hoortNietOnline, NAGELOPEN } from "../scripts/alleen-huur.mjs";

test("een park met alleen safaritenten en 'no pitches' wordt gemeld, met de zin als bewijs", () => {
  const r = huurSignaal("Een mooie zorgcamping met luxe safaritenten. No pitches for tents or campers. Huisregels safaritenten.");
  assert.equal(r.melden, true);
  assert.match(String(r.bewijs), /no pitches/i);
});

test("lodges en luxe tenten zonder kampeerplaats worden gemeld, ook als 'tent' één keer in de huisregels staat", () => {
  const r = huurSignaal("Lodges en luxe tenten: aankomst vanaf 15:00 uur. Vakantiehuizen en groepsaccommodaties. Het is niet toegestaan een tent te plaatsen bij een accommodatie.");
  assert.equal(r.melden, true);
  assert.equal(r.sterk, 0);
});

test("een camping die kampeerplaatsen naast chalets noemt, wordt niet gemeld", () => {
  const r = huurSignaal("Chalets, lodges en stacaravans te huur. Vanaf 13.00 uur kun je aankomen op je kampeerplaats.");
  assert.equal(r.melden, false);
});

test("'wij reserveren geen camperplaatsen' bij een camperplaats is geen uitsluiting", () => {
  const tekst = "Camperplaats aan de rivier. Wij reserveren geen camperplaatsen. ".repeat(3) + "Onze camperplaatsen hebben stroom.";
  assert.equal(huurSignaal(tekst).melden, false);
});

test("een gewone camperplaats zonder huurwoorden en een lege tekst worden niet gemeld", () => {
  assert.equal(huurSignaal("Camperplaats met 12 plaatsen, € 12 per nacht, vertrek voor 12:00 uur.").melden, false);
  assert.equal(huurSignaal("").melden, false);
  assert.equal(huurSignaal(null).melden, false);
});

test("het bewijs bevat geen e-mailadres of telefoonnummer", () => {
  const r = huurSignaal("Mail info@park.nl of bel 06 12345678. No pitches for tents or campers.");
  assert.equal(r.melden, true);
  assert.ok(!String(r.bewijs).includes("@") && !String(r.bewijs).includes("12345678"));
});

test("ook een e-mailadres op de rand van het bewijsvenster verdwijnt, in beide soorten melding", () => {
  const rand = "Schrijf naar reserveringen@vakantiepark-voorbeeld.nl " + "x".repeat(60) + " ";
  const a = huurSignaal(rand + "No pitches for tents or campers.");
  assert.equal(a.melden, true);
  assert.ok(!/voorbeeld\.nl|@/.test(String(a.bewijs)), String(a.bewijs));
  const b = huurSignaal(rand + "Lodges, chalets en een B&B.");
  assert.equal(b.melden, true);
  assert.ok(!/voorbeeld\.nl|@/.test(String(b.bewijs)), String(b.bewijs));
});

test("de andere uitsluitingen melden; net onder de drempels niet", () => {
  assert.equal(huurSignaal("Wij verhuren uitsluitend onze safaritenten.").melden, true);
  assert.equal(huurSignaal("Er zijn geen plaatsen voor campers.").melden, true);
  assert.equal(huurSignaal("Lodges en chalets.").melden, false); // twee huurwoorden
  assert.equal(huurSignaal("Lodges, chalets en een B&B. Neem je tent of caravan mee.").melden, false); // breed 2
});

test("nagelopen (67d): een camping met kampeerpagina wordt niet meer gemeld, ook met een tijd", () => {
  assert.equal(alNagelopen("erve-raewyck-radewijk", "vast"), true);
  assert.equal(alNagelopen("de-kreitsberg-zeeland", null), true);
});

test("nagelopen (67d): een plek zonder kampeerplaats blijft stil zolang de tijd leeg is, en meldt weer als hij terugkomt", () => {
  assert.equal(alNagelopen("campland-arcen-arcen", null), true);
  assert.equal(alNagelopen("campland-arcen-arcen", undefined), true);
  assert.equal(alNagelopen("campland-arcen-arcen", ""), true);
  assert.equal(alNagelopen("campland-arcen-arcen", "vast"), false);
});

test("nagelopen (67d): een onbekende slug of een naam uit het prototype telt niet als nagelopen", () => {
  assert.equal(alNagelopen("onbekende-plek", null), false);
  assert.equal(alNagelopen("toString", null), false);
  assert.equal(Object.keys(NAGELOPEN).length, 15);
  for (const n of Object.values(NAGELOPEN)) assert.match(n.bron, /^https:\/\//);
});

test("67e: een plek zonder kampeerplaats hoort nooit online, een gewone camping wel", () => {
  assert.equal(hoortNietOnline("de-akker-ommeren", 2026), true);
  assert.equal(hoortNietOnline("vakantiepark-mooi-oavelt-havelte", 2030), true);
  assert.equal(hoortNietOnline("erve-raewyck-radewijk", 2026), false);
  assert.equal(hoortNietOnline("onbekende-plek", 2026), false);
  assert.equal(hoortNietOnline("toString", 2026), false);
});

test("67e: een camping die een jaar dicht is, hoort tot en met dat jaar niet online en daarna weer nagekeken", () => {
  assert.equal(NAGELOPEN["landgoed-wilgenheerd-ulrum"].dicht, 2027);
  assert.equal(hoortNietOnline("landgoed-wilgenheerd-ulrum", 2026), true);
  assert.equal(hoortNietOnline("landgoed-wilgenheerd-ulrum", 2027), true);
  assert.equal(hoortNietOnline("landgoed-wilgenheerd-ulrum", 2028), false);
  // Het blijft een camping: de tekstcontrole meldt hem niet opnieuw.
  assert.equal(alNagelopen("landgoed-wilgenheerd-ulrum", "vast"), true);
});
