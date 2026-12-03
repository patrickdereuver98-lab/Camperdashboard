import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeMarkup } from "../src/lib/escape";

test("escapeMarkup", () => {
  assert.equal(escapeMarkup(`<a href="x">Tom & Jerry</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;");
  assert.equal(escapeMarkup("&amp;"), "&amp;amp;");
  assert.equal(escapeMarkup("gewoon"), "gewoon");
});
