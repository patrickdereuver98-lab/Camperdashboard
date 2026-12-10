// T5 (backlog 38, 10 december 2026): de start onder LCP 2,5 s. Op productie deelde de grote foto bovenin de lijn met een
// tweede foto met voorrang en 8 lazy-foto's die Chrome toch meteen ophaalt; hij kwam pas na ±3,7 s binnen. Deze tests
// houden de drie maatregelen vast: één foto met voorrang, de rest wacht (DeferPhotos), en een telefoon-uitsnede die
// bij mislukken terugvalt op de gewone versie.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { photoProxy } from "../src/lib/photos.ts";

const read = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const page = read("app/(site)/page.tsx");
const ui = read("components/place-ui.tsx");

test("photoProxy zonder hoogte geeft precies dezelfde URL als voorheen (cache van wsrv.nl blijft geldig)", () => {
  assert.equal(
    photoProxy("https://example.nl/a b.jpg", 640),
    "https://wsrv.nl/?url=https%3A%2F%2Fexample.nl%2Fa%20b.jpg&w=640&fit=cover&output=webp&q=72&we",
  );
});

test("photoProxy met hoogte snijdt bij (uitsnede voor de telefoon)", () => {
  assert.equal(
    photoProxy("https://example.nl/a.jpg", 720, 288),
    "https://wsrv.nl/?url=https%3A%2F%2Fexample.nl%2Fa.jpg&w=720&h=288&fit=cover&output=webp&q=72&we",
  );
});

test("op de start heeft alleen de eerste bestemmingstegel voorrang", () => {
  assert.match(page, /eager=\{i === 0\}/);
  assert.doesNotMatch(page, /eager=\{i < 2\}/);
  assert.equal((page.match(/eager=/g) ?? []).length, 1, "geen andere foto met eager op de start");
});

test("de andere tegels en de uitgelichte kaarten staan binnen DeferPhotos", () => {
  const blocks = [...page.matchAll(/<DeferPhotos>([\s\S]*?)<\/DeferPhotos>/g)].map((m) => m[1]);
  assert.equal(blocks.length, 2);
  assert.ok(blocks[0].includes("<CreditedPhoto"), "bestemmingstegels");
  assert.ok(blocks[1].includes("<PlaceCard"), "uitgelichte kaarten");
});

test("PlacePhoto wacht binnen DeferPhotos, behalve met eager", () => {
  assert.match(ui, /const mayLoad = usePhotoGate\(eager\)/);
  assert.match(ui, /if \(!mayLoad && current\)/);
  const gate = readFileSync(new URL("../src/lib/photo-gate.ts", import.meta.url), "utf8");
  assert.match(gate, /useContext\(DeferPhotosContext\) && !eager/);
  assert.match(gate, /afterLoad\(/, "opent na load, met plafond (lib/after-load.ts)");
});

test("mislukt de telefoonversie, dan eerst de gewone versie, niet meteen het origineel", () => {
  assert.match(ui, /!phoneFailed && phoneSrc && ref\.current\?\.currentSrc === phoneSrc\) setPhoneFailed\(true\)/);
  assert.match(ui, /stage === 0 && phoneSrc && !phoneFailed && <source/);
});
