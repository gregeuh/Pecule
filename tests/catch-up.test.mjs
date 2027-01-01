import test from "node:test";
import assert from "node:assert/strict";
import { accountBalance, emptyBudget, materialize } from "../lib/budget.ts";
import { pause, pauseLabel, recordCatchUp } from "../lib/catch-up.ts";
import { budgetSchema } from "../lib/validation.ts";

const today = "2025-12-22";
function fixture() {
  const b = emptyBudget("Test");
  b.accounts = [
    {
      id: "a",
      name: "Quotidien",
      bank: "",
      type: "current",
      openingBalance: 200000,
      openingDate: "2025-11-01",
      color: "#335cff",
    },
    {
      id: "s",
      name: "Livret",
      bank: "",
      type: "savings",
      openingBalance: 50000,
      openingDate: "2025-11-01",
      color: "#335cff",
    },
  ];
  b.transactions = [
    { id: "t1", label: "Café", amount: -480, date: "2025-12-01", accountId: "a", category: "Restaurants", note: "" },
  ];
  b.rules = [
    {
      id: "loyer",
      label: "Loyer",
      amount: -78000,
      accountId: "a",
      category: "Logement",
      startDate: "2025-11-03",
      endDate: "",
      frequency: "monthly",
      timing: "date",
      day: 3,
      active: true,
      holidays: "none",
      excludedDates: [],
    },
  ];
  return b;
}
let n = 0;
const id = () => `new-${n++}`;
test("a pause counts from the last thing recorded by hand, not from a recurrence", () => {
  const p = pause(materialize(fixture(), today), today);
  assert.equal(p.since, "2025-12-01");
  assert.equal(p.days, 21);
  assert.equal(p.label, "3 semaines");
  assert.deepEqual(p.counted, ["Loyer"]);
  const recent = fixture();
  recent.transactions.push({ ...recent.transactions[0], id: "t2", date: "2025-12-13" });
  assert.equal(pause(recent, today), undefined);
  recent.transactions[1].accountId = "s";
  assert(pause(recent, today));
  assert.equal(pause(emptyBudget(), today), undefined);
});
test("durations read naturally", () => {
  assert.deepEqual([10, 13, 14, 20, 21, 60, 61, 95].map(pauseLabel), [
    "10 jours",
    "13 jours",
    "2 semaines",
    "2 semaines",
    "3 semaines",
    "8 semaines",
    "2 mois",
    "3 mois",
  ]);
});
test("one line brings the account to its real balance, and the pause is over", () => {
  const b = fixture(),
    before = structuredClone(b);
  const gap = 20000 - accountBalance(b, "a", today);
  const next = recordCatchUp(b, [{ accountId: "a", balance: 20000 }], today, id);
  assert.deepEqual(b, before);
  assert.equal(accountBalance(next, "a", today), 20000);
  assert.equal(accountBalance(next, "s", today), 50000);
  const added = next.transactions.filter((t) => t.id.startsWith("new-"));
  assert.deepEqual(
    added.map((t) => [t.label, t.amount, t.category, t.date]),
    [["Dépenses non notées", gap, "Autres", today]],
  );
  assert.equal(pause(next, today), undefined);
  budgetSchema.parse(next);
});
test("remembered purchases are taken out of the gap, never beyond it", () => {
  const b = fixture(),
    balance = accountBalance(b, "a", today) - 10000;
  const known = [{ label: "Courses", category: "Alimentation", amount: 4000 }];
  const next = recordCatchUp(b, [{ accountId: "a", balance, known }], today, id);
  assert.equal(accountBalance(next, "a", today), balance);
  assert.deepEqual(
    next.transactions.slice(1).map((t) => t.amount),
    [-4000, -6000],
  );
  const all = recordCatchUp(b, [{ accountId: "a", balance, known: [{ ...known[0], amount: 10000 }] }], today, id);
  assert.equal(all.transactions.length, 2);
  for (const amount of [10001, 0, -5])
    assert.throws(() => recordCatchUp(b, [{ accountId: "a", balance, known: [{ ...known[0], amount }] }], today, id));
  assert.throws(() => recordCatchUp(b, [{ accountId: "a", balance: balance + 20000, known }], today, id));
});
test("more money than expected is an income, an exact balance adds nothing but ends the pause", () => {
  const b = fixture(),
    now = accountBalance(b, "a", today);
  const more = recordCatchUp(b, [{ accountId: "a", balance: now + 500 }], today, id);
  assert.deepEqual([more.transactions.at(-1).label, more.transactions.at(-1).amount], ["Rentrées non notées", 500]);
  const same = recordCatchUp(b, [{ accountId: "a", balance: now }], today, id);
  assert.equal(same.transactions.length, b.transactions.length);
  assert.equal(pause(same, today), undefined);
  assert.throws(() => recordCatchUp(b, [{ accountId: "gone", balance: 0 }], today, id));
  assert.throws(() => recordCatchUp(b, [{ accountId: "a", balance: 1e12 }], today, id));
});
