import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { budgetSchema } from "../lib/validation.ts";
import { dismissCheck } from "../lib/budget-checks.ts";
import { acceptPriceChange, priceChanges, priceHistory, withPrice } from "../lib/price-change.ts";

const today = "2026-12-05";
const base = () => {
  const b = emptyBudget("QA");
  b.accounts = [
    { id: "c", name: "Courant", bank: "", type: "current", openingBalance: 100000, openingDate: "2026-01-01", color: "#245af3" },
  ];
  b.rules = [
    {
      id: "box", label: "Box internet", bankLabel: "PRLV SEPA BOXNET", amount: -2999, accountId: "c", category: "Abonnements",
      startDate: "2026-01-03", endDate: "", frequency: "monthly", timing: "date", day: 3, active: true, holidays: "none",
      excludedDates: [],
    },
  ];
  return b;
};
const paid = (id, date, amount, extra = {}) => ({
  id, label: "PRLV SEPA BOXNET", amount, date, accountId: "c", category: "Abonnements", note: "", importBatch: "i", ...extra,
});

test("a new price on the statement is found, with its yearly cost and how long the old one held", () => {
  const b = base();
  b.transactions = [paid("a", "2026-10-03", -2999), paid("b", "2026-11-03", -2999), paid("c", "2026-12-03", -3499)];
  const [c, ...rest] = priceChanges(b, today);
  assert.equal(rest.length, 0);
  assert.equal(c.rule.id, "box");
  assert.equal(c.from, -2999);
  assert.equal(c.to, -3499);
  assert.equal(c.yearly, 6000);
  assert.equal(c.since, "2026-10-03");
});

test("a lower price is found too, as a saving", () => {
  const b = base();
  b.transactions = [paid("c", "2026-12-02", -1999)];
  const [c] = priceChanges(b, today);
  assert.equal(c.yearly, -12000);
});

test("nothing when the price is the same, too small a change, too old, or another purchase", () => {
  const same = base();
  same.transactions = [paid("c", "2026-12-03", -2999)];
  assert.equal(priceChanges(same, today).length, 0);
  const cents = base();
  cents.transactions = [paid("c", "2026-12-03", -3020)];
  assert.equal(priceChanges(cents, today).length, 0);
  const old = base();
  old.transactions = [paid("c", "2026-10-03", -3499)];
  assert.equal(priceChanges(old, today).length, 0);
  const far = base();
  // Mid-month at the same shop: not the debit of the recurrence.
  far.transactions = [paid("c", "2026-11-18", -3499)];
  assert.equal(priceChanges(far, today).length, 0);
  const big = base();
  big.transactions = [paid("c", "2026-12-03", -9900)];
  assert.equal(priceChanges(big, today).length, 0);
});

test("an amount that varies every month is not watched", () => {
  const b = base();
  b.transactions = [
    paid("a", "2026-09-03", -2800), paid("b", "2026-10-03", -3100), paid("c", "2026-11-03", -2950), paid("d", "2026-12-03", -3499),
  ];
  assert.equal(priceChanges(b, today).length, 0);
});

test("an operation linked to the recurrence counts whatever its name", () => {
  const b = base();
  b.transactions = [paid("c", "2026-12-04", -3499, { label: "Internet", ruleId: "box", importBatch: undefined })];
  assert.equal(priceChanges(b, today).length, 1);
});

test("dismissed, or accepted: gone, and the accepted change stays in the year's history", () => {
  const b = base();
  b.transactions = [paid("c", "2026-12-03", -3499)];
  const [c] = priceChanges(b, today);
  assert.equal(priceChanges(dismissCheck(b, c.key), today).length, 0);
  const next = acceptPriceChange(b, c, today);
  assert.equal(next.rules[0].amount, -3499);
  assert.deepEqual(next.rules[0].priceHistory, [{ date: today, from: -2999, to: -3499 }]);
  assert.equal(priceChanges(next, today).length, 0);
  const [h] = priceHistory(next, today);
  assert.equal(h.rule.id, "box");
  assert.equal(h.yearly, 6000);
  assert.equal(budgetSchema.safeParse(next).success, true);
});

test("an edit by hand is recorded the same way, and the history keeps only twelve months", () => {
  const b = base();
  const r = withPrice(withPrice(b.rules[0], -1500, "2025-06-01"), -2000, "2026-06-01");
  assert.equal(withPrice(r, -2000, today), r);
  b.rules = [r];
  assert.deepEqual(
    priceHistory(b, today).map((h) => [h.date, h.from, h.to]),
    [["2026-06-01", -1500, -2000]],
  );
});
