import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget, occurrences } from "../lib/budget.ts";
import { rhythmLabel, periodLabel, perYear, nextAfter, stepDate } from "../lib/rhythm.ts";
import { recurrenceFromNewOperation } from "../lib/transaction-recurrence.ts";
import { budgetSchema } from "../lib/validation.ts";

const rule = (extra) => ({
  id: "r",
  label: "Netflix",
  amount: -1299,
  accountId: "a",
  category: "Abonnements",
  startDate: "2026-12-07",
  endDate: "",
  frequency: "monthly",
  timing: "date",
  day: 7,
  active: true,
  holidays: "none",
  excludedDates: [],
  ...extra,
});
const dates = (r, from, to) => occurrences(r, from, to).map((t) => t.date);

test("every 4 weeks comes back 13 times a year, 28 days apart", () => {
  const r = rule({ frequency: "weekly", interval: 4 });
  const all = dates(r, "2026-12-07", "2027-12-05");
  assert.equal(all.length, 13);
  assert.deepEqual(all.slice(0, 3), ["2026-12-07", "2027-01-04", "2027-02-01"]);
  // A window starting between two payments finds the next one on the same rhythm.
  assert.deepEqual(dates(r, "2026-12-20", "2027-02-10"), ["2027-01-04", "2027-02-01"]);
});

test("every 3 months, every 2 years, and the last day of a short month", () => {
  assert.deepEqual(dates(rule({ interval: 3 }), "2026-12-01", "2027-12-31"), [
    "2026-12-07",
    "2027-03-07",
    "2027-06-07",
    "2027-09-07",
    "2027-12-07",
  ]);
  assert.deepEqual(dates(rule({ frequency: "yearly", interval: 2 }), "2026-01-01", "2031-12-31"), [
    "2026-12-07",
    "2028-12-07",
    "2030-12-07",
  ]);
  assert.deepEqual(dates(rule({ interval: 2, day: 31, startDate: "2026-12-31" }), "2026-12-01", "2027-04-30"), [
    "2026-12-31",
    "2027-02-28",
    "2027-04-30",
  ]);
});

test("a recurrence without interval behaves as before", () => {
  assert.equal(dates(rule({}), "2027-01-01", "2027-12-31").length, 12);
  assert.equal(dates(rule({ frequency: "weekly", startDate: "2026-12-07" }), "2026-12-07", "2026-12-31").length, 4);
});

test("labels and payments per year", () => {
  assert.equal(rhythmLabel({ frequency: "weekly", interval: 4 }), "Toutes les 4 semaines");
  assert.equal(rhythmLabel({ frequency: "monthly", interval: 3 }), "Tous les 3 mois");
  assert.equal(rhythmLabel({ frequency: "yearly", interval: 2 }), "Tous les 2 ans");
  assert.equal(rhythmLabel({ frequency: "monthly" }), "Chaque mois");
  assert.equal(periodLabel({ frequency: "weekly", interval: 4 }), "4 semaines");
  assert.equal(periodLabel({ frequency: "yearly" }), "an");
  assert.equal(perYear({ frequency: "weekly", interval: 4 }), 13);
  assert.equal(perYear({ frequency: "monthly", interval: 3 }), 4);
});

test("the next payment never lands on or before today", () => {
  assert.equal(nextAfter("2026-12-07", { frequency: "weekly", interval: 4 }, "2026-12-07"), "2027-01-04");
  // Recorded three weeks late: the next 4-week payment is the one after today.
  assert.equal(nextAfter("2026-11-01", { frequency: "weekly", interval: 4 }, "2026-12-07"), "2026-12-27");
  assert.equal(nextAfter("2026-01-31", { frequency: "monthly" }, "2026-02-01"), "2026-02-28");
  assert.equal(stepDate("2026-12-07", { frequency: "yearly" }), "2027-12-07");
});

test("« Répéter » on a new operation starts a valid recurrence after it", () => {
  const b = emptyBudget();
  const t = {
    id: "t",
    label: "Netflix",
    amount: -1299,
    date: "2026-12-07",
    accountId: "a",
    category: "Abonnements",
    note: "",
    merchantId: "netflix",
  };
  const r = recurrenceFromNewOperation(t, { frequency: "weekly", interval: 4 }, b, "2026-12-07", "r1");
  assert.equal(r.startDate, "2027-01-04");
  assert.equal(r.interval, 4);
  assert.equal(r.merchantId, "netflix");
  assert.equal(recurrenceFromNewOperation(t, { frequency: "monthly" }, b, "2026-12-07", "r2").interval, undefined);
  assert.equal(
    recurrenceFromNewOperation({ ...t, transferId: "x" }, { frequency: "monthly" }, b, "2026-12-07", "r3"),
    null,
  );
  const schema = budgetSchema.shape?.rules ?? null;
  if (schema) {
    assert.equal(schema.safeParse([r]).success, true);
    assert.equal(schema.safeParse([{ ...r, interval: 0 }]).success, false);
    assert.equal(schema.safeParse([{ ...r, interval: 53 }]).success, false);
  }
});
