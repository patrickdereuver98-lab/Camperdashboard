// Triage-advies (backlog 60): de regels zijn voorzichtig en keuren nooit zelf iets goed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { advies, schoon } from "../scripts/triage-advies.mjs";

test("wissen van een vertrekregel: afwijzen als de tekst een vertrektijd noemt", () => {
  const r = advies({ field: "departure", nieuw: null, oud: "vast", quote: null, tekst: "Aankomst na 14.00 uur. Uitchecken kan tot uiterlijk 11:00 uur." });
  assert.equal(r.advies, "afwijzen");
  assert.match(String(r.bewijs), /11:00/);
});

test("wissen: een tijd in een zin over een midweek is geen bewijs voor de kampeertijd", () => {
  const r = advies({ field: "departure", nieuw: null, oud: "vast", quote: null, tekst: "Een midweek: aankomst maandag en vertrek op vrijdag om 10.00 uur." });
  assert.equal(r.advies, "nakijken");
});

test("wissen zonder bewijs in de tekst blijft nakijken, nooit goedkeuren", () => {
  const r = advies({ field: "departure", nieuw: null, oud: "vast", quote: null, tekst: "Welkom op onze camping." });
  assert.equal(r.advies, "nakijken");
  assert.equal(advies({ field: "price_eur", nieuw: null, oud: 15, quote: null, tekst: "" }).advies, "nakijken");
});

test("een nieuw bedrag: goedkeuren na blik als het bij een kampeerwoord staat, nakijken bij verhuur", () => {
  assert.equal(advies({ field: "price_eur", nieuw: 23, oud: 20, quote: null, tekst: "Een camperplaats boek je vanaf € 23 per nacht." }).advies, "goedkeuren na blik");
  assert.equal(advies({ field: "price_eur", nieuw: 57, oud: 23, quote: null, tekst: "Retro caravan te huur, camper vanaf 57 euro per nacht." }).advies, "nakijken");
  assert.equal(advies({ field: "price_eur", nieuw: 9, oud: 7, quote: null, tekst: "Alles kost € 15 per nacht." }).advies, "nakijken");
});

test("een citaat dat letterlijk in de tekst staat: goedkeuren na blik; een citaat van elders: nakijken", () => {
  assert.equal(advies({ field: "dogs", nieuw: true, oud: null, quote: "Honden zijn welkom", tekst: "Honden zijn welkom op de camping." }).advies, "goedkeuren na blik");
  assert.equal(advies({ field: "dogs", nieuw: true, oud: null, quote: "Dogs allowed", tekst: "Honden zijn welkom." }).advies, "nakijken");
});

test("schoon haalt e-mailadressen en telefoonnummers uit het bewijs", () => {
  const s = schoon("Mail ons: info@camping.nl of bel +31 6 12345678.");
  assert.ok(!s.includes("@") && !s.includes("12345678"));
});

test("het advies is een gewone functie zonder tijd of netwerk: dezelfde invoer geeft hetzelfde advies", () => {
  const v = { field: "departure", nieuw: null, oud: "vast", quote: null, tekst: "Uitchecken kan tot 11:00 uur." };
  assert.deepEqual(advies(v), advies(v));
});

test("bewijs bevat geen e-mailadres of telefoonnummer", () => {
  const r = advies({ field: "departure", nieuw: null, oud: "vast", quote: null, tekst: "Mail info@camping.nl of bel 0612345678. Uitchecken tot 11:00 uur." });
  assert.doesNotMatch(String(r.bewijs), /@|0612345678/);
});
