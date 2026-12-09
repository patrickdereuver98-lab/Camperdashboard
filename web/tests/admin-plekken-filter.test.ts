// A3 deel 2: de tegels van de Plekken-zone openen /admin/plekken met een filter in de link. Elke link moet een filter
// opleveren dat de lijst kent; onbekende waarden vallen terug op "alles".
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { plekkenFilter } from "../src/lib/admin-plekken-filter.ts";
import { PLEKKEN_TEGELS, PLEKKEN_VELDEN } from "../src/lib/plekken-trend.ts";

const uit = (zoek: string) => plekkenFilter(new URLSearchParams(zoek));

test("zonder link: alles tonen", () => {
  assert.deepEqual(uit(""), { status: "alle", vertrek: "alle", prijs: "alle", weergave: "plekken" });
});

test("onbekende of gevaarlijke waarden vallen terug op de standaard", () => {
  assert.deepEqual(uit("status=deleted&vertrek=x&prijs=%27;drop&weergave=admin"), uit(""));
  assert.equal(uit("status=Published").status, "alle");
});

test("elke tegel linkt naar een lijst met precies het bedoelde filter", () => {
  assert.deepEqual(
    PLEKKEN_TEGELS.map((t) => t.veld),
    [...PLEKKEN_VELDEN],
  );
  const filter = (veld: string) => {
    const url = new URL(PLEKKEN_TEGELS.find((t) => t.veld === veld)!.href, "https://x.nl");
    return { pad: url.pathname, ...plekkenFilter(url.searchParams) };
  };
  assert.deepEqual(filter("gepubliceerd"), { pad: "/admin/plekken", status: "published", vertrek: "alle", prijs: "alle", weergave: "plekken" });
  assert.deepEqual(filter("concept"), { pad: "/admin/plekken", status: "draft", vertrek: "alle", prijs: "alle", weergave: "plekken" });
  assert.deepEqual(filter("met_vertrekregel"), { pad: "/admin/plekken", status: "published", vertrek: "bekend", prijs: "alle", weergave: "plekken" });
  assert.deepEqual(filter("zonder_prijs"), { pad: "/admin/plekken", status: "published", vertrek: "alle", prijs: "onbekend", weergave: "plekken" });
  assert.deepEqual(filter("verdachte_prijs"), { pad: "/admin/plekken", status: "alle", vertrek: "alle", prijs: "alle", weergave: "prijzen" });
  assert.equal(filter("dubbelen").pad, "/admin/dubbelen");
});
