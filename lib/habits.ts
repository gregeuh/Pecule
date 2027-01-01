import { shiftDate, type Budget } from "./budget.ts";
import { favoriteFromTransaction, type Favorite } from "./capture.ts";
import { isUnrecorded } from "./catch-up.ts";
import { normalize } from "./merchants.ts";

export const MAX_HABITS = 6;
/**
 * What the person adds most often, ready in two gestures: their favourites first, then the labels seen at least
 * twice in four months. The amount is given only when the last times cost the same; otherwise it stays to type.
 */
export function habits(b: Budget, today: string, direction: "expense" | "income"): Favorite[] {
  const start = shiftDate(today, -120),
    accounts = new Set(b.accounts.map((a) => a.id));
  const favorites = (b.settings.capture?.favorites ?? []).filter((f) => f.direction === direction);
  const taken = new Set(favorites.map((f) => normalize(f.label)));
  const groups = new Map<string, { favorite: Favorite; amounts: number[]; count: number; latest: string }>();
  const rows = b.transactions
    .map((t, index) => ({ t, index }))
    .filter(
      ({ t }) =>
        accounts.has(t.accountId) &&
        !t.ruleId &&
        !t.transferId &&
        !t.balanceIncluded &&
        !isUnrecorded(t) &&
        t.date >= start &&
        t.date <= today &&
        (direction === "income" ? t.amount > 0 : t.amount < 0),
    )
    .sort((x, y) => y.t.date.localeCompare(x.t.date) || y.index - x.index);
  for (const { t } of rows) {
    const key = normalize(t.label);
    if (taken.has(key)) continue;
    const group = groups.get(key);
    if (group) {
      group.count++;
      if (group.amounts.length < 3) group.amounts.push(Math.abs(t.amount));
    } else
      groups.set(key, {
        favorite: favoriteFromTransaction(t, `habit-${t.id}`),
        amounts: [Math.abs(t.amount)],
        count: 1,
        latest: t.date,
      });
  }
  const frequent = [...groups.values()]
    .filter((g) => g.count >= 2)
    .sort(
      (x, y) =>
        y.count - x.count || y.latest.localeCompare(x.latest) || x.favorite.label.localeCompare(y.favorite.label, "fr"),
    )
    .map(({ favorite, amounts }) => {
      if (amounts.every((a) => a === amounts[0])) return favorite;
      const { amount: _varies, ...rest } = favorite;
      void _varies;
      return rest;
    });
  return [...favorites, ...frequent].slice(0, MAX_HABITS);
}
