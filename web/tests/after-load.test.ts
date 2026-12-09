// Taak 7 deel 2 (9 december 2026): Mijn reis haalt de sleepcode (motion) pas op na het laden van de pagina, als de
// browser even niets doet. Unit-tests op lib/after-load.ts met een nagebootst venster.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { afterLoad } from "../src/lib/after-load.ts";

function fakeWindow({ readyState, idle }: { readyState: string; idle: boolean }) {
  const listeners = new Map<string, () => void>();
  const idleQueue = new Map<number, () => void>();
  const timers = new Map<number, () => void>();
  let id = 0;
  const win = {
    document: { readyState },
    addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
    setTimeout: (fn: () => void) => (timers.set(++id, fn), id),
    clearTimeout: (n: number) => timers.delete(n),
    ...(idle
      ? {
          requestIdleCallback: (fn: () => void) => (idleQueue.set(++id, fn), id),
          cancelIdleCallback: (n: number) => idleQueue.delete(n),
        }
      : {}),
  };
  const flush = () => {
    for (const q of [idleQueue, timers])
      for (const [k, fn] of [...q]) {
        q.delete(k);
        fn();
      }
  };
  return { win: win as unknown as Window, listeners, idleQueue, timers, flush };
}

test("wacht op load, daarna op een rustig moment", () => {
  const f = fakeWindow({ readyState: "interactive", idle: true });
  let runs = 0;
  afterLoad(() => runs++, f.win);
  assert.equal(f.timers.size, 1, "plafond staat klaar");
  f.listeners.get("load")!();
  assert.equal(f.timers.size, 0, "plafond weg na load");
  assert.equal(f.idleQueue.size, 1);
  f.flush();
  assert.equal(runs, 1);
});

test("hangt load (trage foto), dan toch na het plafond, en maar één keer", () => {
  const f = fakeWindow({ readyState: "interactive", idle: true });
  let runs = 0;
  afterLoad(() => runs++, f.win);
  f.flush(); // het plafond loopt af
  assert.equal(f.listeners.size, 0, "load-luisteraar weg");
  f.flush(); // het rustige moment
  assert.equal(runs, 1);
});

test("al geladen (klik vanaf een andere pagina): meteen op het volgende rustige moment", () => {
  const f = fakeWindow({ readyState: "complete", idle: true });
  let runs = 0;
  afterLoad(() => runs++, f.win);
  assert.equal(f.listeners.size, 0);
  f.flush();
  assert.equal(runs, 1);
});

test("zonder requestIdleCallback (Safari) na een korte pauze", () => {
  const f = fakeWindow({ readyState: "complete", idle: false });
  let runs = 0;
  afterLoad(() => runs++, f.win);
  assert.equal(f.timers.size, 1);
  f.flush();
  assert.equal(runs, 1);
});

test("opruimen vóór load of vóór het rustige moment: niets draait", () => {
  const a = fakeWindow({ readyState: "loading", idle: true });
  let runs = 0;
  afterLoad(() => runs++, a.win)();
  assert.equal(a.listeners.size, 0, "luisteraar weg");
  assert.equal(a.timers.size, 0, "plafond weg");
  const b = fakeWindow({ readyState: "complete", idle: true });
  afterLoad(() => runs++, b.win)();
  b.flush();
  const c = fakeWindow({ readyState: "complete", idle: false });
  afterLoad(() => runs++, c.win)();
  c.flush();
  assert.equal(runs, 0);
});
