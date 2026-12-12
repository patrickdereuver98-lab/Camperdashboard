// Backlog 82: staat de bronzin van de oude vertrekregel nog in de gelezen pagina's? Zo niet, dan geen wis-voorstel.
// Gevallen uit herlees-portie 4 (docs/data/herlees-portie-4-2026-12-12.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { citaatStukken, normaal, vertrekzinGelezen } from "../supabase/functions/pipeline/vertrekzin.ts";

test("normaal: kleine letters, leestekens en tags weg", () => {
  assert.equal(normaal("Vertrek: vóór 11.00 uur!"), "vertrek vóór 11 00 uur");
  assert.equal(normaal("  ‘s ochtends | 10:00  "), "s ochtends 10 00");
});

test("De Karnemelkplaats: de startpagina zonder de zin is geen bewijs (false)", () => {
  const note = "Vertrektijd camping voor 11 uur · Aankomsttijd camping vanaf 13 uur";
  const start = "<html><body><h1>De Karnemelkplaats</h1><p>Welkom op onze boerderijcamping in Schagen.</p><p>Camperplaatsen met stroom.</p></body></html>";
  assert.equal(vertrekzinGelezen(note, [start]), false);
  // Leest de lezer ook de pagina met de zin, dan wel (dan blijft het wis-voorstel zoals voorheen)
  const info = "<div><h2>Praktisch</h2><ul><li>Vertrektijd camping voor 11 uur</li><li>Aankomsttijd camping vanaf 13 uur</li></ul></div>";
  assert.equal(vertrekzinGelezen(note, [start, info]), true);
});

test("één citaat van de notitie volstaat: dan is de pagina gelezen", () => {
  const note = "Vertrektijd camping voor 11 uur · Aankomsttijd camping vanaf 13 uur";
  assert.equal(vertrekzinGelezen(note, ["<p>Aankomsttijd camping vanaf 13 uur.</p>"]), true);
});

test("De Kiekduun: zin staat er nog (tussen de regels voor de chalets), dus wel gelezen", () => {
  const note = "Aankomst vanaf 14.00 uur, vertrek voor 10.00 uur";
  const page = "<h3>Chalets</h3><p>Aankomst vanaf 14.00 uur,<br> vertrek voor 10.00 uur</p>";
  assert.equal(vertrekzinGelezen(note, [page]), true);
});

test("tekens en opmaak tellen niet: entiteiten, tabelcellen en hoofdletters", () => {
  const note = "Op de dag van vertrek dient u uiterlijk om 10.00 uur uit te checken";
  const page = "<table><tr><td>Op de dag van vertrek dient u</td><td>uiterlijk om 10.00&nbsp;uur uit te checken</td></tr></table>";
  assert.equal(vertrekzinGelezen(note, [page]), true);
  assert.equal(vertrekzinGelezen(note.toUpperCase(), [page]), true);
});

test("een woord dat er toevallig in zit telt niet: hele woorden", () => {
  const note = "Vertrek voor 11 uur graag";
  assert.equal(vertrekzinGelezen(note, ["<p>Vertrek voor 11 uurgraag</p>"]), false);
});

test("afgekapt citaat (…): het halve woord aan de rand telt niet mee", () => {
  const note = "… G uw plaats vanaf 13.00 uur betrekken en op de overeengekomen dag van vertrek dient u de plaats voor 12.00 uur vrijgema …";
  assert.deepEqual(citaatStukken(note), [[
    "uw plaats vanaf 13 00 uur betrekken en op de overeengekomen dag van vertrek dient u de plaats voor 12 00 uur",
  ]]);
  const page = "<p>Volgens artikel 5 mag u uw plaats vanaf 13.00 uur betrekken en op de overeengekomen dag van vertrek dient u de plaats voor 12.00 uur vrijgemaakt te hebben.</p>";
  assert.equal(vertrekzinGelezen(note, [page]), true);
});

test("kopje met blok ('Uitchecken: voor 11.00 uur'): elk stuk apart, een te kort stuk telt niet", () => {
  assert.deepEqual(citaatStukken("Uitchecken: Op de dag van vertrek voor 11.00 uur"), [["op de dag van vertrek voor 11 00 uur"]]);
  assert.equal(vertrekzinGelezen("Uitchecken: Op de dag van vertrek voor 11.00 uur", ["<dt>Uitchecken</dt><dd>Op de dag van vertrek voor 11.00 uur</dd>"]), true);
});

test("niets te controleren: geen notitie, of alleen een eigen zin van de pipeline (null, dus zoals voorheen)", () => {
  assert.equal(vertrekzinGelezen(null, ["<p>iets</p>"]), null);
  assert.equal(vertrekzinGelezen("", ["<p>iets</p>"]), null);
  assert.equal(vertrekzinGelezen("Volgens de gegevens op de website: vertrek uiterlijk 11:00", ["<p>iets</p>"]), null);
  assert.equal(vertrekzinGelezen("Twee vertrektijden op de site (10:00 en 11:00): niet ingevuld, nakijken in Beheer", ["<p>iets</p>"]), null);
  // Alleen "11:00": te kort om te controleren
  assert.equal(vertrekzinGelezen("Uitchecktijd: 11:00", ["<p>iets</p>"]), null);
});

test("PDF-tekst (platte tekst) telt mee", () => {
  const note = "Deze verplichting geldt ook bij vertrek van het kampeerterrein, vóór 11.00 uur op de laatste dag";
  const pdf = "Artikel 7\nDeze verplichting geldt ook bij vertrek van het kampeerterrein, vóór 11.00 uur op de laatste dag van de overeenkomst.";
  assert.equal(vertrekzinGelezen(note, ["<p>Home</p>", pdf]), true);
});

test("notitie afgekapt op 420 tekens: het halve laatste woord telt niet mee", () => {
  // Zoals extract.ts: notes.join(" · ").slice(0, 420); de knip valt hier midden in "verblijf"
  const tweede = "Vertrek is voor 11.00 uur op de vertrekdag van uw verblijf";
  const tot = tweede.indexOf("verblijf") + "verbl".length;
  const eerste = "Huisregels van de camping ".repeat(20).slice(0, 420 - 4 - tot).trimEnd().padEnd(420 - 3 - tot, ".");
  const note = `${eerste} · ${tweede}`.slice(0, 420);
  assert.equal(note.length, 420);
  assert.ok(note.endsWith("uw verbl"));
  assert.ok(!citaatStukken(note).flat().some((x) => x.endsWith("verbl")), "half woord aan het eind telt mee");
  assert.equal(vertrekzinGelezen(note, [`<p>${tweede}.</p>`]), true);
});

test("review 82: een notitie met '(bron: https://…)' van de kandidaat-lezer", () => {
  const note = "Vertrek op de dag van vertrek voor 11.00 uur (bron: https://camping.voorbeeld.nl/huisregels)";
  assert.deepEqual(citaatStukken(note), [["vertrek op de dag van vertrek voor 11 00 uur"]]);
  assert.equal(vertrekzinGelezen(note, ["<p>Vertrek op de dag van vertrek voor 11.00 uur.</p>"]), true);
  assert.equal(vertrekzinGelezen(note, ["<p>Welkom</p>"]), false);
});

test("review 82: één stuk van een citaat volstaat (kopje anders opgemaakt)", () => {
  const note = "Vertrektijden voor campers: Op de dag van vertrek voor 11.00 uur";
  assert.equal(vertrekzinGelezen(note, ["<h4>Vertrek</h4><p>Op de dag van vertrek voor 11.00 uur</p>"]), true);
});
