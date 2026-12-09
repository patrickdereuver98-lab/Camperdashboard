// A8: de tellers per wachtrij komen uit één antwoord van admin_dashboard(). Onbekend blijft leeg: geen verzonnen 0.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { wachtrijTellers } from "../src/lib/admin-dashboard.ts";

test("tellers per wachtrij uit het dashboard", () => {
  const data = {
    queues: [
      { key: "triage", count: 12, oldest: "2026-12-09T10:00:00Z" },
      { key: "reviews", count: 0, oldest: null },
    ],
  };
  assert.deepEqual(wachtrijTellers(data), { triage: 12, reviews: 0 });
});

test("zonder antwoord of zonder wachtrijen blijven de tellers leeg", () => {
  assert.deepEqual(wachtrijTellers(null), {});
  assert.deepEqual(wachtrijTellers(undefined), {});
  assert.deepEqual(wachtrijTellers({}), {});
  assert.deepEqual(wachtrijTellers({ queues: "geen lijst" }), {});
});

test("rijen zonder sleutel of getal tellen niet mee", () => {
  const data = { queues: [{ key: "support", count: 2 }, { key: "fotos" }, { count: 3 }, null, { key: "x", count: Number.NaN }] };
  assert.deepEqual(wachtrijTellers(data), { support: 2 });
});
