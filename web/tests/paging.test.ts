// Taak 8: de plekkenlijst in pagina's van 1.000, met meerdere pagina's tegelijk. Volgorde, stoppen en aantal verzoeken.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { fetchAllPages } from "../src/lib/paging.ts";

/** Nagebootste tabel van `rows` rijen; houdt bij welke offsets gevraagd zijn en hoeveel er tegelijk liepen */
function table(rows: number, size = 1000) {
  const asked: number[] = [];
  let open = 0;
  let maxOpen = 0;
  const page = async (offset: number) => {
    asked.push(offset);
    open++;
    maxOpen = Math.max(maxOpen, open);
    await new Promise((r) => setTimeout(r, 1));
    open--;
    return Array.from({ length: Math.max(0, Math.min(size, rows - offset)) }, (_, i) => offset + i);
  };
  return { page, asked, maxOpen: () => maxOpen };
}

test("2.502 rijen, drie tegelijk: alles in volgorde, drie verzoeken in één ronde", async () => {
  const t = table(2502);
  const rows = await fetchAllPages(t.page, 1000, 3);
  assert.equal(rows.length, 2502);
  assert.deepEqual(rows.slice(998, 1002), [998, 999, 1000, 1001]);
  assert.equal(rows.at(-1), 2501);
  assert.deepEqual(t.asked, [0, 1000, 2000]);
  assert.equal(t.maxOpen(), 3);
});

test("na elkaar (standaard) gedraagt zich als de oude lus", async () => {
  const t = table(2502);
  const rows = await fetchAllPages(t.page);
  assert.equal(rows.length, 2502);
  assert.deepEqual(t.asked, [0, 1000, 2000]);
  assert.equal(t.maxOpen(), 1);
});

test("groeit de tabel voorbij drie pagina's, dan volgt een tweede ronde", async () => {
  const t = table(3400);
  const rows = await fetchAllPages(t.page, 1000, 3);
  assert.equal(rows.length, 3400);
  assert.deepEqual(rows, Array.from({ length: 3400 }, (_, i) => i));
  assert.deepEqual(t.asked, [0, 1000, 2000, 3000, 4000, 5000]);
});

test("precies vol (3.000): de lege volgende pagina sluit af, geen dubbele rijen", async () => {
  const t = table(3000);
  const rows = await fetchAllPages(t.page, 1000, 3);
  assert.equal(rows.length, 3000);
  assert.equal(new Set(rows).size, 3000);
});

test("lege tabel en kleine tabel", async () => {
  assert.deepEqual(await fetchAllPages(table(0).page, 1000, 3), []);
  assert.equal((await fetchAllPages(table(12).page, 1000, 3)).length, 12);
});

test("een fout in één pagina komt door (geen halve lijst)", async () => {
  const page = async (offset: number) => {
    if (offset === 1000) throw new Error("503");
    return Array.from({ length: 1000 }, (_, i) => offset + i);
  };
  await assert.rejects(fetchAllPages(page, 1000, 3), /503/);
});
