import { normalize, recognizeBrand, brandById } from "./merchants.ts";
import type { CategoryRule } from "./budget";
export function categoryIdentity(label: string, merchantId?: string) {
  const brand = merchantId === "none" ? undefined : merchantId ? brandById(merchantId) : recognizeBrand(label);
  return brand
    ? { key: `brand:${brand.id}`, title: brand.name }
    : { key: `label:${normalize(label)}`, title: label.trim() };
}
export function preferredCategory(
  rules: CategoryRule[] | undefined,
  label: string,
  merchantId: string | undefined,
  income: boolean,
) {
  if (!rules?.length) return undefined;
  const { key } = categoryIdentity(label, merchantId);
  return rules?.find((rule) => rule.key === key && rule.direction === (income ? "income" : "expense"))?.category;
}
export function rememberCategory(
  rules: CategoryRule[] | undefined,
  label: string,
  merchantId: string | undefined,
  income: boolean,
  category: string,
): CategoryRule[] {
  const identity = categoryIdentity(label, merchantId);
  if (!identity.title || identity.key === "label:") throw new Error("Indiquez un libellé pour mémoriser sa catégorie.");
  const direction = income ? "income" : "expense";
  const next = (rules ?? []).filter((r) => r.key !== identity.key || r.direction !== direction);
  if (next.length >= 100) throw new Error("Vous pouvez mémoriser jusqu’à 100 règles de catégorie.");
  return [...next, { ...identity, direction, category }];
}

type Classifiable = { id: string; label: string; merchantId?: string; amount: number; category: string; transferId?: string; goalId?: string };
const sortable = (t: Classifiable) => !t.transferId && !t.goalId && t.category !== "Virement";

/**
 * « Toujours classer … en … ? »: offered on an operation's card when its name has other operations and no
 * remembered category says the same. `others` counts the ones in another category, which the rule would move.
 */
export function classifySuggestion(
  budget: { transactions: Classifiable[]; settings: { categoryRules?: CategoryRule[] } },
  item: Classifiable,
): { key: string; title: string; others: number; total: number } | null {
  if (!sortable(item) || !item.label.trim()) return null;
  const income = item.amount > 0;
  if (preferredCategory(budget.settings.categoryRules, item.label, item.merchantId, income) === item.category) return null;
  const { key, title } = categoryIdentity(item.label, item.merchantId);
  if (key === "label:") return null;
  const same = budget.transactions.filter(
    (t) => t.id !== item.id && sortable(t) && t.amount > 0 === income && categoryIdentity(t.label, t.merchantId).key === key,
  );
  if (!same.length) return null;
  return { key, title, others: same.filter((t) => t.category !== item.category).length, total: same.length + 1 };
}

/** Remembers the category for this name and moves the operations already there into it. */
export function classifyAlways<B extends { transactions: Classifiable[]; settings: { categoryRules?: CategoryRule[] } }>(
  budget: B,
  item: Classifiable,
): B {
  const income = item.amount > 0;
  const { key } = categoryIdentity(item.label, item.merchantId);
  return {
    ...budget,
    settings: {
      ...budget.settings,
      categoryRules: rememberCategory(budget.settings.categoryRules, item.label, item.merchantId, income, item.category),
    },
    transactions: budget.transactions.map((t) =>
      sortable(t) && t.amount > 0 === income && t.category !== item.category && categoryIdentity(t.label, t.merchantId).key === key
        ? { ...t, category: item.category }
        : t,
    ),
  };
}
