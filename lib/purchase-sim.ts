import { DAILY_COMFORT_CENTS } from "./available-signal.ts";
import {
  accountBalance,
  dateISO,
  futureTransactions,
  materialize,
  overview,
  parseDate,
  shiftDate,
  type Budget,
} from "./budget.ts";
import { envelopes } from "./savings.ts";

const up = (cents: number, step: number) => Math.ceil(cents / step) * step;
export type PurchaseWhen = "now" | "pay";
export type PurchaseTone = "good" | "tight" | "no";

/** The planned balance of one account, day by day until `to`: its lowest point, the day, and the expense that day. */
function lowestPoint(budget: Budget, accountId: string, from: string, to: string) {
  const b = materialize(budget, from);
  let balance = accountBalance(budget, accountId, from);
  let lowest = { amount: balance, date: from, cause: undefined as string | undefined };
  const days = new Map<string, { amount: number; label: string }[]>();
  for (const t of futureTransactions(b, shiftDate(from, 1), to))
    if (t.accountId === accountId) days.set(t.date, [...(days.get(t.date) ?? []), t]);
  for (const [day, rows] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
    balance += rows.reduce((s, t) => s + t.amount, 0);
    if (balance < lowest.amount)
      lowest = { amount: balance, date: day, cause: [...rows].sort((x, y) => x.amount - y.amount)[0]?.label };
  }
  return lowest;
}

/** Records nothing: the budget as if the purchase were made on `date` from `accountId`. */
const withPurchase = (budget: Budget, amount: number, date: string, accountId: string): Budget => ({
  ...budget,
  transactions: [
    ...budget.transactions,
    { id: "simulation", label: "Simulation", amount: -amount, date, accountId, category: "Autres", note: "" },
  ],
});

/**
 * « Est-ce que je peux me le permettre ? »: what would be left until the pay (the same calculation as « Ce qu'il
 * vous reste »), per day, whether the account would go below zero, and, when it is tight, the other ways to pay.
 */
export function simulatePurchase(budget: Budget, today: string, amount: number, when: PurchaseWhen, accountId: string) {
  const result = outcome(budget, today, amount, when, accountId);
  if (result.tone === "good" || amount <= 0) return { ...result, alternatives: null };
  return { ...result, alternatives: alternatives(budget, today, amount, accountId, result) };
}

/** The answer itself: what is left, per day, the lowest point. */
function outcome(budget: Budget, today: string, amount: number, when: PurchaseWhen, accountId: string) {
  const o = overview(budget, today);
  const payday = o.salary?.date ?? null;
  const date = when === "pay" && payday ? payday : today;
  const before = overview(budget, date);
  const after = overview(withPurchase(budget, amount, date, accountId), date);
  const comfort =
    Number.isSafeInteger(budget.settings.dailyComfortCents) && budget.settings.dailyComfortCents! > 0
      ? budget.settings.dailyComfortCents!
      : DAILY_COMFORT_CENTS;
  const rest = after.available;
  const tone: PurchaseTone = rest >= comfort * after.days ? "good" : rest >= 0 ? "tight" : "no";
  const low = lowestPoint(withPurchase(budget, amount, date, accountId), accountId, date, after.end);
  const result = {
    amount,
    when: date === today ? ("now" as const) : ("pay" as const),
    date,
    payday,
    end: after.end,
    untilPay: budget.settings.horizon === "salary" && !!o.salary,
    before: before.available,
    rest,
    days: after.days,
    dailyBefore: before.daily,
    daily: after.daily,
    comfort,
    tone,
    lowest: low.amount < 0 ? low : null,
  };
  return result;
}

/** The other ways, each with its own figure. */
function alternatives(
  budget: Budget,
  today: string,
  amount: number,
  accountId: string,
  result: ReturnType<typeof outcome>,
) {
  const payday = result.payday;
  const savings = budget.accounts
    .filter((a) => a.type === "savings" && a.openingDate <= today)
    .map((a) => ({ account: a, balance: accountBalance(budget, a.id, today) }))
    .sort((x, y) => y.balance - x.balance)[0];
  const fromSavings =
    savings && savings.balance >= amount
      ? {
          accountId: savings.account.id,
          name: savings.account.name,
          before: savings.balance,
          after: savings.balance - amount,
          free: envelopes(budget, savings.account, today).free,
        }
      : null;
  const wait = result.when === "now" && payday ? outcome(budget, today, amount, "pay", accountId) : null;
  const installment = up(amount / 3, 100);
  const split = {
    monthly: installment,
    rest: overview(withPurchase(budget, installment, today, accountId), today).available,
  };
  const months = 4;
  const ready = parseDate(today);
  const goal = {
    monthly: up(amount / months, 500),
    ready: dateISO(new Date(ready.getFullYear(), ready.getMonth() + months, 1, 12)),
  };
  return {
    fromSavings,
    wait: wait ? { rest: wait.rest, daily: wait.daily, date: wait.date } : null,
    split,
    goal,
  };
}
export type PurchaseSimulation = ReturnType<typeof simulatePurchase>;
