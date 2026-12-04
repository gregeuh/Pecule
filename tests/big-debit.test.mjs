import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { bigDebitMessage } from "../lib/big-debit.ts";

const rule = (id, label, amount, day, category) => ({
  id, label, amount, day, category, accountId: "c", startDate: "2026-12-20", endDate: "", frequency: "monthly",
  timing: "date", active: true, holidays: "none", excludedDates: [],
});
const base = (balance) => {
  const b = emptyBudget("QA");
  b.accounts = [{ id: "c", name: "Courant", bank: "", type: "current", openingBalance: balance, openingDate: "2026-01-01", color: "#245af3" }];
  b.rules = [rule("loyer", "Loyer", -78000, 28, "Logement"), rule("netflix", "Netflix", -1349, 28, "Abonnements"), rule("paie", "Salaire", 245000, 31, "Salaire")];
  b.settings.horizon = "salary";
  b.settings.bigDebitAlert = { enabled: true, threshold: 10000, onlyTight: false };
  return b;
};

test("the evening before a big debit: what it is and what will be left", () => {
  const m = bigDebitMessage(base(150000), "2026-12-27");
  assert.match(m.title, /^Demain : Loyer −780\s€$/);
  assert.equal(m.tone, "ok");
  assert.match(m.body, /il vous restera .* jusqu’à la paie\. Tout va bien\./);
  assert.equal(bigDebitMessage(base(150000), "2026-12-26"), null, "nothing big the day after");
});

test("tight and below zero", () => {
  assert.equal(bigDebitMessage(base(80000), "2026-12-27").tone, "tight");
  const negative = bigDebitMessage(base(70000), "2026-12-27");
  assert.equal(negative.tone, "negative");
  assert.match(negative.body, /Le compte passerait à −.*Touchez pour combler avec votre livret\./);
});

test("off, a higher threshold, or only when tight", () => {
  const b = base(150000);
  b.settings.bigDebitAlert.enabled = false;
  assert.equal(bigDebitMessage(b, "2026-12-27"), null);
  b.settings.bigDebitAlert = { enabled: true, threshold: 100000, onlyTight: false };
  assert.equal(bigDebitMessage(b, "2026-12-27"), null, "780 € is under 1 000 €");
  b.settings.bigDebitAlert = { enabled: true, threshold: 10000, onlyTight: true };
  assert.equal(bigDebitMessage(b, "2026-12-27"), null, "all is well");
  assert(bigDebitMessage(base(70000), "2026-12-27"));
  b.settings.bigDebitAlert.threshold = 1000;
  assert.equal(bigDebitMessage({ ...base(150000), settings: { ...base(150000).settings, bigDebitAlert: { enabled: true, threshold: 1000, onlyTight: false } } }, "2026-12-27").title.replace(/\s/g, " "), "Demain : Loyer −780 € et 1 autre prélèvement");
});
