import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { habits, MAX_HABITS } from "../lib/habits.ts";

const today = "2027-01-20";
const account = (id, type = "current") => ({
  id,
  name: id,
  bank: "",
  type,
  openingBalance: 100000,
  openingDate: "2026-01-01",
  color: "#335cff",
});
let n = 0;
const op = (label, amount, date, extra = {}) => ({
  id: `t${n++}`,
  label,
  amount,
  date,
  accountId: "a",
  category: "Autres",
  note: "",
  ...extra,
});
const budget = (transactions, favorites) => {
  const b = emptyBudget();
  b.accounts = [account("a")];
  b.transactions = transactions;
  if (favorites) b.settings.capture = { favorites };
  return b;
};
test("the amount is given only when the last three times cost the same", () => {
  const b = budget([
    op("Courses", -3240, "2027-01-10"),
    op("courses", -5120, "2027-01-17"),
    op("Café", -999, "2026-12-01"),
    op("Café", -480, "2027-01-02"),
    op("Café", -480, "2027-01-03"),
    op("Café", -480, "2027-01-04"),
  ]);
  assert.deepEqual(
    habits(b, today, "expense").map((h) => [h.label, h.amount]),
    [
      ["Café", 480],
      ["courses", undefined],
    ],
  );
});
test("favourites come first, are not repeated, and the list is bounded", () => {
  const rows = Array.from({ length: 8 }, (_, i) => [
    op(`Achat ${i}`, -100, "2027-01-05"),
    op(`Achat ${i}`, -100, "2027-01-06"),
  ]).flat();
  const favorite = { id: "f", label: "ACHAT 3", direction: "expense", category: "Autres" };
  const list = habits(
    budget(rows, [favorite, { ...favorite, id: "g", label: "Prime", direction: "income" }]),
    today,
    "expense",
  );
  assert.equal(list.length, MAX_HABITS);
  assert.equal(list[0].id, "f");
  assert.equal(list.filter((h) => h.label.toLowerCase() === "achat 3").length, 1);
  assert(!list.some((h) => h.label === "Prime"));
});
test("recurrences, transfers, old, future, single and « non notées » lines are not habits", () => {
  const twice = (label, amount, date, extra) => [op(label, amount, date, extra), op(label, amount, date, extra)];
  const b = budget([
    ...twice("Loyer", -100, "2027-01-05", { ruleId: "r" }),
    ...twice("Virement", -100, "2027-01-05", { transferId: "v" }),
    ...twice("Ancien", -100, "2026-08-01"),
    ...twice("Futur", -100, "2027-01-25"),
    ...twice("Dépenses non notées", -100, "2027-01-05"),
    ...twice("Fermé", -100, "2027-01-05", { accountId: "x" }),
    ...twice("Remboursement", 100, "2027-01-05"),
    op("Une fois", -100, "2027-01-05"),
  ]);
  assert.deepEqual(habits(b, today, "expense"), []);
  assert.deepEqual(
    habits(b, today, "income").map((h) => h.label),
    ["Remboursement"],
  );
});
