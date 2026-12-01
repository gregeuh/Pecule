import { dateISO, parseDate, type Goal } from "./budget.ts";

const monthName = (date: string, today: string) =>
  parseDate(date).toLocaleDateString("fr-FR", {
    month: "long",
    ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
const addMonths = (today: string, months: number) => {
  const d = parseDate(today);
  return dateISO(new Date(d.getFullYear(), d.getMonth() + months, 1, 12));
};
const monthsBetween = (from: string, to: string) =>
  (parseDate(to).getFullYear() - parseDate(from).getFullYear()) * 12 + parseDate(to).getMonth() - parseDate(from).getMonth();
const euros = (cents: number) => `${Math.ceil(cents / 100).toLocaleString("fr-FR")} €`;

/**
 * One sentence under a goal: when it will be reached at its monthly pace, or how late it runs against its date.
 * `tone` is "late" when the pace misses the date the goal was given.
 */
export function goalForecast(goal: Pick<Goal, "target" | "saved" | "monthly" | "deadline">, today: string) {
  const left = goal.target - goal.saved;
  if (goal.target <= 0) return { text: "Sans montant visé", tone: "neutral" as const };
  if (left <= 0) return { text: "Objectif atteint", tone: "done" as const };
  if (goal.monthly > 0) {
    const ready = addMonths(today, Math.ceil(left / goal.monthly));
    const late = goal.deadline ? monthsBetween(goal.deadline, ready) : 0;
    if (late > 0) return { text: `En retard de ${late} mois`, tone: "late" as const };
    return { text: `Prêt en ${monthName(ready, today)} à ${euros(goal.monthly)}/mois`, tone: "ok" as const };
  }
  if (goal.deadline && goal.deadline > today) {
    const months = Math.max(1, monthsBetween(today, goal.deadline));
    return { text: `${euros(left / months)}/mois pour ${monthName(goal.deadline, today)}`, tone: "neutral" as const };
  }
  if (goal.deadline) return { text: "Date dépassée", tone: "late" as const };
  return { text: `Encore ${euros(left)}`, tone: "neutral" as const };
}
