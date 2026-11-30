import { dateISO, daysBetween, parseDate } from "./budget.ts";

/** The same day one month earlier, kept inside that month (31 March → 28 or 29 February). */
export function monthBefore(date: string): string {
  const d = parseDate(date);
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() - 1, 1, 12);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0, 12).getDate();
  target.setDate(Math.min(day, last));
  return dateISO(target);
}

/**
 * Where today sits in the current period, for the thin bar under « Ce qu'il vous reste ».
 * Until the pay: from the last pay (one month before the next one) to the next pay.
 * Until the end of the month: from the 1st to the last day of the month.
 */
export function payPeriod(today: string, nextPayday: string | null) {
  const end = nextPayday ?? dateISO(new Date(parseDate(today).getFullYear(), parseDate(today).getMonth() + 1, 0, 12));
  const start = nextPayday ? monthBefore(nextPayday) : today.slice(0, 8) + "01";
  const length = Math.max(1, daysBetween(start, end));
  const daysLeft = Math.max(0, daysBetween(today, end));
  const progress = Math.min(1, Math.max(0, daysBetween(start, today) / length));
  return { start, end, daysLeft, progress };
}

/** « dans 2 jours », « demain », « aujourd’hui ». */
export function daysLeftLabel(daysLeft: number): string {
  if (daysLeft <= 0) return "aujourd’hui";
  if (daysLeft === 1) return "demain";
  return `dans ${daysLeft} jours`;
}
