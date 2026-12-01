import test from "node:test";
import assert from "node:assert/strict";
import { emptyBudget } from "../lib/budget.ts";
import { untilPayday } from "../lib/until-payday.ts";
import { goalForecast } from "../lib/goal-forecast.ts";

const rule = (id, label, amount, day, category, extra = {}) => ({
  id, label, amount, day, category, accountId: "c", startDate: "2026-01-01", endDate: "", frequency: "monthly",
  timing: "date", active: true, holidays: "none", excludedDates: [], ...extra,
});

test("D'ici la paie: recurring payments until the pay, by date and by category", () => {
  const b = emptyBudget("QA");
  b.accounts = [
    { id: "c", name: "Courant", bank: "", type: "current", openingBalance: 100000, openingDate: "2026-01-01", color: "#245af3" },
    { id: "s", name: "Livret", bank: "", type: "savings", openingBalance: 0, openingDate: "2026-01-01", color: "#f4ac36" },
  ];
  b.rules = [
    rule("loyer", "Loyer", -78000, 28, "Logement"),
    rule("elec", "Électricité", -6400, 2, "Factures"),
    rule("netflix", "Netflix", -1349, 4, "Abonnements"),
    rule("gym", "Salle", -2999, 10, "Loisirs"),
    rule("paie", "Salaire", 245000, 31, "Salaire"),
    rule("epargne", "Vers le livret", 10000, 15, "Épargne", { accountId: "s" }),
  ];
  const a = untilPayday(b, "2026-12-01");
  assert.equal(a.salary.date, "2026-12-31");
  assert.deepEqual(a.items.map((t) => t.label), ["Électricité", "Netflix", "Salle", "Loyer"]);
  assert.equal(a.total, 78000 + 6400 + 1349 + 2999);
  assert.deepEqual(a.parts.map((p) => p.category), ["Logement", "Factures", "Loisirs", "Autres"]);
  assert.equal(a.weekEnd, "2026-12-06", "Tuesday 1st → Sunday 6th");
});

test("goal forecast: ready month, late, per month to reach a date", () => {
  const today = "2026-12-01";
  assert.equal(goalForecast({ target: 200000, saved: 125000, monthly: 12500, deadline: "" }, today).text, "Prêt en juin 2027 à 125 €/mois");
  const late = goalForecast({ target: 300000, saved: 90000, monthly: 10000, deadline: "2028-07-01" }, today);
  assert.deepEqual(late, { text: "En retard de 2 mois", tone: "late" });
  assert.equal(goalForecast({ target: 120000, saved: 0, monthly: 0, deadline: "2027-12-01" }, today).text, "100 €/mois pour décembre 2027");
  assert.equal(goalForecast({ target: 1000, saved: 1000, monthly: 0, deadline: "" }, today).text, "Objectif atteint");
  assert.equal(goalForecast({ target: 0, saved: 0, monthly: 0, deadline: "" }, today).text, "Sans montant visé");
});
