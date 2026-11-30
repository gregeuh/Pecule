import test from "node:test";
import assert from "node:assert/strict";
import { daysLeftLabel, monthBefore, payPeriod } from "../lib/pay-period.ts";

test("one month before stays inside the shorter month", () => {
  assert.equal(monthBefore("2026-11-30"), "2026-10-30");
  assert.equal(monthBefore("2026-03-31"), "2026-02-28");
  assert.equal(monthBefore("2028-03-31"), "2028-02-29");
  assert.equal(monthBefore("2027-01-15"), "2026-12-15");
});

test("until the pay: from the last pay to the next one", () => {
  const p = payPeriod("2026-11-28", "2026-11-30");
  assert.equal(p.start, "2026-10-30");
  assert.equal(p.daysLeft, 2);
  assert.ok(p.progress > 0.9 && p.progress < 1);
  const early = payPeriod("2026-11-18", "2026-11-30");
  assert.equal(early.daysLeft, 12);
  assert.ok(early.progress > 0.55 && early.progress < 0.65);
  assert.equal(payPeriod("2026-10-30", "2026-11-30").progress, 0, "the day of the last pay starts the bar");
});

test("until the end of the month: from the 1st to the last day", () => {
  const p = payPeriod("2026-11-29", null);
  assert.equal(p.start, "2026-11-01");
  assert.equal(p.end, "2026-11-30");
  assert.equal(p.daysLeft, 1);
  assert.equal(payPeriod("2026-11-30", null).daysLeft, 0);
  assert.equal(payPeriod("2026-11-30", null).progress, 1);
  assert.equal(payPeriod("2026-02-01", null).progress, 0);
});

test("days left read naturally", () => {
  assert.equal(daysLeftLabel(0), "aujourd’hui");
  assert.equal(daysLeftLabel(1), "demain");
  assert.equal(daysLeftLabel(2), "dans 2 jours");
});
