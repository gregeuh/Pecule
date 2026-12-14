import test from "node:test";
import assert from "node:assert/strict";
import { splitAmount } from "../lib/split-amount.ts";

test("the hero amount keeps its euros big and its cents small", () => {
  assert.deepEqual(splitAmount("1 191,42 €"), ["1 191", ",42 €"]);
  assert.deepEqual(splitAmount("−12,00 €"), ["−12", ",00 €"]);
  assert.deepEqual(splitAmount("•••• €"), ["••••", " €"]);
  assert.deepEqual(splitAmount("49 €"), ["49", " €"]);
});
