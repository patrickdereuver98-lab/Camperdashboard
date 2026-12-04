import { strict as assert } from "node:assert";
import { test } from "node:test";
import { quickChips } from "../src/lib/quick-chips";
import { DEFAULT_FILTERS, searchHref } from "../src/lib/search";

const chip = (f = DEFAULT_FILTERS, key: string) => quickChips(f).find((c) => c.key === key)!;

test("vier snelle chips, allemaal uit bij de standaardfilters (UI/UX-plan T13, R49; README 152 en 161)", () => {
  const chips = quickChips(DEFAULT_FILTERS);
  assert.deepEqual(chips.map((c) => c.label), ["Uitslapen", "Camperplaatsen", "Nu open", "Voorzieningen"]);
  assert.ok(chips.every((c) => !c.on));
});

test("Uitslapen gaat naar /uitslapers en weer terug; een oude link met vrij telt ook als aan", () => {
  const on = chip(DEFAULT_FILTERS, "uitslapers").toggle();
  assert.equal(on.departure, "uitslapers");
  assert.equal(searchHref(on), "/uitslapers");
  assert.equal(chip(on, "uitslapers").on, true);
  assert.equal(searchHref(chip(on, "uitslapers").toggle()), "/zoeken");
  const oud = { ...DEFAULT_FILTERS, departure: "vrij" as const };
  assert.equal(chip(oud, "uitslapers").on, true);
  assert.equal(chip(oud, "uitslapers").toggle().departure, undefined);
  assert.equal(searchHref(oud), "/uitslapers");
});

test("Nu open is een schakelaar; Voorzieningen staat aan zodra er een voorziening gekozen is", () => {
  const open = chip(DEFAULT_FILTERS, "open").toggle();
  assert.equal(open.openNow, true);
  assert.equal(chip(open, "open").toggle().openNow, false);
  assert.equal(chip({ ...DEFAULT_FILTERS, facilities: ["power"] }, "voorzieningen").on, true);
});

test("Camperplaatsen zet de soort op camperplaats en weer uit; met meer soorten gekozen staat hij uit (README 161)", () => {
  const on = chip(DEFAULT_FILTERS, "camperplaatsen").toggle();
  assert.deepEqual(on.kinds, ["camperplaats"]);
  assert.equal(chip(on, "camperplaatsen").on, true);
  assert.match(searchHref(on), /type=camperplaats/);
  assert.deepEqual(chip(on, "camperplaatsen").toggle().kinds, []);
  const twee = { ...DEFAULT_FILTERS, kinds: ["camperplaats", "boerderij"] as typeof DEFAULT_FILTERS.kinds };
  assert.equal(chip(twee, "camperplaatsen").on, false);
  assert.deepEqual(chip(twee, "camperplaatsen").toggle().kinds, ["camperplaats"]);
});
