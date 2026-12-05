import { DAILY_COMFORT_CENTS } from "./available-signal.ts";
import { accountBalance, futureTransactions, materialize, money, overview, shiftDate, type Budget } from "./budget.ts";

export type BigDebitMessage = { title: string; body: string; tone: "ok" | "tight" | "negative" };

/**
 * « Prévenir la veille d'un gros prélèvement »: the evening before a planned debit at or above the chosen amount,
 * what it is and what will be left after it. Null when the setting is off or nothing big is planned tomorrow
 * (or, with « seulement si le compte devient juste », when all is well).
 */
export function bigDebitMessage(budget: Budget, today: string): BigDebitMessage | null {
  const alert = budget.settings.bigDebitAlert;
  if (!alert?.enabled) return null;
  const tomorrow = shiftDate(today, 1);
  const current = new Set(budget.accounts.filter((a) => a.type !== "savings").map((a) => a.id));
  const b = materialize(budget, today);
  const planned = futureTransactions(b, tomorrow, tomorrow).filter(
    (t) => current.has(t.accountId) && t.amount <= -alert.threshold,
  );
  if (!planned.length) return null;
  const main = [...planned].sort((x, y) => x.amount - y.amount)[0];
  // The account's balance once everything planned until tomorrow has gone through.
  const after =
    accountBalance(budget, main.accountId, today) +
    futureTransactions(b, shiftDate(today, 1), tomorrow)
      .filter((t) => t.accountId === main.accountId)
      .reduce((s, t) => s + t.amount, 0);
  const o = overview(budget, today);
  const comfort =
    Number.isSafeInteger(budget.settings.dailyComfortCents) && budget.settings.dailyComfortCents! > 0
      ? budget.settings.dailyComfortCents!
      : DAILY_COMFORT_CENTS;
  const tone = after < 0 ? "negative" : o.daily < comfort ? "tight" : "ok";
  if (alert.onlyTight && tone === "ok") return null;
  const others = planned.length - 1;
  const title = `Demain : ${main.label} ${money(main.amount, false, true)}${
    others ? ` et ${others} autre${others > 1 ? "s" : ""} prélèvement${others > 1 ? "s" : ""}` : ""
  }`;
  const until = budget.settings.horizon === "salary" && o.salary ? "jusqu’à la paie" : "jusqu’à la fin du mois";
  const body =
    tone === "negative"
      ? `Le compte passerait à ${money(after, false, true)}. Touchez pour combler avec votre livret.`
      : tone === "tight"
        ? `Après lui, il vous restera ${money(Math.max(0, o.available), false)} ${until}, soit ${money(o.daily, false)} par jour.`
        : `Après lui, il vous restera ${money(Math.max(0, o.available), false)} ${until}. Tout va bien.`;
  return { title, body, tone };
}
