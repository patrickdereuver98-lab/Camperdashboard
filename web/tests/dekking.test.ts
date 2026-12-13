// Dekking per reden (backlog 84): elke plek zonder vertrekregel of prijs krijgt één hoofdreden. De teksten zijn
// nagebouwd op plekken uit de steekproef van 13 december 2026. Het script wijzigt niets; deze tests dekken de indeling.
import { test } from "node:test";
import assert from "node:assert/strict";
import { reden, bedragen, opbouw, paginas, telPerReden, steekproef, domein, REDENEN } from "../scripts/dekking.mjs";

const basis = { slug: "test-plek", website: "https://camping.example.nl", departure: null, ai: null, afgewezen: [], inbox: [], afgewezen_inbox: [] };
const tweePaginas = (t: string) => `### https://camping.example.nl/\nWelkom op onze camping.\n### https://camping.example.nl/info\n${t}`;

test("zonder website: geen_website, ook bij lege tekst", () => {
  assert.equal(reden("vertrek", { ...basis, website: null, tekst: null }).reden, "geen_website");
  assert.equal(reden("prijs", { ...basis, website: "  ", tekst: "x" }).reden, "geen_website");
});

test("website zonder bewaarde tekst: niet_te_lezen", () => {
  assert.equal(reden("vertrek", { ...basis, tekst: null }).reden, "niet_te_lezen");
});

test("een wachtend voorstel gaat voor op wat de tekst zegt", () => {
  const p = { ...basis, tekst: tweePaginas("Vertrek voor 11.00 uur."), inbox: ["checkout_until"] };
  assert.equal(reden("vertrek", p).reden, "in_inbox");
  assert.equal(reden("prijs", { ...p, inbox: ["price_eur"] }).reden, "in_inbox");
});

test("een afgewezen voorstel met waarde: eerder_afgewezen; een afgewezen wis-voorstel telt niet (dat zit niet in de lijst)", () => {
  const p = { ...basis, tekst: tweePaginas("Kampeerplaats € 24,50 per nacht."), afgewezen_inbox: ["price_eur"] };
  assert.equal(reden("prijs", p).reden, "eerder_afgewezen");
  assert.equal(reden("vertrek", p).reden, "zegt_niets");
});

test("de AI-lezer vond een regel of prijs, maar het citaat werd afgewezen: ai_vond_het met de reden als bewijs", () => {
  const v = reden("vertrek", { ...basis, tekst: tweePaginas("Wij zijn het hele jaar open."), ai: { vertrekregel: "vast", vertrektijd: "11:00" }, afgewezen: ["vertrek: citaat niet letterlijk in de tekst"] });
  assert.equal(v.reden, "ai_vond_het");
  assert.match(String(v.bewijs), /vast 11:00, afgewezen \(vertrek: citaat niet letterlijk/);
  const p = reden("prijs", { ...basis, tekst: tweePaginas("Welkom."), ai: { nachtprijs: 19.5 }, afgewezen: ["prijs: bedrag staat niet in het citaat"] });
  assert.equal(p.reden, "ai_vond_het");
  assert.match(String(p.bewijs), /€ 19.5/);
  // "onbekend" is geen vondst
  assert.equal(reden("vertrek", { ...basis, tekst: tweePaginas("Welkom."), ai: { vertrekregel: "onbekend" } }).reden, "zegt_niets");
});

test("vertrek: een vertrekzin met tijd is mogelijk_in_tekst; route, bezoekers en annuleren niet", () => {
  const ja = reden("vertrek", { ...basis, tekst: tweePaginas("Aankomst vanaf 14.00 uur en vertrek tot 11.00 uur. Vroege aankomst € 7,50.") });
  assert.equal(ja.reden, "mogelijk_in_tekst");
  assert.match(String(ja.bewijs), /vertrek tot 11\.00/);
  for (const t of [
    "Voor uw gemak adviseren wij de aanrij- en vertrekroute vanuit het westen, 12.30 kilometer.",
    "Bezoekers worden geacht voor 23.00 uur te vertrekken in verband met de rust.",
    "Wijzigingen kunnen tot 2 werkdagen voor vertrek uiterlijk 12.00 uur kosteloos.",
  ]) assert.equal(reden("vertrek", { ...basis, tekst: tweePaginas(t) }).reden, "zegt_niets", t);
});

test("een adres in een kopregel (### .../huisregels) telt niet als verwijzing naar een reglement", () => {
  const t = "### https://camping.example.nl/huisregels\nHonden aan de lijn.\n### https://camping.example.nl/\nWelkom.";
  assert.equal(reden("vertrek", { ...basis, tekst: t }).reden, "zegt_niets");
  const pdf = tweePaginas("Wil je onze tarieven bekijken? Download dan hieronder de tarievenlijst in PDF-formaat.");
  assert.equal(reden("vertrek", { ...basis, tekst: pdf }).reden, "pdf_of_boeking");
});

test("prijs: een nachtprijs voor de plaats is mogelijk_in_tekst, een toeslag of huurprijs is andere_bedragen", () => {
  assert.equal(reden("prijs", { ...basis, tekst: tweePaginas("Royale campingplaats met stroomaansluiting 6 ampère / € 34,95") }).reden, "mogelijk_in_tekst");
  assert.equal(reden("prijs", { ...basis, tekst: tweePaginas("€ 37,50 per nacht") }).reden, "mogelijk_in_tekst");
  for (const t of ["Extra bijzet tent / €2,50 per dag", "Tiny houses en safaritenten: vanaf €270", "Toeristenbelasting: €1,30 p.p.p.n."]) {
    assert.equal(reden("prijs", { ...basis, tekst: tweePaginas(t) }).reden, "andere_bedragen", t);
  }
});

test("prijs: alleen een boekingsmodule zonder bedrag is pdf_of_boeking", () => {
  assert.equal(reden("prijs", { ...basis, tekst: tweePaginas("Bekijk de beschikbaarheid en boek direct je kampeerplaats.") }).reden, "pdf_of_boeking");
});

test("één gelezen pagina zonder treffer is weinig_gelezen, meer pagina's zegt_niets", () => {
  assert.equal(reden("vertrek", { ...basis, tekst: "### https://camping.example.nl/\nWelkom." }).reden, "weinig_gelezen");
  assert.equal(reden("vertrek", { ...basis, tekst: tweePaginas("Honden zijn welkom.") }).reden, "zegt_niets");
  assert.equal(paginas(null), 0);
  assert.equal(paginas("tekst zonder kopregel"), 1);
});

test("geen e-mailadres of telefoonnummer in het bewijs, ook niet op de rand van het venster", () => {
  const vulling = "x".repeat(45);
  for (const t of [
    `Mail ons via jan.devries@camping-voorbeeld.nl ${vulling} Vertrek voor 11.00 uur.`,
    `Vertrek voor 11.00 uur. ${"y".repeat(50)} bel 0612345678 voor vragen`,
  ]) {
    const r = reden("vertrek", { ...basis, tekst: tweePaginas(t) });
    assert.equal(r.reden, "mogelijk_in_tekst");
    assert.doesNotMatch(String(r.bewijs), /@|devries|camping-vo|0612|345678/, String(r.bewijs));
  }
  // Iets anders dan een tijd van de AI-lezer komt niet in het bewijs
  const ai = reden("vertrek", { ...basis, tekst: tweePaginas("Welkom."), ai: { vertrekregel: "vast", vertrektijd: "bel 0612345678" } });
  assert.doesNotMatch(String(ai.bewijs), /0612/);
});

test("alleen huurverblijven gaat voor op de rest; een nagelopen camping niet", () => {
  const huur = "Lodges, chalets en safaritenten. No pitches for tents or campers. Vertrek voor 10.00 uur.";
  assert.equal(reden("vertrek", { ...basis, tekst: tweePaginas(huur) }).reden, "alleen_huur");
  assert.equal(reden("vertrek", { ...basis, slug: "de-tureluur-bladel", tekst: tweePaginas(huur) }).reden, "mogelijk_in_tekst");
});

test("een getal zonder euroteken (ampère, jaartal) maakt van een toeslag geen nachtprijs", () => {
  assert.equal(reden("prijs", { ...basis, tekst: tweePaginas("Camperplaats stroom 16 ampère € 2,50") }).reden, "andere_bedragen");
  assert.equal(reden("prijs", { ...basis, tekst: tweePaginas("Kampeerplaats met stroom, nummer 2027: € 2,50") }).reden, "andere_bedragen");
});

test("bedragen kiest eerst een nachtprijs, anders het eerste andere bedrag", () => {
  assert.deepEqual(bedragen("Hond € 2,00\nKampeerplaats € 24,50 per nacht"), { nacht: "Kampeerplaats € 24,50 per nacht", ander: "Hond € 2,00" });
  assert.deepEqual(bedragen("Geen bedragen hier"), { nacht: null, ander: null });
});

test("opbouw: een bedrag voor de plaats plus een bedrag per persoon", () => {
  assert.equal(opbouw("Plaats € 3.80 p.n.\nVolwassene € 4,50 p.p.p.n."), true);
  assert.equal(opbouw("Camperplaats € 15,00 per nacht inclusief 2 personen"), false);
  assert.equal(opbouw(null), false);
});

test("telling en steekproef: elke reden staat erin, de steekproef is herhaalbaar en hoogstens n groot", () => {
  const t = telPerReden([{ reden: "geen_website" }, { reden: "geen_website" }, { reden: "zegt_niets" }]);
  assert.equal(Object.keys(t).length, REDENEN.length);
  assert.equal(t.geen_website, 2);
  assert.equal(t.in_inbox, 0);
  const rijen = Array.from({ length: 30 }, (_, i) => ({ slug: `plek-${i}` }));
  const a = steekproef(rijen, 10);
  assert.equal(a.length, 10);
  assert.deepEqual(a, steekproef([...rijen].reverse(), 10));
});

test("domein: zonder schema en www, zonder pad", () => {
  assert.equal(domein("https://www.Camping.example.nl/tarieven?x=1"), "camping.example.nl");
  assert.equal(domein(null), "");
});
