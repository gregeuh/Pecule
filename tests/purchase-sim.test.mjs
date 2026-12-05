import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { simulatePurchase } from "../lib/purchase-sim.ts";

const rule = (id, label, amount, day, category, start = "2026-12-01") => ({
  id, label, amount, day, category, accountId: "c", startDate: start, endDate: "", frequency: "monthly",
  timing: "date", active: true, holidays: "none", excludedDates: [],
});
const base = (balance = 200000) => {
  const b = emptyBudget("QA");
  b.accounts = [
    { id: "c", name: "Courant", bank: "", type: "current", openingBalance: balance, openingDate: "2026-12-01", color: "#245af3" },
    { id: "s", name: "Livret", bank: "", type: "savings", openingBalance: 425000, openingDate: "2026-12-01", color: "#f4ac36" },
  ];
  b.rules = [rule("loyer", "Loyer", -78000, 8, "Logement"), rule("paie", "Salaire", 245000, 31, "Salaire")];
  b.settings.horizon = "salary";
  return b;
};
const today = "2026-12-05";

test("a small purchase: yes, without worry; nothing changes in the budget", () => {
  const b = base();
  const before = JSON.stringify(b);
  const s = simulatePurchase(b, today, 5000, "now", "c");
  assert.equal(s.tone, "good");
  assert.equal(s.rest, s.before - 5000);
  assert(s.daily < s.dailyBefore);
  assert.equal(s.alternatives, null);
  assert.equal(JSON.stringify(b), before, "a simulation records nothing");
});

test("a big purchase: tight or no, the lowest point, and the other ways", () => {
  const s = simulatePurchase(base(), today, 110000, "now", "c");
  assert.notEqual(s.tone, "good");
  assert(s.alternatives.fromSavings, "the livret can pay");
  assert.equal(s.alternatives.fromSavings.after, 425000 - 110000);
  assert.equal(s.alternatives.split.monthly, 36700);
  assert.equal(s.alternatives.goal.monthly, 27500);
  assert.equal(s.alternatives.goal.ready, "2027-04-01");
  assert(s.alternatives.wait.rest > s.rest, "after the pay there is more room");
  const neg = simulatePurchase(base(), today, 150000, "now", "c");
  assert.equal(neg.tone, "no");
  assert.equal(neg.lowest.date, "2026-12-08");
  assert.equal(neg.lowest.cause, "Loyer");
});
