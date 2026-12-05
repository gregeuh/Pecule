import { daysBetween, occurrences, shiftDate, type Budget, type PriceStep, type Rule, type Transaction } from "./budget.ts";
import { shareWord } from "./budget-checks.ts";

/** A fixed debit whose last real payment no longer matches the amount of its recurrence. */
export type PriceChange = {
  /** `price:<rule>:<payment>`: « Ce n’est pas le même prélèvement » is remembered under it. */
  key: string;
  rule: Rule;
  payment: Transaction;
  /** The price Pécule knew (the recurrence's amount) and the one just paid, both negative. */
  from: number;
  to: number;
  /** What the change costs (positive) or saves (negative) over a year. */
  yearly: number;
  /** The first payment of the old price, when the history shows how long it held. */
  since?: string;
};

const LOOK_BACK = 45;
const perYear = (rule: Rule) => (rule.frequency === "weekly" ? 52 : rule.frequency === "yearly" ? 1 : 12);
/** At least 50 centimes: a rounding or a currency change is not a new price. */
const MIN_CHANGE = 50;

/** Real payments of a recurrence: linked to it, or with a word of its name, near one of its dates. */
function payments(b: Budget, rule: Rule, from: string, today: string) {
  // Dates Pécule stopped counting because a real payment replaced them still count as the recurrence's dates.
  const dates = occurrences({ ...rule, excludedDates: [], active: true }, shiftDate(from, -6), shiftDate(today, 6)).map(
    (o) => o.date,
  );
  return b.transactions
    .filter(
      (t) =>
        !t.id.startsWith("r:") &&
        !t.transferId &&
        t.date >= from &&
        t.date <= today &&
        t.accountId === rule.accountId &&
        t.amount < 0 &&
        (t.ruleId === rule.id ||
          (!t.ruleId &&
            (shareWord(rule.bankLabel ?? rule.label, t.bankLabel ?? t.label) || shareWord(rule.label, t.label)) &&
            dates.some((d) => Math.abs(daysBetween(d, t.date)) <= 5))),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/** Fixed debits (subscriptions, box, insurance…) whose price just changed, most recent first. */
export function priceChanges(b: Budget, today: string): PriceChange[] {
  const dismissed = new Set(b.settings.dismissedChecks ?? []);
  const out: PriceChange[] = [];
  for (const rule of b.rules) {
    if (!rule.active || rule.amount >= 0 || rule.toAccountId) continue;
    const paid = payments(b, rule, shiftDate(today, -400), today);
    const last = paid.at(-1);
    if (!last || last.date < shiftDate(today, -LOOK_BACK)) continue;
    const diff = last.amount - rule.amount;
    if (Math.abs(diff) < MIN_CHANGE) continue;
    // Twice or half the price: more likely another purchase at the same shop than a new price.
    const ratio = last.amount / rule.amount;
    if (ratio < 0.5 || ratio > 2) continue;
    const before = paid.slice(0, -1);
    // An amount that changes all the time (electricity on real use, a card top-up…) has no price to watch.
    if (new Set(before.slice(-6).map((t) => t.amount)).size > 2) continue;
    // The previous payment was already at the new price: nothing new.
    if (before.length && before.at(-1)!.amount === last.amount) continue;
    const key = `price:${rule.id}:${last.id}`;
    if (dismissed.has(key)) continue;
    let since: string | undefined;
    for (let i = before.length - 1; i >= 0 && before[i].amount === rule.amount; i--) since = before[i].date;
    out.push({
      key,
      rule,
      payment: last,
      from: rule.amount,
      to: last.amount,
      // A rise of the debit (more negative) is a cost: positive.
      yearly: -diff * perYear(rule),
      ...(since ? { since } : {}),
    });
  }
  return out.sort((x, y) => y.payment.date.localeCompare(x.payment.date));
}

/** « Mettre à jour la récurrence »: the next dates use the new price, and the change is kept in its history. */
export function acceptPriceChange(b: Budget, change: PriceChange, today: string): Budget {
  return {
    ...b,
    rules: b.rules.map((r) => (r.id === change.rule.id ? withPrice(r, change.to, today) : r)),
  };
}

/** A recurrence at a new price, its history extended (also used when its amount is edited by hand). */
export function withPrice(rule: Rule, amount: number, today: string): Rule {
  if (amount === rule.amount) return rule;
  const step: PriceStep = { date: today, from: rule.amount, to: amount };
  return { ...rule, amount, priceHistory: [...(rule.priceHistory ?? []), step].slice(-60) };
}

export type PriceHistoryItem = PriceStep & { rule: Rule; yearly: number };

/** The price changes of the last twelve months, all recurrences together, most recent first. */
export function priceHistory(b: Budget, today: string): PriceHistoryItem[] {
  const from = shiftDate(today, -365);
  return b.rules
    .filter((r) => r.amount < 0 && !r.toAccountId)
    .flatMap((rule) =>
      (rule.priceHistory ?? [])
        .filter((s) => s.date >= from && s.date <= today && s.from < 0 && s.to < 0)
        .map((s) => ({ ...s, rule, yearly: (s.from - s.to) * perYear(rule) })),
    )
    .sort((x, y) => y.date.localeCompare(x.date));
}
