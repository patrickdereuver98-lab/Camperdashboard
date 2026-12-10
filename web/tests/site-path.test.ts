import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { sitePath } from "../src/lib/site-path.ts";

// Backlog 50: op Vercel heet de start bij het verversen van de prerender `/index`; de browser zegt `/`.
test("sitePath leest /index als de start", () => {
  assert.equal(sitePath("/index"), "/");
  assert.equal(sitePath("/index/"), "/");
  assert.equal(sitePath("/"), "/");
});

test("sitePath laat andere paden ongemoeid", () => {
  assert.equal(sitePath("/zoeken"), "/zoeken");
  assert.equal(sitePath("/plek/index"), "/plek/index");
  assert.equal(sitePath("/indexen"), "/indexen");
  assert.equal(sitePath(null), "");
  assert.equal(sitePath(undefined), "");
});

test("kop en tabbalk lezen het pad via sitePath (anders #418 op de start)", () => {
  const src = readFileSync(new URL("../src/components/chrome.tsx", import.meta.url), "utf8");
  assert.match(src, /<HeaderView pathname=\{sitePath\(usePathname\(\)\)\} \/>/);
  assert.match(src, /<TabBarView pathname=\{sitePath\(usePathname\(\)\)\} \/>/);
});

test("de start heeft een vaste canonical /", () => {
  const src = readFileSync(new URL("../src/app/(site)/page.tsx", import.meta.url), "utf8");
  assert.match(src, /alternates:\s*\{\s*canonical:\s*"\/"\s*\}/);
});
