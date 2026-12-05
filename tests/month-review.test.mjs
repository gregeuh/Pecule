import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { monthReview, reviewToOffer } from "../lib/month-review.ts";

let n = 0;
const tx = (date, label, amount, category, extra = {}) => ({ id: `t${n++}`, label, amount, date, accountId: "c", category, note: "", ...extra });
const base = () => {
  const b = emptyBudget("QA");
  b.accounts = [
    { id: "c", name: "Compte du quotidien", bank: "", type: "current", openingBalance: 100000, openingDate: "2026-09-01", color: "#245af3" },
    { id: "s", name: "Livret", bank: "", type: "savings", openingBalance: 400000, openingDate: "2026-09-01", color: "#f4ac36" },
  ];
  b.transactions = [
    tx("2026-10-05", "Restaurant", -14100, "Restaurants"),
    tx("2026-10-08", "Boutique", -26000, "Shopping"),
    tx("2026-10-31", "Salaire", 245000, "Salaire"),
    tx("2026-11-04", "Le Petit Zinc", -18600, "Restaurants"),
    tx("2026-11-09", "Boutique", -7400, "Shopping"),
    tx("2026-11-15", "Vers le livret", -21000, "Virement", { transferId: "v" }),
    { ...tx("2026-11-15", "Vers le livret", 21000, "Virement", { transferId: "v" }), accountId: "s" },
    tx("2026-11-30", "Salaire", 245000, "Salaire"),
  ];
  return b;
};

test("a good month: less spent than the month before, money put aside", () => {
  const r = monthReview(base(), "2026-11");
  assert.equal(r.verdict, "good");
  assert.equal(r.title, "Mois réussi");
  assert.equal(r.spent, 26000);
  assert.equal(r.previousSpent, 40100);
  assert.equal(r.saved, 21000);
  assert.match(r.sentence.replace(/\s/g, " "), /dépensé 141 € de moins qu’en octobre et mis 210 € de côté/);
  assert.equal(r.leftLabel, "avant la paie");
  assert.deepEqual(r.advice && r.advice.kind, "limit");
  assert.equal(r.advice.category, "Restaurants");
  assert.equal(r.advice.amount, 15000, "October's 141 €, rounded up to 150 €");
});

test("a tight month: the account went below zero; the advice is a small cushion", () => {
  const b = base();
  b.transactions.push(tx("2026-11-20", "Réparation de la voiture", -320000, "Transport"));
  const r = monthReview(b, "2026-11");
  assert.equal(r.verdict, "tight");
  assert.equal(r.title, "Un mois serré");
  assert.equal(r.lowest.date, "2026-11-20");
  assert(r.lowest.amount < 0);
  assert.equal(r.causes.biggest.label, "Réparation de la voiture");
  assert.equal(r.advice.kind, "cushion");
});

test("offered on the home from the 1st to the 7th only", () => {
  const b = base();
  assert.equal(reviewToOffer(b, "2026-12-03").month, "2026-11");
  assert.equal(reviewToOffer(b, "2026-12-08"), null);
  assert.equal(reviewToOffer(emptyBudget("QA"), "2026-12-01"), null, "nothing to review");
});
