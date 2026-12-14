import type { Transaction } from "./budget.ts";
import { parseAmount } from "./csv.ts";

/** What the Opérations filters keep: type, account, month, categories and an amount range in euros (text, as typed). */
export type OperationFilterValues = {
  type: string;
  account: string;
  month: string;
  categories: string[];
  min: string;
  max: string;
};

export const defaultFilters = (month: string): OperationFilterValues => ({
  type: "all",
  account: "all",
  month,
  categories: [],
  min: "",
  max: "",
});

/** Amount bound in cents, or null when the field is empty or unreadable. */
export const filterBound = (value: string) => (value.trim() ? parseAmount(value.replace(/^-/, "")) : null);

/** Every filter except the month, which the page handles itself (a search can look through every month). */
export function operationMatches(t: Transaction, f: OperationFilterValues) {
  const size = Math.abs(t.amount),
    min = filterBound(f.min),
    max = filterBound(f.max);
  return (
    (f.account === "all" || t.accountId === f.account) &&
    (f.type === "all" || (f.type === "expense" ? t.amount < 0 : t.amount > 0)) &&
    (!f.categories.length || f.categories.includes(t.category)) &&
    (min === null || size >= min) &&
    (max === null || size <= max)
  );
}

/** Categories found among the given operations, most used first. */
export function categoryCounts(items: Transaction[]) {
  const counts = new Map<string, number>();
  for (const t of items) if (t.category) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"))
    .map(([name, count]) => ({ name, count }));
}

/** Bars of how many operations fall in each slice of amounts, from 0 to the biggest one. */
export function amountHistogram(items: Transaction[], buckets = 16) {
  const sizes = items.map((t) => Math.abs(t.amount)).filter((n) => n > 0);
  const top = Math.max(0, ...sizes);
  if (!top) return { top: 0, step: 0, bars: [] as number[] };
  const step = Math.ceil(top / buckets);
  const bars = Array.from({ length: buckets }, () => 0);
  for (const n of sizes) bars[Math.min(buckets - 1, Math.floor(n / step))]++;
  return { top, step, bars };
}

/** How many filters differ from the default view of the given month. */
export function activeFilterCount(f: OperationFilterValues, thisMonth: string) {
  return (
    Number(f.type !== "all") +
    Number(f.account !== "all") +
    Number(f.month !== thisMonth) +
    Number(f.categories.length > 0) +
    Number(filterBound(f.min) !== null || filterBound(f.max) !== null)
  );
}
