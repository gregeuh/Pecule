import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { emptySearchMemory, frequentItems, parseSearchMemory, rememberOpen, rememberQuery, searchShortcuts } from "../lib/search-memory.ts";

test("recent searches: newest first, five at most, no duplicates", () => {
  let m = emptySearchMemory();
  for (const q of ["loyer", "Café", "a", "cafe"]) m = rememberQuery(m, q);
  assert.deepEqual(m.recent, ["cafe", "loyer"], "too short ignored, Café and cafe are the same");
  for (const q of ["un", "deux", "trois", "quatre", "cinq"]) m = rememberQuery(m, q);
  assert.equal(m.recent.length, 5);
  assert.equal(m.recent[0], "cinq");
});

test("often opened: the most opened first, only what still exists", () => {
  const b = emptyBudget("QA");
  b.goals = [{ id: "g", name: "Escapade", target: 1, saved: 0, monthly: 0, color: "", icon: "", deadline: "" }];
  b.rules = [{ id: "r", label: "Loyer", amount: -1, accountId: "a", category: "Logement", startDate: "2026-01-01", endDate: "", frequency: "monthly", timing: "date", day: 1, active: true, holidays: "none", excludedDates: [] }];
  let m = emptySearchMemory();
  m = rememberOpen(m, "rule", "r");
  m = rememberOpen(m, "goal", "g");
  m = rememberOpen(m, "goal", "g");
  m = rememberOpen(m, "transaction", "gone");
  assert.deepEqual(frequentItems(m, b), [{ kind: "goal", id: "g", label: "Escapade" }, { kind: "rule", id: "r", label: "Loyer" }]);
});

test("shortcuts: the categories used most this month", () => {
  const b = emptyBudget("QA");
  const t = (id, category, date) => ({ id, label: id, amount: -100, date, accountId: "a", category, note: "" });
  b.transactions = [t("1", "Restaurants", "2026-12-02"), t("2", "Restaurants", "2026-12-03"), t("3", "Transport", "2026-12-03"), t("4", "Loisirs", "2026-11-30")];
  assert.deepEqual(searchShortcuts(b, "2026-12-04"), ["Restaurants", "Transport"]);
});

test("a broken stored value gives an empty memory", () => {
  assert.deepEqual(parseSearchMemory("{oops"), emptySearchMemory());
  assert.deepEqual(parseSearchMemory(JSON.stringify({ recent: ["ok", 3], opened: [{ kind: "x", id: "a", count: 1 }] })), { recent: ["ok"], opened: [] });
});
