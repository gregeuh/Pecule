import test from "node:test";
import assert from "node:assert/strict";
import {
  activeFilterCount,
  amountHistogram,
  categoryCounts,
  defaultFilters,
  operationMatches,
} from "../lib/operation-filter.ts";

const op = (id, amount, category, accountId = "c") => ({
  id,
  label: id,
  amount,
  date: "2026-11-05",
  accountId,
  category,
  note: "",
});
const ops = [
  op("café", -480, "Restaurants"),
  op("dîner", -3850, "Restaurants"),
  op("courses", -6245, "Alimentation"),
  op("paie", 210000, "Salaire", "s"),
];

test("categories, type, account and amount range all narrow the list", () => {
  const f = defaultFilters("2026-11");
  assert.equal(ops.filter((t) => operationMatches(t, f)).length, 4);
  assert.deepEqual(
    ops.filter((t) => operationMatches(t, { ...f, categories: ["Restaurants"] })).map((t) => t.id),
    ["café", "dîner"],
  );
  assert.deepEqual(
    ops.filter((t) => operationMatches(t, { ...f, min: "10", max: "40" })).map((t) => t.id),
    ["dîner"],
  );
  assert.deepEqual(
    ops.filter((t) => operationMatches(t, { ...f, max: "4,80" })).map((t) => t.id),
    ["café"],
  );
  assert.deepEqual(
    ops.filter((t) => operationMatches(t, { ...f, type: "income" })).map((t) => t.id),
    ["paie"],
  );
  assert.deepEqual(
    ops.filter((t) => operationMatches(t, { ...f, account: "s" })).map((t) => t.id),
    ["paie"],
  );
  assert.equal(
    ops.filter((t) => operationMatches(t, { ...f, min: "abc" })).length,
    4,
    "an unreadable bound is ignored",
  );
});

test("categories come most used first", () => {
  assert.deepEqual(categoryCounts(ops), [
    { name: "Restaurants", count: 2 },
    { name: "Alimentation", count: 1 },
    { name: "Salaire", count: 1 },
  ]);
});

test("the histogram counts every operation once", () => {
  const h = amountHistogram(ops.slice(0, 3), 4);
  assert.equal(
    h.bars.reduce((a, b) => a + b, 0),
    3,
  );
  assert.equal(h.top, 6245);
  assert.deepEqual(amountHistogram([]).bars, []);
});

test("the filter badge counts categories and the amount range as one filter each", () => {
  const f = defaultFilters("2026-11");
  assert.equal(activeFilterCount(f, "2026-11"), 0);
  assert.equal(activeFilterCount({ ...f, categories: ["A", "B"], min: "5", max: "9" }, "2026-11"), 2);
  assert.equal(activeFilterCount({ ...f, month: "2026-10", type: "expense", account: "c" }, "2026-11"), 3);
});
