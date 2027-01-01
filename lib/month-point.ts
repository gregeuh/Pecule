import { doubleCounts, duplicateRules } from "./budget-checks.ts";
import {
  dateISO,
  parseDate,
  shiftDate,
  statementCoverage,
  STATEMENT_DELAY,
  type Account,
  type Budget,
} from "./budget.ts";
import { monthReview, previousMonthOf, type MonthReview } from "./month-review.ts";
import { priceChanges } from "./price-change.ts";
import { notOnStatement } from "./statement-check.ts";

/** Remembered with the answered checks, so the month is settled on every device (`dismissCheck(b, pointKey(month))`). */
export const pointKey = (month: string) => `month:${month}`;
/** After this day the month's point is no longer offered: what it held shows on the home again. */
const LAST_DAY = 15;

/** « Votre point de décembre »: in the first half of a month, the month before, until it is settled. */
export function pointToOffer(b: Budget, today: string): MonthReview | null {
  if (Number(today.slice(8)) > LAST_DAY) return null;
  const month = previousMonthOf(today.slice(0, 7));
  if (b.settings.dismissedChecks?.includes(pointKey(month))) return null;
  const review = monthReview(b, month);
  return review.count > 0 ? review : null;
}

/** The Sunday to be reminded on, or null when it comes too late for this month's point. */
export function reminderSunday(today: string): string | null {
  const sunday = shiftDate(today, 7 - parseDate(today).getDay());
  return sunday.slice(0, 7) === today.slice(0, 7) && Number(sunday.slice(8)) <= LAST_DAY ? sunday : null;
}

/** The first day of the next point, the month after the one where this one is settled. */
export const nextPoint = (today: string) => {
  const d = parseDate(today);
  return dateISO(new Date(d.getFullYear(), d.getMonth() + 1, 1, 12));
};

export type PointAccount = { account: Account; until?: string; complete: boolean };

/** The everyday accounts, with how far their statement goes. The last days of a month can still be on their way. */
export function pointAccounts(b: Budget, month: string): PointAccount[] {
  const d = parseDate(`${month}-01`);
  const enough = shiftDate(dateISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)), -STATEMENT_DELAY);
  return b.accounts
    .filter((a) => a.type !== "savings" && a.openingDate.slice(0, 7) <= month)
    .map((account) => {
      const until = statementCoverage(b, account.id)?.to;
      return { account, until, complete: !!until && until >= enough };
    });
}

/** Statements still to import. An account never fed by a statement is kept by hand: it is not waited for. */
export const statementsToImport = (b: Budget, month: string) =>
  pointAccounts(b, month).filter((a) => a.until && !a.complete);

/** What deserves a look: recurrences in double, payments counted twice, missing from the statement, new prices. */
export function thingsToCheck(b: Budget, today: string, priceWaits: (key: string) => boolean = () => false) {
  const prices = priceChanges(b, today).filter((c) => !priceWaits(c.key));
  const checks = duplicateRules(b).length + doubleCounts(b, today).length + (notOnStatement(b).length ? 1 : 0);
  return { prices, checks, total: checks + prices.length };
}
