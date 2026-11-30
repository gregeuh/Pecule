import { DAILY_COMFORT_CENTS } from "./available-signal.ts";
import {
  accountBalance,
  futureTransactions,
  materialize,
  overview,
  shiftDate,
  type Account,
  type Budget,
  type Goal,
} from "./budget.ts";

/** Notes that mark a top-up from savings, and the money later put back (no extra field in the saved budget). */
export const BRIDGE_NOTE = "Renfort de fin de mois depuis l’épargne";
export const BRIDGE_NOTE_NO_REMINDER = "Renfort depuis l’épargne";
export const REPAY_NOTE = "Renfort remis sur l’épargne";

const up = (cents: number, step: number) => Math.ceil(cents / step) * step;

export type BridgeOption = { id: "juste" | "confort" | "rond"; label: string; hint: string; amount: number };

export type SavingsBridge = {
  /** The current account that would go below zero. */
  account: Account;
  /** The savings account the money would come from (the fullest one). */
  source: Account;
  sourceBalance: number;
  /** The part of the savings account not set aside for a goal. */
  free: number;
  goals: Goal[];
  /** The lowest planned balance before the end of the period, and the day it happens. */
  lowest: number;
  lowestDate: string;
  /** The label of the expense that day (the biggest one), to explain the advice. */
  cause?: string;
  /** The first day the balance would go below zero. */
  firstNegative: string;
  /** Record the transfer on this day: the day before the first one below zero (or today). */
  by: string;
  options: BridgeOption[];
};

/**
 * A tight period: day by day until the pay (or the end of the month), the planned balance of each current account.
 * When one would go below zero and a savings account can cover it, the amounts to move and the day to do it by.
 */
export function savingsBridge(budget: Budget, today: string): SavingsBridge | null {
  const savings = budget.accounts.filter((a) => a.type === "savings" && a.openingDate <= today);
  const current = budget.accounts.filter((a) => a.type !== "savings" && a.openingDate <= today);
  if (!savings.length || !current.length) return null;
  const o = overview(budget, today);
  const b = materialize(budget, today);
  const planned = futureTransactions(b, shiftDate(today, 1), o.end);
  let worst: { account: Account; lowest: number; date: string; first: string; cause?: string } | null = null;
  for (const account of current) {
    let balance = accountBalance(budget, account.id, today);
    let lowest = balance,
      date = today,
      first = balance < 0 ? today : "",
      cause: string | undefined;
    const days = new Map<string, typeof planned>();
    for (const t of planned) if (t.accountId === account.id) days.set(t.date, [...(days.get(t.date) ?? []), t]);
    for (const [day, rows] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
      balance += rows.reduce((sum, t) => sum + t.amount, 0);
      if (balance < 0 && !first) first = day;
      if (balance < lowest) {
        lowest = balance;
        date = day;
        cause = [...rows].sort((x, y) => x.amount - y.amount)[0]?.label;
      }
    }
    if (lowest < 0 && (!worst || lowest < worst.lowest)) worst = { account, lowest, date, first, cause };
  }
  if (!worst) return null;
  const source = savings
    .map((a) => ({ a, balance: accountBalance(budget, a.id, today) }))
    .sort((x, y) => y.balance - x.balance)[0];
  const juste = up(-worst.lowest, 1000);
  if (source.balance < juste) return null;
  const threshold =
    Number.isSafeInteger(budget.settings.dailyComfortCents) && budget.settings.dailyComfortCents! > 0
      ? budget.settings.dailyComfortCents!
      : DAILY_COMFORT_CENTS;
  const confort = Math.min(source.balance, up(Math.max(-worst.lowest, threshold * o.days - o.available), 1000));
  const rond = Math.min(source.balance, up(confort + 1, 10000));
  const options: BridgeOption[] = [
    { id: "juste", label: "Juste éviter le découvert", hint: "Le compte reste au-dessus de zéro", amount: juste },
  ];
  if (confort > juste)
    options.push({
      id: "confort",
      label: `Garder ${Math.round(threshold / 100)} € par jour`,
      hint: "Votre seuil de confort jusqu’à la paie",
      amount: confort,
    });
  if (rond > Math.max(juste, confort))
    options.push({ id: "rond", label: "Un compte rond", hint: "Pour être tranquille", amount: rond });
  const goals = budget.goals.filter((g) => g.accountId === source.a.id || (!g.accountId && savings.length === 1));
  const reserved = goals.reduce((sum, g) => sum + g.saved, 0);
  return {
    account: worst.account,
    source: source.a,
    sourceBalance: source.balance,
    free: Math.max(0, source.balance - reserved),
    goals,
    lowest: worst.lowest,
    lowestDate: worst.date,
    cause: worst.cause,
    firstNegative: worst.first,
    by: worst.first > today ? shiftDate(worst.first, -1) : today,
    options,
  };
}

/** Records the top-up as a transfer from savings, on the chosen day. Pécule records it; the bank transfer is to do. */
export function recordSavingsBridge(
  budget: Budget,
  bridge: Pick<SavingsBridge, "account" | "source">,
  amount: number,
  date: string,
  remind: boolean,
  makeId: () => string,
): Budget {
  const next = structuredClone(budget);
  const transferId = makeId();
  const base = {
    label: `Renfort depuis ${bridge.source.name}`,
    date,
    category: "Virement",
    note: remind ? BRIDGE_NOTE : BRIDGE_NOTE_NO_REMINDER,
    transferId,
  };
  next.transactions.push(
    { ...base, id: makeId(), amount: -amount, accountId: bridge.source.id },
    { ...base, id: makeId(), amount, accountId: bridge.account.id },
  );
  return next;
}

/** What was taken from savings with a reminder, and not put back yet (by savings account). */
export function bridgeOutstanding(budget: Budget, today: string): { source: Account; to: Account; amount: number } | null {
  let taken = 0,
    back = 0,
    source: Account | undefined,
    to: Account | undefined;
  for (const t of budget.transactions) {
    if (t.date > today || !t.transferId) continue;
    const account = budget.accounts.find((a) => a.id === t.accountId);
    if (!account) continue;
    if (t.note === BRIDGE_NOTE && account.type === "savings" && t.amount < 0) {
      taken -= t.amount;
      source = account;
    } else if (t.note === BRIDGE_NOTE && account.type !== "savings" && t.amount > 0) to = account;
    else if (t.note === REPAY_NOTE && account.type === "savings" && t.amount > 0) back += t.amount;
  }
  const amount = taken - back;
  return amount > 0 && source && to ? { source, to, amount } : null;
}

/** Puts the top-up back on the savings account. */
export function recordBridgeRepay(
  budget: Budget,
  repay: { source: Account; amount: number },
  from: Account,
  today: string,
  makeId: () => string,
): Budget {
  const next = structuredClone(budget);
  const transferId = makeId();
  const base = { label: `Remis sur ${repay.source.name}`, date: today, category: "Virement", note: REPAY_NOTE, transferId };
  next.transactions.push(
    { ...base, id: makeId(), amount: -repay.amount, accountId: from.id },
    { ...base, id: makeId(), amount: repay.amount, accountId: repay.source.id },
  );
  return next;
}
