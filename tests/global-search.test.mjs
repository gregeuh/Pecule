import test from "node:test";
import assert from "node:assert/strict";
import { demoBudget } from "../lib/budget.ts";
import { globalSearch, matchesSearch, searchKey, searchSuggestions } from "../lib/global-search.ts";

const today = "2026-11-25";
const budget = () => {
  const b = demoBudget(today);
  b.transactions.push(
    {
      id: "a",
      label: "Café de la gare",
      amount: -480,
      date: "2026-11-20",
      accountId: b.accounts[0].id,
      category: "Restaurants",
      note: "",
    },
    {
      id: "b",
      label: "Café de la gare",
      amount: -480,
      date: "2025-03-02",
      accountId: b.accounts[0].id,
      category: "Restaurants",
      note: "",
    },
    {
      id: "c",
      label: "Billet futur",
      amount: -125000,
      date: "2026-12-20",
      accountId: b.accounts[0].id,
      category: "Loisirs",
      note: "",
    },
    {
      id: "d",
      label: "Prime",
      amount: 125000,
      date: "2026-10-01",
      accountId: b.accounts[0].id,
      category: "Autres revenus",
      note: "",
    },
  );
  return b;
};

test("search ignores accents and case and spans every month, newest first", () => {
  assert.equal(searchKey("ÉPARGNE"), "epargne");
  const r = globalSearch(budget(), "cafe gare", today);
  assert.deepEqual(r.transactions.map((t) => t.id).slice(0, 2), ["a", "b"]);
});

test("amounts match as written in France, without the future", () => {
  const b = budget();
  assert(globalSearch(b, "4,80", today).transactions.some((t) => t.id === "a"));
  assert(globalSearch(b, "4.8", today).transactions.some((t) => t.id === "a"));
  const big = globalSearch(b, "1 250", today).transactions.map((t) => t.id);
  assert(big.includes("d"));
  assert(!big.includes("c"), "an operation after today is not listed");
});

test("recurrences, goals and accounts are found; empty queries return nothing", () => {
  const b = budget();
  const rule = b.rules[0],
    goal = b.goals[0],
    account = b.accounts[0];
  assert(globalSearch(b, rule.label, today).rules.some((r) => r.id === rule.id));
  assert(globalSearch(b, goal.name, today).goals.some((g) => g.id === goal.id));
  assert(globalSearch(b, account.name, today).accounts.some((a) => a.id === account.id));
  const one = globalSearch(b, "c", today).transactions;
  assert(
    one.some((t) => t.id === "a"),
    "one letter already finds « Café de la gare »",
  );
  assert.equal(globalSearch(b, "   ", today).rules.length, 0);
});

test("results are capped and the rest is counted", () => {
  const b = budget();
  for (let i = 0; i < 40; i++)
    b.transactions.push({
      id: "x" + i,
      label: "Boulangerie",
      amount: -120,
      date: "2026-09-01",
      accountId: b.accounts[0].id,
      category: "Alimentation",
      note: "",
    });
  const r = globalSearch(b, "boulangerie", today, 25);
  assert.equal(r.transactions.length, 25);
  assert(r.moreTransactions >= 15);
});

test("one letter matches the start of a word only", () => {
  assert.equal(matchesSearch("c", ["Café de la gare"]), true);
  assert.equal(matchesSearch("c", ["Le café"]), true);
  assert.equal(matchesSearch("c", ["Monoprix"]), false, "« c » inside a word is not enough");
  assert.equal(matchesSearch("af", ["Café"]), true, "two letters can be anywhere");
});

test("suggestions complete the typed letters, most used labels first, then categories and accounts", () => {
  const b = budget();
  const s = searchSuggestions(b, "caf", today);
  assert.equal(s[0].text, "Café de la gare");
  assert.equal(s[0].kind, "label");
  assert.equal(s[0].count, 2, "both past « Café de la gare » counted, the future one is not an operation yet");
  assert.deepEqual([s[0].start, s[0].length], [0, 3]);
  const later = searchSuggestions(b, "gar", today).find((x) => x.text === "Café de la gare");
  assert.deepEqual([later.start, later.length], [11, 3], "a later word is shown where it is");
  const cat = searchSuggestions(b, "restau", today);
  assert(cat.some((x) => x.text === "Restaurants" && x.kind === "category"));
  const account = b.accounts[0];
  assert(searchSuggestions(b, account.name.slice(0, 3), today, 20).some((x) => x.text === account.name));
  assert.equal(searchSuggestions(b, "Café de la gare", today).length, 0, "a name typed in full is not suggested again");
  assert.deepEqual(searchSuggestions(b, "4,8", today), [], "no suggestion for an amount");
  assert.deepEqual(searchSuggestions(b, "  ", today), []);
  assert(searchSuggestions(b, "c", today).length <= 4);
});
