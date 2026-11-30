import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { classifyAlways, classifySuggestion, preferredCategory } from "../lib/category-rules.ts";

const op = (id, label, category, amount = -2000) => ({ id, label, category, amount, date: "2026-11-20", accountId: "c", note: "" });
const base = () => {
  const b = emptyBudget("QA");
  b.transactions = [
    op("a", "Le Petit Zinc", "Restaurants"),
    op("b", "le petit zinc", "Autres"),
    op("c", "Le Petit Zinc", "Autres"),
    op("d", "Boulangerie", "Alimentation"),
    { ...op("e", "Le Petit Zinc", "Virement"), transferId: "t" },
  ];
  return b;
};

test("offers to always sort a name that has other operations", () => {
  const b = base();
  const s = classifySuggestion(b, b.transactions[0]);
  assert.equal(s.title, "Le Petit Zinc");
  assert.equal(s.others, 2, "the two in Autres would move; the transfer is left alone");
  assert.equal(s.total, 3);
  assert.equal(classifySuggestion(b, b.transactions[3]), null, "alone with its name");
  assert.equal(classifySuggestion(b, b.transactions[4]), null, "not for transfers");
});

test("« Oui, toujours » remembers the category and moves the others", () => {
  const b = base();
  const after = classifyAlways(b, b.transactions[0]);
  assert.deepEqual(after.transactions.map((t) => t.category), ["Restaurants", "Restaurants", "Restaurants", "Alimentation", "Virement"]);
  assert.equal(preferredCategory(after.settings.categoryRules, "LE PETIT ZINC", undefined, false), "Restaurants");
  assert.equal(classifySuggestion(after, after.transactions[0]), null, "nothing more to offer");
  assert.equal(b.transactions[1].category, "Autres", "the original budget is untouched");
});

test("income and spending are remembered apart", () => {
  const b = base();
  b.transactions.push(op("f", "Le Petit Zinc", "Remboursement", 1500));
  const after = classifyAlways(b, b.transactions[0]);
  assert.equal(after.transactions.at(-1).category, "Remboursement");
});
