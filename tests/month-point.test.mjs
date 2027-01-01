import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { dismissCheck } from "../lib/budget-checks.ts";
import {
  nextPoint,
  pointAccounts,
  pointKey,
  pointToOffer,
  reminderSunday,
  statementsToImport,
  thingsToCheck,
} from "../lib/month-point.ts";

const tx = (id, date, label, amount, extra = {}) => ({
  id,
  label,
  amount,
  date,
  accountId: "c",
  category: "Alimentation",
  note: "",
  ...extra,
});
const base = () => {
  const b = emptyBudget("QA");
  const account = { bank: "", openingBalance: 100000, openingDate: "2026-09-01", color: "#245af3" };
  b.accounts = [
    { ...account, id: "c", name: "Compte du quotidien", type: "current" },
    { ...account, id: "s", name: "Livret", type: "savings" },
  ];
  b.transactions = [tx("a", "2026-11-04", "Courses", -5200), tx("b", "2026-12-12", "Courses", -6245)];
  return b;
};
const rule = (id, extra) => ({
  id,
  label: "Forfait mobile",
  amount: -1999,
  accountId: "c",
  category: "Télécommunications",
  startDate: "2026-09-05",
  endDate: "",
  frequency: "monthly",
  timing: "date",
  day: 5,
  active: true,
  holidays: "none",
  excludedDates: [],
  ...extra,
});

test("the month before is offered in the first half of a month, until it is settled", () => {
  const b = base();
  assert.equal(pointToOffer(b, "2027-01-01").month, "2026-12");
  assert.equal(pointToOffer(b, "2027-01-15").month, "2026-12");
  assert.equal(pointToOffer(b, "2027-01-16"), null);
  assert.equal(pointToOffer(emptyBudget("QA"), "2027-01-01"), null, "nothing recorded");
  const done = dismissCheck(b, pointKey("2026-12"));
  assert.equal(pointToOffer(done, "2027-01-02"), null);
  assert.equal(pointToOffer(dismissCheck(b, pointKey("2026-11")), "2027-01-02").month, "2026-12");
  assert.equal(nextPoint("2027-01-02"), "2027-02-01");
  assert.equal(nextPoint("2026-12-05"), "2027-01-01");
});

test("the reminder falls on the next Sunday, never on the same day nor after the point", () => {
  assert.equal(reminderSunday("2027-01-01"), "2027-01-03"); // a Friday
  assert.equal(reminderSunday("2027-01-03"), "2027-01-10"); // a Sunday
  assert.equal(reminderSunday("2027-01-10"), null, "the 17th is too late");
});

test("only accounts fed by a statement wait for one, up to the last days of the month", () => {
  const b = base();
  assert.deepEqual(
    pointAccounts(b, "2026-12").map((a) => [a.account.id, a.complete]),
    [["c", false]],
    "savings are left out",
  );
  assert.equal(statementsToImport(b, "2026-12").length, 0, "kept by hand");
  b.transactions[1].importBatch = "x";
  assert.equal(statementsToImport(b, "2026-12").length, 1);
  b.transactions.push(tx("c", "2026-12-29", "Boulangerie", -320, { importBatch: "x" }));
  assert.equal(statementsToImport(b, "2026-12").length, 0);
  assert.equal(pointAccounts(b, "2026-12")[0].until, "2026-12-29");
});

test("what deserves a look is counted once per thing, prices put off aside", () => {
  const b = base();
  assert.equal(thingsToCheck(b, "2027-01-01").total, 0);
  b.rules = [rule("r1"), rule("r2", { day: 6 })];
  assert.equal(thingsToCheck(b, "2027-01-01").checks, 1);
  b.rules = [rule("r1")];
  b.transactions.push(
    ...["2026-10-05", "2026-11-05"].map((d) => tx(`p${d}`, d, "Forfait mobile", -1999, { ruleId: "r1" })),
    tx("new", "2026-12-05", "Forfait mobile", -2499, { ruleId: "r1" }),
  );
  b.rules[0].excludedDates = ["2026-12-05"];
  const found = thingsToCheck(b, "2027-01-01");
  assert.equal(found.prices.length, 1);
  assert.equal(found.total, found.checks + 1);
  assert.equal(thingsToCheck(b, "2027-01-01", () => true).prices.length, 0);
});
