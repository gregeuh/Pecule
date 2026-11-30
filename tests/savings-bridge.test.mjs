import test from "node:test";
import assert from "node:assert/strict";
import { accountBalance, emptyBudget } from "../lib/budget.ts";
import {
  BRIDGE_NOTE,
  bridgeOutstanding,
  recordBridgeRepay,
  recordSavingsBridge,
  savingsBridge,
} from "../lib/savings-bridge.ts";

const today = "2026-12-20";
const base = () => {
  const b = emptyBudget("QA");
  b.accounts = [
    { id: "c", name: "Compte du quotidien", bank: "", type: "current", openingBalance: 50000, openingDate: "2026-01-01", color: "#245af3" },
    { id: "s", name: "Livret", bank: "", type: "savings", openingBalance: 425000, openingDate: "2026-01-01", color: "#f4ac36" },
  ];
  b.goals = [
    { id: "g", accountId: "s", name: "Escapade", target: 200000, saved: 125000, monthly: 0, color: "#6b4bd1", icon: "", deadline: "2027-06-01" },
  ];
  b.transactions = [
    { id: "loyer", label: "Loyer", amount: -78000, date: "2026-12-28", accountId: "c", category: "Logement", note: "" },
    { id: "paie", label: "Salaire", amount: 245000, date: "2026-12-31", accountId: "c", category: "Salaire", note: "" },
  ];
  return b;
};

test("advises a top-up only when the current account would go below zero", () => {
  const b = base();
  const bridge = savingsBridge(b, today);
  assert(bridge);
  assert.equal(bridge.lowest, -28000);
  assert.equal(bridge.lowestDate, "2026-12-28");
  assert.equal(bridge.cause, "Loyer");
  assert.equal(bridge.firstNegative, "2026-12-28");
  assert.equal(bridge.by, "2026-12-27");
  assert.equal(bridge.source.id, "s");
  assert.equal(bridge.options[0].amount, 28000, "just enough, rounded to 10 €");
  assert(bridge.options.every((o, i, all) => !i || o.amount > all[i - 1].amount), "growing amounts");
  assert.equal(bridge.free, 300000, "the goal's share is kept apart");

  b.transactions[0].amount = -40000;
  assert.equal(savingsBridge(b, today), null, "no advice when the balance stays positive");
});

test("the transfer comes before the first day below zero, and covers the lowest one", () => {
  const b = base();
  b.transactions.push({ id: "tot", label: "Réparation", amount: -60000, date: "2026-12-22", accountId: "c", category: "Autres", note: "" });
  const bridge = savingsBridge(b, today);
  assert.equal(bridge.firstNegative, "2026-12-22");
  assert.equal(bridge.by, "2026-12-21");
  assert.equal(bridge.lowestDate, "2026-12-28");
  assert.equal(bridge.options[0].amount, 88000);
  let n = 0;
  const after = recordSavingsBridge(b, bridge, bridge.options[0].amount, bridge.by, true, () => `id${n++}`);
  assert.equal(savingsBridge(after, today), null, "covered all the way to the pay");
});

test("no advice without enough savings", () => {
  const b = base();
  b.accounts[1].openingBalance = 10000;
  assert.equal(savingsBridge(b, today), null);
});

test("the top-up is a transfer, remembered until it is put back", () => {
  const b = base();
  const bridge = savingsBridge(b, today);
  let n = 0;
  const id = () => `id${n++}`;
  const after = recordSavingsBridge(b, bridge, 28000, bridge.by, true, id);
  const pair = after.transactions.filter((t) => t.note === BRIDGE_NOTE);
  assert.equal(pair.length, 2);
  assert.equal(pair[0].transferId, pair[1].transferId);
  assert.equal(savingsBridge(after, today), null, "no more advice once covered");
  assert.equal(bridgeOutstanding(after, "2026-12-26"), null, "not counted before its date");
  const owed = bridgeOutstanding(after, "2026-12-31");
  assert.equal(owed.amount, 28000);
  const back = recordBridgeRepay(after, owed, owed.to, "2026-12-31", id);
  assert.equal(bridgeOutstanding(back, "2026-12-31"), null, "put back");
  assert.equal(accountBalance(back, "s", "2026-12-31"), 425000);
});

test("without the reminder, nothing is proposed at the next pay", () => {
  const b = base();
  const bridge = savingsBridge(b, today);
  let n = 0;
  const after = recordSavingsBridge(b, bridge, 28000, bridge.by, false, () => `id${n++}`);
  assert.equal(bridgeOutstanding(after, "2026-12-31"), null);
});
