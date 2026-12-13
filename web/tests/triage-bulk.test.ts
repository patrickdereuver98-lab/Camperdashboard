// Backlog 94: voorstellen met advies "afwijzen" in één keer afwijzen, alleen na een klik en met een lijst om na te kijken.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { BULK_NOTITIE, metAdviesAfwijzen, uitkomstTekst, wijsAfInReeks } from "../src/lib/triage-bulk.ts";

const adviezen: Record<string, { advies: string }> = { a: { advies: "afwijzen" }, b: { advies: "nakijken" }, c: { advies: "afwijzen" }, d: { advies: "goedkeuren na blik" } };

test("metAdviesAfwijzen kiest alleen advies afwijzen, in volgorde en zonder dubbele id's", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }, { id: "e" }, { id: "a" }];
  assert.deepEqual(metAdviesAfwijzen(rows, (r) => adviezen[r.id]).map((r) => r.id), ["a", "c"]);
});

test("metAdviesAfwijzen zonder geladen advies kiest niets", () => {
  assert.deepEqual(metAdviesAfwijzen([{ id: "a" }], () => undefined), []);
});

test("wijsAfInReeks wijst alles af en meldt de voortgang", async () => {
  const gedaan: string[] = [];
  const stappen: number[] = [];
  const u = await wijsAfInReeks(["a", "c"], async (id) => (gedaan.push(id), null), (n) => stappen.push(n));
  assert.deepEqual(u, { afgewezen: ["a", "c"], fout: null });
  assert.deepEqual(gedaan, ["a", "c"]);
  assert.deepEqual(stappen, [1, 2]);
  assert.equal(uitkomstTekst(u, 2), "2 voorstellen afgewezen.");
});

test("wijsAfInReeks stopt bij de eerste fout en slaat de rest niet over in stilte", async () => {
  const gedaan: string[] = [];
  const u = await wijsAfInReeks(["a", "b", "c"], async (id) => {
    gedaan.push(id);
    if (id === "b") return "Onbekende of al afgehandelde update.";
    return null;
  });
  assert.deepEqual(gedaan, ["a", "b"]);
  assert.deepEqual(u, { afgewezen: ["a"], fout: { id: "b", melding: "Onbekende of al afgehandelde update." } });
  assert.match(uitkomstTekst(u, 3), /^1 van 3 afgewezen\. Gestopt bij/);
});

test("wijsAfInReeks vangt een gegooide fout op als melding", async () => {
  const u = await wijsAfInReeks(["a"], async () => {
    throw new Error("Geen toegang");
  });
  assert.deepEqual(u, { afgewezen: [], fout: { id: "a", melding: "Geen toegang" } });
});

test("de notitie voor het auditlog zegt dat het in één keer en op advies ging", () => {
  assert.match(BULK_NOTITIE, /één keer/);
  assert.match(BULK_NOTITIE, /advies/);
  assert.equal(uitkomstTekst({ afgewezen: ["a"], fout: null }, 1), "1 voorstel afgewezen.");
});
