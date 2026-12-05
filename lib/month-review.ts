import { DAILY_COMFORT_CENTS } from "./available-signal.ts";
import { accountBalance, dateISO, money, parseDate, shiftDate, type Budget, type Transaction } from "./budget.ts";
import { monthlyBrief } from "./monthly-brief.ts";

const up = (cents: number, step: number) => Math.ceil(cents / step) * step;
export const monthName = (month: string, withYear = false) =>
  parseDate(`${month}-01`).toLocaleDateString("fr-FR", { month: "long", ...(withYear ? { year: "numeric" } : {}) });
export const previousMonthOf = (month: string) => {
  const d = parseDate(`${month}-01`);
  return dateISO(new Date(d.getFullYear(), d.getMonth() - 1, 1, 12)).slice(0, 7);
};
const lastDay = (month: string) => {
  const d = parseDate(`${month}-01`);
  return dateISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12));
};

export type MonthReviewAdvice =
  | { kind: "limit"; category: string; amount: number; spent: number; rise: number }
  | { kind: "cushion"; monthly: number; savingsAccountId: string };

/**
 * Le bilan d'un mois terminé (maquettes « bilan de fin de mois »): what was spent against the month before, what was
 * put aside, what was left before the pay, the categories that moved most, the goals, the fixed payments, and one
 * piece of advice. A month where a current account went below zero is « un mois serré », told calmly.
 */
export function monthReview(budget: Budget, month: string) {
  const end = lastDay(month);
  const previousMonth = previousMonthOf(month);
  const brief = monthlyBrief(budget, month, end);
  const spent = brief.current.total,
    previousSpent = brief.previous.total;
  const current = budget.accounts.filter((a) => a.type !== "savings");
  const savings = budget.accounts.filter((a) => a.type === "savings");
  const inMonth = (t: Transaction) => t.date.startsWith(month);
  const isSavings = (id: string) => savings.some((a) => a.id === id);
  const income = budget.transactions
    .filter((t) => inMonth(t) && t.amount > 0 && !t.transferId && current.some((a) => a.id === t.accountId))
    .reduce((s, t) => s + t.amount, 0);
  // Put aside: transfers into a savings account, and contributions to a goal followed apart.
  const saved = budget.transactions
    .filter((t) => inMonth(t) && t.transferId && (isSavings(t.accountId) || (t.goalId && t.amount > 0)))
    .reduce((s, t) => s + t.amount, 0);

  // The lowest point of each current account during the month.
  let lowest: { amount: number; date: string; account: string } | null = null;
  for (const a of current) {
    const days = new Set(budget.transactions.filter((t) => t.accountId === a.id && inMonth(t)).map((t) => t.date));
    for (const day of [...days].sort()) {
      const balance = accountBalance(budget, a.id, day);
      if (balance < 0 && (!lowest || balance < lowest.amount)) lowest = { amount: balance, date: day, account: a.name };
    }
  }
  // What was left: the day before the month's pay, or on its last day.
  const salary = budget.transactions
    .filter((t) => inMonth(t) && t.amount > 0 && t.category === "Salaire" && current.some((a) => a.id === t.accountId))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const leftDate = salary ? shiftDate(salary.date, -1) : end;
  const left = current.reduce((s, a) => s + accountBalance(budget, a.id, leftDate), 0);

  const changes = brief.changes.filter((c) => Math.abs(c.difference) >= 500);
  const goals = budget.goals
    .map((g) => ({
      id: g.id,
      name: g.name,
      gained: budget.transactions
        .filter((t) => inMonth(t) && t.goalId === g.id && t.amount > 0)
        .reduce((s, t) => s + t.amount, 0),
      percent: g.target > 0 ? Math.min(100, Math.floor((g.saved / g.target) * 100)) : null,
    }))
    .filter((g) => g.gained > 0);

  const difference = spent - previousSpent;
  const prev = monthName(previousMonth);
  const verdict = lowest ? "tight" : brief.comparable && difference > 0 && saved <= 0 ? "neutral" : "good";
  const title = verdict === "tight" ? "Un mois serré" : verdict === "neutral" ? "Un mois plus chargé" : "Mois réussi";
  const savedPart = saved > 0 ? `mis ${money(saved, false)} de côté` : "";
  const sentence =
    verdict === "tight"
      ? `Le ${lowest!.account} est passé à ${money(lowest!.amount, false)} le ${parseDate(lowest!.date).getDate()}. Ça arrive : voici d’où ça vient.`
      : verdict === "neutral"
        ? `Vous avez dépensé ${money(difference, false)} de plus qu’en ${prev}.`
        : brief.comparable && difference < 0
          ? `Vous avez dépensé ${money(-difference, false)} de moins qu’en ${prev}${savedPart ? ` et ${savedPart}` : ""}.`
          : savedPart
            ? `Vous avez ${savedPart}.`
            : `Vos dépenses sont restées stables.`;

  // A tight month: the biggest expense, and what the month would have looked like without it.
  const biggest = budget.transactions
    .filter((t) => inMonth(t) && t.amount < 0 && !t.transferId && current.some((a) => a.id === t.accountId))
    .sort((a, b) => a.amount - b.amount)[0];
  const causes =
    verdict === "tight"
      ? {
          biggest: biggest ? { label: biggest.label, amount: biggest.amount } : null,
          increase: changes.find((c) => c.difference > 0) ?? null,
          without: biggest && lowest!.amount - biggest.amount > 0 ? lowest!.amount - biggest.amount : null,
        }
      : null;

  let advice: MonthReviewAdvice | null = null;
  if (verdict === "tight" && savings[0]) advice = { kind: "cushion", monthly: 3000, savingsAccountId: savings[0].id };
  else {
    const rise = changes.find(
      (c) => c.difference >= 2000 && c.previous > 0 && !(budget.settings.categoryLimits ?? {})[c.category],
    );
    if (rise)
      advice = {
        kind: "limit",
        category: rise.category,
        amount: up(rise.previous, 1000),
        spent: rise.amount,
        rise: rise.difference,
      };
  }
  const comfort = budget.settings.dailyComfortCents ?? DAILY_COMFORT_CENTS;
  return {
    month,
    previousMonth,
    count: brief.current.count,
    comparable: brief.comparable,
    spent,
    previousSpent,
    difference,
    income,
    saved: Math.max(0, saved),
    left,
    leftLabel: salary ? "avant la paie" : "en fin de mois",
    lowest,
    changes,
    goals,
    recurring: brief.subscriptions,
    recurringLabels: brief.recurringLabels,
    categories: brief.current.categories.map((c) => ({
      ...c,
      previous: brief.previous.categories.find((p) => p.category === c.category)?.amount ?? 0,
    })),
    verdict,
    title,
    sentence,
    causes,
    advice,
    comfort,
  } as const;
}
export type MonthReview = ReturnType<typeof monthReview>;

/** Du 1er au 7 du mois, l'accueil propose le bilan du mois qui vient de finir (s'il a des dépenses). */
export function reviewToOffer(budget: Budget, today: string) {
  if (Number(today.slice(8)) > 7) return null;
  const month = previousMonthOf(today.slice(0, 7));
  const review = monthReview(budget, month);
  return review.count > 0 ? review : null;
}
