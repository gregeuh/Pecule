import { dateISO, parseDate, shiftDate, type Rule } from "./budget.ts";

/** How often a recurrence comes back: every `interval` weeks, months or years (1 when absent). */
export type Rhythm = Pick<Rule, "frequency"> & { interval?: number };

export const MAX_INTERVAL = 52;
export const intervalOf = (r: Rhythm) => Math.min(MAX_INTERVAL, Math.max(1, Math.round(r.interval ?? 1)));

/** « Chaque semaine », « Toutes les 4 semaines », « Tous les 3 mois », « Chaque année », « Tous les 2 ans ». */
export function rhythmLabel(r: Rhythm) {
  const n = intervalOf(r);
  if (r.frequency === "weekly") return n === 1 ? "Chaque semaine" : `Toutes les ${n} semaines`;
  if (r.frequency === "yearly") return n === 1 ? "Chaque année" : `Tous les ${n} ans`;
  return n === 1 ? "Chaque mois" : `Tous les ${n} mois`;
}

/** The period after « / » in « 12,99 € / mois »: « semaine », « 4 semaines », « 3 mois », « an ». */
export function periodLabel(r: Rhythm) {
  const n = intervalOf(r);
  const unit =
    r.frequency === "weekly"
      ? n === 1
        ? "semaine"
        : "semaines"
      : r.frequency === "yearly"
        ? n === 1
          ? "an"
          : "ans"
        : "mois";
  return n === 1 ? unit : `${n} ${unit}`;
}

/** Payments in a year: every 4 weeks is 13, not 12. */
export const perYear = (r: Rhythm) =>
  (r.frequency === "weekly" ? 52 : r.frequency === "yearly" ? 1 : 12) / intervalOf(r);

/** The date `steps` periods after `date`; a day missing from the month falls back to its last day. */
export function stepDate(date: string, r: Rhythm, steps = 1) {
  const n = intervalOf(r) * steps;
  if (r.frequency === "weekly") return shiftDate(date, 7 * n);
  const d = parseDate(date),
    months = d.getMonth() + (r.frequency === "yearly" ? 12 * n : n),
    year = d.getFullYear() + Math.floor(months / 12),
    month = ((months % 12) + 12) % 12;
  return dateISO(new Date(year, month, Math.min(d.getDate(), new Date(year, month + 1, 0).getDate()), 12));
}

/** The first payment after the one recorded on `date`, never on or before today: the recorded one is not doubled. */
export function nextAfter(date: string, r: Rhythm, today: string) {
  for (let steps = 1; steps < 6000; steps++) {
    const next = stepDate(date, r, steps);
    if (next > today && next > date) return next;
  }
  return "";
}
