import { strict as assert } from "node:assert";
import { test } from "node:test";
import { cleanVehicle, hasVehicle } from "../src/lib/vehicle.ts";

test("cleanVehicle houdt alleen geldige waarden", () => {
  assert.deepEqual(cleanVehicle({ name: "  Onze Hymer ", lengthM: "7,45", heightM: 2.9, widthM: 9, weightKg: "3499.6", fuel: "diesel", consumption: "11" }), {
    name: "Onze Hymer", lengthM: 7.45, heightM: 2.9, weightKg: 3500, fuel: "diesel", consumption: 11,
  });
  assert.deepEqual(cleanVehicle({ lengthM: "", fuel: "kerosine", x: 1 }), {});
  assert.deepEqual(cleanVehicle(null), {});
  assert.equal(hasVehicle({}), false);
});
