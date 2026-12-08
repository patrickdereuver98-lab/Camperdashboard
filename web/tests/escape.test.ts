import { test } from "node:test";
import { strict as assert } from "node:assert";
import { escapeMarkup } from "../src/lib/escape.ts";

test("escapeMarkup", () => {
  assert.equal(escapeMarkup(`<a href="x">Tom & Jerry</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;");
  assert.equal(escapeMarkup("&amp;"), "&amp;amp;");
  assert.equal(escapeMarkup("gewoon"), "gewoon");
});
