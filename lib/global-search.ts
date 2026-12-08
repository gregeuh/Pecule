import { money, type Account, type Budget, type Goal, type Rule, type Transaction } from "./budget.ts";

/** Lower case, no accents, no thousands separators: "Épargne" and "epargne" match. */
export const searchKey = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("fr")
    .replace(/[\s  ]+/g, " ")
    .trim();

/** "4,80", "4.80", "4,8" and "1 250" all match the amount the user sees. */
const amountKeys = (cents: number) => {
  const plain = money(Math.abs(cents)).replace(/\s?€/, "");
  const compact = plain.replace(/[\s  ]/g, "");
  return [plain, compact, compact.replace(",", "."), compact.replace(/,00$/, ""), compact.replace(/0$/, "")].map(
    searchKey,
  );
};

/**
 * Every word of the query is in the texts, or the query is the start of the amount. A single letter only matches the
 * start of a word, so « c » finds « Café » without listing everything that contains a c.
 */
export const matchesSearch = (query: string, texts: string[], cents?: number) => {
  const key = searchKey(query);
  const numeric = /^[-−+]?[\d .,]+(?: ?€)?$/.test(key);
  const words = numeric ? [key.replace(/[ €]/g, "")] : key.split(" ").filter(Boolean);
  if (!words.length) return false;
  const text = searchKey(texts.join(" "));
  const amounts = cents === undefined ? [] : amountKeys(cents);
  const inText = (word: string) =>
    word.length > 1 ? text.includes(word) : text.startsWith(word) || text.includes(` ${word}`);
  return words.every((word) => inText(word) || amounts.some((a) => a.startsWith(word.replace(/^[-−+]/, ""))));
};
const matches = matchesSearch;

export type GlobalSearchResults = {
  transactions: Transaction[];
  moreTransactions: number;
  rules: Rule[];
  goals: Goal[];
  accounts: Account[];
};

/** Searches recorded operations (newest first), recurrences, goals and accounts. Read only. */
export function globalSearch(budget: Budget, query: string, today: string, limit = 25): GlobalSearchResults {
  const empty = { transactions: [], moreTransactions: 0, rules: [], goals: [], accounts: [] };
  if (!searchKey(query)) return empty;
  const accountName = (id: string) => budget.accounts.find((a) => a.id === id)?.name ?? "";
  const transactions = budget.transactions
    .filter((t) => t.date <= today && matches(query, [t.label, t.category, t.note, accountName(t.accountId)], t.amount))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return {
    transactions: transactions.slice(0, limit),
    moreTransactions: Math.max(0, transactions.length - limit),
    rules: budget.rules.filter((r) => matches(query, [r.label, r.category, accountName(r.accountId)], r.amount)),
    goals: budget.goals.filter((g) => matches(query, [g.name], g.target)),
    accounts: budget.accounts.filter((a) => matches(query, [a.name, a.bank])),
  };
}

export type SearchSuggestion = {
  text: string;
  kind: "label" | "category" | "account" | "rule" | "goal";
  /** Operations recorded under this label or category. */
  count: number;
  /** Where the typed letters sit in `text`, to show them apart. */
  start: number;
  length: number;
};

/**
 * Words that complete what is being typed: labels used before (most used first), categories, accounts, recurrences
 * and goals whose name has a word starting with the query. Not for amounts, nor a name already typed in full.
 */
export function searchSuggestions(budget: Budget, query: string, today: string, limit = 4): SearchSuggestion[] {
  const q = searchKey(query);
  if (!q || /^[-−+]?[\d .,€]+$/.test(q)) return [];
  const found = new Map<string, SearchSuggestion & { rank: number }>();
  const offer = (text: string, kind: SearchSuggestion["kind"], count: number) => {
    const key = searchKey(text);
    if (!key || key === q) return;
    const at = key.startsWith(q) ? 0 : key.indexOf(` ${q}`) + 1;
    if (!at && !key.startsWith(q)) return;
    const known = found.get(key);
    if (known) {
      known.count += count;
      known.rank += count;
      return;
    }
    // The typed letters can be shown apart only where folding kept the text's length.
    const plain = text.normalize("NFC").trim().replace(/\s+/g, " ");
    const same = searchKey(plain).length === plain.length;
    found.set(key, {
      text: plain,
      kind,
      count,
      start: same ? at : 0,
      length: same ? q.length : 0,
      // A name that starts with the query comes before one where only a later word does.
      rank: count + (at === 0 ? 1000 : 0),
    });
  };
  const past = budget.transactions.filter((t) => t.date <= today);
  const labels = new Map<string, { text: string; count: number }>();
  const categories = new Map<string, number>();
  for (const t of past) {
    const key = searchKey(t.label);
    const entry = labels.get(key) ?? { text: t.label, count: 0 };
    entry.count++;
    labels.set(key, entry);
    categories.set(t.category, (categories.get(t.category) ?? 0) + 1);
  }
  for (const { text, count } of labels.values()) offer(text, "label", count);
  for (const r of budget.rules) offer(r.label, "rule", 0);
  for (const [category, count] of categories) offer(category, "category", count);
  for (const r of budget.rules) offer(r.category, "category", 0);
  for (const a of budget.accounts) offer(a.name, "account", 0);
  for (const g of budget.goals) offer(g.name, "goal", 0);
  return [...found.values()]
    .sort((a, b) => b.rank - a.rank || a.text.localeCompare(b.text, "fr"))
    .slice(0, limit)
    .map(({ text, kind, count, start, length }) => ({ text, kind, count, start, length }));
}
