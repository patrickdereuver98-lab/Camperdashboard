import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  cleanListName,
  createList,
  decodeLists,
  deleteList,
  EMPTY_LISTS,
  listsWith,
  MAX_LISTS,
  removeEverywhere,
  renameList,
  toggleInList,
  type SavedLists,
} from "../src/lib/saved-lists.ts";

const made = (all: SavedLists, name: string, id: string, slug?: string): SavedLists => {
  const r = createList(all, name, id, slug);
  assert.ok("next" in r, `lijst ${name} gemaakt`);
  return r.next;
};

test("naam opschonen: spaties samen, hoogstens 40 tekens", () => {
  assert.equal(cleanListName("  Zeeland   in mei "), "Zeeland in mei");
  assert.equal(cleanListName("x".repeat(60)).length, 40);
  assert.equal(cleanListName("   "), "");
});

test("nieuwe lijst, meteen met een plek; lege of dubbele naam en meer dan 30 lijsten mogen niet", () => {
  const a = made(EMPTY_LISTS, "Zeeland", "l1", "duinhoeve");
  assert.deepEqual(a.lists, [{ id: "l1", name: "Zeeland", slugs: ["duinhoeve"] }]);
  assert.deepEqual(createList(a, "  ", "l2"), { error: "leeg" });
  assert.deepEqual(createList(a, "zeeland", "l2"), { error: "bestaat" });
  let many: SavedLists = EMPTY_LISTS;
  for (let i = 0; i < MAX_LISTS; i++) many = made(many, `Lijst ${i}`, `l${i}`);
  assert.deepEqual(createList(many, "Nog een", "x"), { error: "vol" });
});

test("in en uit een lijst, uit elke lijst, en weghalen laat de andere lijsten staan", () => {
  let all = made(made(EMPTY_LISTS, "Zeeland", "l1"), "Friesland", "l2");
  all = toggleInList(all, "l1", "a");
  all = toggleInList(all, "l1", "b");
  all = toggleInList(all, "l2", "a");
  assert.deepEqual(all.lists[0].slugs, ["b", "a"], "nieuwste vooraan");
  assert.deepEqual(listsWith(all, "a"), ["l1", "l2"]);
  all = toggleInList(all, "l1", "b");
  assert.deepEqual(all.lists[0].slugs, ["a"]);
  const without = removeEverywhere(all, "a");
  assert.deepEqual(listsWith(without, "a"), []);
  assert.equal(removeEverywhere(without, "a"), without, "niets te doen: zelfde object");
  assert.deepEqual(deleteList(all, "l1").lists.map((l) => l.id), ["l2"]);
});

test("hernoemen: geen lege naam en geen naam van een andere lijst; de eigen naam mag", () => {
  const all = made(made(EMPTY_LISTS, "Zeeland", "l1"), "Friesland", "l2");
  assert.deepEqual(renameList(all, "l1", "friesland"), { error: "bestaat" });
  assert.deepEqual(renameList(all, "l1", ""), { error: "leeg" });
  const r = renameList(all, "l1", "ZEELAND");
  assert.ok(!("error" in r));
  assert.equal((r as SavedLists).lists[0].name, "ZEELAND");
});

test("opslag lezen: ongeldige lijsten en plekken vallen weg, de rest blijft", () => {
  assert.equal(decodeLists(null), undefined);
  assert.equal(decodeLists({ v: 2, lists: [] }), undefined);
  assert.deepEqual(
    decodeLists({
      v: 1,
      lists: [
        { id: "l1", name: " Zeeland ", slugs: ["a", "a", 3, "", "b"] },
        { id: "l1", name: "Dubbel", slugs: [] },
        { id: "l2", name: "  ", slugs: [] },
        { name: "Zonder sleutel" },
        "rommel",
      ],
    }),
    { v: 1, lists: [{ id: "l1", name: "Zeeland", slugs: ["a", "b"] }] },
  );
});
