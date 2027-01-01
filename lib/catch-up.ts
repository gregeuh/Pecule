import { accountBalance, daysBetween, statementCoverage, type Budget, type Transaction } from "./budget.ts";
import { markDailyReview } from "./capture.ts";
import { addedByPecule } from "./statement-check.ts";

/** The single line that closes a gap after a pause. Never offered again as a habit. */
export const UNRECORDED = "Dépenses non notées";
export const UNRECORDED_INCOME = "Rentrées non notées";
export const isUnrecorded = (t: Pick<Transaction, "label">) => t.label === UNRECORDED || t.label === UNRECORDED_INCOME;
/** Days without anything recorded by hand before Pécule offers to start again from the real balance. */
export const PAUSE_DAYS = 10;
const LIMIT = 100_000_000_000;

/** The accounts of everyday life: savings accounts do not move without a transfer. */
export const everydayAccounts = (b: Budget, today: string) =>
  b.accounts.filter((a) => a.type !== "savings" && a.openingDate <= today);

/** « 10 jours », « 3 semaines », « 2 mois ». */
export function pauseLabel(days: number) {
  if (days < 14) return `${days} jours`;
  if (days < 61) return `${Math.floor(days / 7)} semaines`;
  return `${Math.floor(days / 30.4)} mois`;
}

export type Pause = { since: string; days: number; label: string; counted: string[] };
/**
 * How long the person has recorded nothing: no operation of their own (those Pécule adds from a recurrence do not
 * count), no day reviewed, no balance reconciled. Undefined while they keep up.
 */
export function pause(b: Budget, today: string): Pause | undefined {
  const accounts = everydayAccounts(b, today);
  if (!accounts.length) return undefined;
  const ids = new Set(accounts.map((a) => a.id));
  const signs = [
    ...accounts.flatMap((a) => [a.openingDate, ...(a.reconciliations ?? []).map((r) => r.date)]),
    ...(b.settings.capture?.reviews ?? []).map((r) => r.date),
    ...b.transactions.filter((t) => ids.has(t.accountId) && !addedByPecule(t) && !t.balanceIncluded).map((t) => t.date),
  ].filter((d) => d <= today);
  const since = signs.reduce((last, d) => (d > last ? d : last));
  const days = daysBetween(since, today);
  if (days < PAUSE_DAYS) return undefined;
  const counted = b.transactions.filter(
    (t) => ids.has(t.accountId) && addedByPecule(t) && t.amount < 0 && t.date > since && t.date <= today,
  );
  return { since, days, label: pauseLabel(days), counted: [...new Set(counted.map((t) => t.label))] };
}

/** An account filled by bank statements catches up with the next statement: a line for the gap would count twice. */
export const caughtUpByStatement = (b: Budget, accountId: string) => !!statementCoverage(b, accountId);

export type KnownPurchase = { label: string; category: string; amount: number };
export type CatchUp = { accountId: string; balance: number; known?: KnownPurchase[] };

/**
 * Bring each account to its real balance with one line dated today, minus the purchases the person remembers, and
 * mark the day as reviewed. Nothing already recorded is changed or removed.
 */
export function recordCatchUp(b: Budget, entries: CatchUp[], today: string, newId: () => string): Budget {
  const added: Transaction[] = [];
  for (const { accountId, balance, known = [] } of entries) {
    const account = b.accounts.find((a) => a.id === accountId);
    if (!account || account.openingDate > today) throw new Error("Ce compte n’est plus disponible.");
    if (!Number.isSafeInteger(balance) || Math.abs(balance) > LIMIT)
      throw new Error("Indiquez un solde valide, dans la limite d’un milliard d’euros.");
    const gap = balance - accountBalance(b, accountId, today);
    const line = (label: string, category: string, amount: number) => {
      if (amount) added.push({ id: newId(), label, category, amount, date: today, accountId, note: "" });
    };
    if (known.some((k) => !Number.isSafeInteger(k.amount) || k.amount <= 0))
      throw new Error("Indiquez un montant supérieur à zéro.");
    const remembered = known.reduce((s, k) => s + k.amount, 0);
    if (remembered > Math.max(0, -gap)) throw new Error("Ces achats dépassent l’écart à expliquer.");
    for (const k of known) line(k.label, k.category, -k.amount);
    const rest = gap + remembered;
    line(rest < 0 ? UNRECORDED : UNRECORDED_INCOME, rest < 0 ? "Autres" : "Autres revenus", rest);
  }
  return markDailyReview({ ...b, transactions: [...b.transactions, ...added] }, today, "checked", today);
}
