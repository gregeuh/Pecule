import type { Budget } from "./budget.ts";
import { searchKey } from "./global-search.ts";

/**
 * What the search remembers on this device (never in the saved budget): the last searches that led somewhere,
 * and the items opened from it, to offer them again when the search opens.
 */
export type OpenedKind = "transaction" | "rule" | "goal" | "account";
export type SearchMemory = { recent: string[]; opened: { kind: OpenedKind; id: string; count: number }[] };
export const emptySearchMemory = (): SearchMemory => ({ recent: [], opened: [] });

/** Keeps the five last searches, newest first, without duplicates (accents and case ignored). */
export function rememberQuery(memory: SearchMemory, query: string): SearchMemory {
  const q = query.trim();
  if (searchKey(q).length < 2) return memory;
  const recent = [q, ...memory.recent.filter((r) => searchKey(r) !== searchKey(q))].slice(0, 5);
  return { ...memory, recent };
}

/** Counts how often an item is opened from the search (at most 30 items kept). */
export function rememberOpen(memory: SearchMemory, kind: OpenedKind, id: string): SearchMemory {
  const found = memory.opened.find((o) => o.kind === kind && o.id === id);
  const opened = found
    ? memory.opened.map((o) => (o === found ? { ...o, count: o.count + 1 } : o))
    : [...memory.opened, { kind, id, count: 1 }];
  return { ...memory, opened: opened.sort((a, b) => b.count - a.count).slice(0, 30) };
}

/** The three items opened most often that still exist (a goal, a recurrence…), with what to show. */
export function frequentItems(memory: SearchMemory, budget: Budget) {
  const out: { kind: OpenedKind; id: string; label: string }[] = [];
  for (const o of memory.opened) {
    const item =
      o.kind === "transaction"
        ? budget.transactions.find((t) => t.id === o.id)
        : o.kind === "rule"
          ? budget.rules.find((r) => r.id === o.id)
          : o.kind === "goal"
            ? budget.goals.find((g) => g.id === o.id)
            : budget.accounts.find((a) => a.id === o.id);
    if (!item) continue;
    out.push({ kind: o.kind, id: o.id, label: "label" in item ? item.label : item.name });
    if (out.length === 3) break;
  }
  return out;
}

/** Shortcuts: the categories used most this month, to search them in one tap. */
export function searchShortcuts(budget: Budget, today: string, count = 4) {
  const month = today.slice(0, 7);
  const uses = new Map<string, number>();
  for (const t of budget.transactions)
    if (t.date.startsWith(month) && t.date <= today && t.amount < 0 && !t.transferId)
      uses.set(t.category, (uses.get(t.category) ?? 0) + 1);
  return [...uses]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, count)
    .map(([c]) => c);
}

/** Reads what was stored, whatever it holds (an old or broken value gives an empty memory). */
export function parseSearchMemory(raw: string | null): SearchMemory {
  try {
    const v = JSON.parse(raw ?? "");
    const recent = Array.isArray(v?.recent) ? v.recent.filter((r: unknown) => typeof r === "string").slice(0, 5) : [];
    const opened = Array.isArray(v?.opened)
      ? v.opened.filter(
          (o: { kind?: unknown; id?: unknown; count?: unknown }) =>
            ["transaction", "rule", "goal", "account"].includes(o?.kind as string) &&
            typeof o.id === "string" &&
            typeof o.count === "number",
        )
      : [];
    return { recent, opened };
  } catch {
    return emptySearchMemory();
  }
}
