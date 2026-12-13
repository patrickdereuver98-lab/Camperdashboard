// Backlog 92: de drie kleine tekstfouten uit pagina-ronde 34b (docs/review/34b/README.md). De zinnen moeten kloppen
// met wat de pagina laat zien: kleurnamen uit de legenda, een 404 die ook bij een verkeerd getypt adres klopt en
// "Laatste update" bovenaan /melden, zoals op de andere juridische pagina's.
import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const lees = (pad: string) => readFileSync(new URL(`../${pad}`, import.meta.url), "utf8");
const ICOON_FAQ = "48414827-4ab3-44ea-8ef8-8b2d7df8886a";

test("FAQ over de icoontjes gebruikt de kleurnaam uit de legenda", () => {
  const legenda = lees("src/components/legend.tsx");
  assert.match(legenda, /Zandkleur: weten we nog niet/);

  const snapshot = JSON.parse(lees("src/data/snapshot.json")) as { faq: { id: string; answer: string }[] };
  const antwoord = snapshot.faq.find((f) => f.id === ICOON_FAQ)?.answer;
  assert.ok(antwoord, "FAQ over de icoontjes ontbreekt in de snapshot");
  assert.match(antwoord, /in zandkleur betekent dat we het nog niet weten/);
  assert.doesNotMatch(antwoord, /lichtgrijs/i);

  // De laatste migratie die dit antwoord aanpast, zet dezelfde zin live
  const dir = new URL("../supabase/migrations/", import.meta.url);
  const laatste = readdirSync(dir)
    .filter((f) => f.endsWith(".sql") && readFileSync(new URL(f, dir), "utf8").includes(ICOON_FAQ))
    .sort()
    .at(-1)!;
  const sql = readFileSync(new URL(laatste, dir), "utf8");
  assert.match(sql, /'Een icoontje in zandkleur betekent dat we het nog niet weten\.'/);
});

test("404 zegt niet dat de pagina 'niet meer' bestaat en noemt een verkeerd getypt adres", () => {
  const pagina = lees("src/app/not-found.tsx");
  const kop = /<h1[^>]*>([^<]+)<\/h1>/.exec(pagina)?.[1];
  assert.equal(kop, "Deze pagina bestaat niet");
  assert.match(pagina, /adres verkeerd getypt/);
});

test("/melden: Laatste update staat bovenaan, onder de kop en vóór het formulier", () => {
  const pagina = lees("src/app/(site)/melden/page.tsx");
  const kop = pagina.indexOf("</h1>");
  const update = pagina.indexOf("Laatste update: ");
  assert.ok(kop > 0 && update > kop, "Laatste update staat niet onder de kop");
  assert.ok(update < pagina.indexOf("<ReportForm"), "Laatste update staat niet vóór het formulier");
  assert.equal(pagina.split("Laatste update").length, 2, "Laatste update staat er meer dan één keer");
});
