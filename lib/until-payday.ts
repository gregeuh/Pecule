import { dateISO, futureTransactions, materialize, overview, parseDate, shiftDate, type Budget, type Transaction } from "./budget.ts";

export type PaydayAgenda = {
  /** The coming pay, if a salary is planned (else the period ends with the month). */
  salary?: Transaction;
  end: string;
  /** Recurring payments still to leave the current accounts, by date. */
  items: Transaction[];
  total: number;
  /** The three biggest categories, then the rest together. */
  parts: { category: string; amount: number }[];
  /** Last day of « Cette semaine » (Sunday). */
  weekEnd: string;
};

/**
 * « D'ici la paie »: what the recurrences will still take from the current accounts until the next pay
 * (or the end of the month), and how it splits.
 */
export function untilPayday(budget: Budget, today: string): PaydayAgenda {
  const o = overview(budget, today);
  const current = new Set(budget.accounts.filter((a) => a.type !== "savings").map((a) => a.id));
  const end = o.salary ? o.salary.date : dateISO(new Date(parseDate(today).getFullYear(), parseDate(today).getMonth() + 1, 0, 12));
  const items = futureTransactions(materialize(budget, today), shiftDate(today, 1), end).filter(
    (t) => t.amount < 0 && current.has(t.accountId) && !!t.ruleId,
  );
  const total = -items.reduce((s, t) => s + t.amount, 0);
  const byCategory = new Map<string, number>();
  for (const t of items) byCategory.set(t.category, (byCategory.get(t.category) ?? 0) - t.amount);
  const sorted = [...byCategory].sort((a, b) => b[1] - a[1]);
  const parts = sorted.slice(0, 3).map(([category, amount]) => ({ category, amount }));
  const rest = sorted.slice(3).reduce((s, [, amount]) => s + amount, 0);
  if (rest > 0) parts.push({ category: "Autres", amount: rest });
  const weekday = (parseDate(today).getDay() + 6) % 7;
  return { salary: o.salary, end, items, total, parts, weekEnd: shiftDate(today, 6 - weekday) };
}
