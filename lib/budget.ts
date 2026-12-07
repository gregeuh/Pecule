import type { CapturePreferences } from "./capture";
import type { Reconciliation } from "./bank-reconciliation";
export type CategoryRule = { key: string; title: string; direction: "income" | "expense"; category: string };
export type Account = {
  reconciliations?: Reconciliation[];
  id: string;
  name: string;
  bank: string;
  type: "current" | "savings" | "cash";
  openingBalance: number;
  openingDate: string;
  color: string;
};
export type BankLink = { key: string; batchId: string; label: string; date: string; note: string; reference?: string };
export type Transaction = {
  bankLinks?: BankLink[];
  id: string;
  label: string;
  /** The bank's own label, kept when the operation was given a readable name. */
  bankLabel?: string;
  amount: number;
  date: string;
  accountId: string;
  category: string;
  note: string;
  merchantId?: string;
  customIconUrl?: string;
  ruleId?: string;
  transferId?: string;
  transferOriginalCategory?: string;
  goalId?: string;
  importRef?: string;
  importBatch?: string;
  balanceIncluded?: boolean;
};
export type Rule = {
  merchantId?: string;
  customIconUrl?: string;
  id: string;
  label: string;
  /** The bank's own label, kept when the recurrence was given a readable name. */
  bankLabel?: string;
  amount: number;
  accountId: string;
  /** A monthly transfer: the money leaves `accountId` and arrives on this account (a savings account). */
  toAccountId?: string;
  category: string;
  startDate: string;
  endDate: string;
  frequency: "monthly" | "weekly" | "yearly";
  /** Every `interval` weeks, months or years: 4 for « toutes les 4 semaines ». Absent means 1. */
  interval?: number;
  timing: "date" | "last-business-day";
  day: number;
  active: boolean;
  holidays: "FR" | "none";
  excludedDates: string[];
  /** Price changes of this recurrence (« 29,99 → 34,99 € »), recorded when its amount was updated. */
  priceHistory?: PriceStep[];
};
export type PriceStep = { date: string; from: number; to: number };
export type Goal = {
  /** An envelope: this goal is a share of the balance of that savings account. */
  accountId?: string;
  id: string;
  name: string;
  target: number;
  saved: number;
  monthly: number;
  color: string;
  icon: string;
  deadline: string;
};
export type Budget = {
  version: 1;
  name: string;
  accounts: Account[];
  transactions: Transaction[];
  rules: Rule[];
  goals: Goal[];
  settings: {
    importProfiles?: import("./import-profile").ImportProfile[];
    capture?: CapturePreferences;
    categoryRules?: CategoryRule[];
    /** Names to give the next imported operations with the same bank label (lib/readable-label.ts). */
    labelNames?: import("./readable-label").LabelName[];
    /** Checks the person answered « not a duplicate » to (lib/budget-checks.ts). */
    dismissedChecks?: string[];
    /** The iPhone home: order of its blocks and the ones removed (lib/home-layout.ts). */
    homeLayout?: import("./home-layout").HomeLayout;
    /**
     * When a past date of a recurrence counts: « date » (default) counts it on its date; « statement » waits for the
     * bank statement on accounts that have imports (lib/statement-check.ts).
     */
    pastRecurrences?: "date" | "statement";
    dailyComfortCents?: number;
    /** « Prévenir la veille d'un gros prélèvement »: from what amount, and only when the account gets tight. */
    bigDebitAlert?: { enabled: boolean; threshold: number; onlyTight: boolean };
    categoryLimits?: Record<string, number>;
    horizon: "salary" | "month";
    reserve: number;
    holidayCalendar: "FR" | "none";
    spendingPlan?: {
      monthlyIncome: number | null;
      groups: Record<string, "needs" | "wants" | "savings" | "unassigned">;
    };
  };
};
export const categories = [
  "Alimentation",
  "Restaurants",
  "Transport",
  "Logement",
  "Abonnements",
  "Télécommunications",
  "Énergie",
  "Assurances",
  "Impôts",
  "Éducation",
  "Épargne",
  "Dettes",
  "Shopping",
  "Loisirs",
  "Santé",
  "Salaire",
  "Autres revenus",
  "Autres",
  "Virement",
];
export const colors = ["#335cff", "#a48bdb", "#edac69", "#5b9b86", "#d77992", "#5b99c1"];
/** Presentation only: cent amounts and all financial arithmetic remain unchanged. */
export const money = (cents: number, decimals = true, signed = false) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
    signDisplay: signed ? "exceptZero" : "auto",
  })
    .formatToParts(cents === 0 ? 0 : cents / 100)
    .map((part) => (part.type === "minusSign" ? "−" : part.type === "group" ? "\u202f" : part.value))
    .join("");
export const dateISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const parseDate = (s: string) => new Date(s + "T12:00:00");
export const shiftDate = (s: string, days: number) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + days);
  return dateISO(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
export const shortDate = (s: string) => parseDate(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
/** « 1 décembre »: for the end of a sentence, where « 1 déc. » would end with two periods. */
export const longDate = (s: string) => parseDate(s).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
export function emptyBudget(name = ""): Budget {
  return {
    version: 1,
    name,
    accounts: [],
    transactions: [],
    rules: [],
    goals: [],
    settings: { horizon: "salary", reserve: 0, holidayCalendar: "FR" },
  };
}
export function holidaysFR(year: number): Set<string> {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31),
    day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = dateISO(new Date(year, month - 1, day, 12));
  return new Set(
    ["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"]
      .map((s) => `${year}-${s}`)
      .concat([1, 39, 50].map((n) => shiftDate(easter, n))),
  );
}
export function lastBusinessDay(year: number, month: number, calendar: "FR" | "none" = "FR") {
  const d = new Date(year, month + 1, 0, 12),
    holidays = calendar === "FR" ? holidaysFR(year) : new Set<string>();
  while (d.getDay() === 0 || d.getDay() === 6 || holidays.has(dateISO(d))) d.setDate(d.getDate() - 1);
  return dateISO(d);
}
export function occurrences(rule: Rule, from: string, to: string): Transaction[] {
  if (!rule.active || from > to) return [];
  const start = from > rule.startDate ? from : rule.startDate,
    end = rule.endDate && rule.endDate < to ? rule.endDate : to;
  if (start > end) return [];
  const dates: string[] = [];
  const every = Math.min(52, Math.max(1, Math.round(rule.interval ?? 1)));
  if (rule.frequency === "weekly") {
    const step = 7 * every,
      offset = Math.max(0, Math.ceil(daysBetween(rule.startDate, start) / step));
    for (let s = shiftDate(rule.startDate, offset * step); s <= end; s = shiftDate(s, step)) dates.push(s);
  } else {
    const sd = parseDate(rule.startDate),
      ed = parseDate(end),
      fd = parseDate(start),
      first = sd.getFullYear() * 12 + sd.getMonth(),
      // Months between two payments: every 3 months, every 2 years (24).
      gap = rule.frequency === "yearly" ? 12 * every : every;
    for (let y = fd.getFullYear(); y <= ed.getFullYear(); y++)
      for (let mo = 0; mo < 12; mo++) {
        const k = y * 12 + mo - first;
        if (k < 0 || k % gap !== 0) continue;
        const s =
          rule.timing === "last-business-day"
            ? lastBusinessDay(y, mo, rule.holidays)
            : dateISO(new Date(y, mo, Math.min(rule.day, new Date(y, mo + 1, 0).getDate()), 12));
        if (s >= start && s <= end) dates.push(s);
      }
  }
  return dates
    .filter((s) => !rule.excludedDates.includes(s))
    .map((s) => ({
      id: `r:${rule.id}:${s}`,
      label: rule.label,
      amount: rule.amount,
      date: s,
      accountId: rule.accountId,
      category: rule.category,
      note: "Opération récurrente",
      ruleId: rule.id,
      ...(rule.merchantId ? { merchantId: rule.merchantId } : {}),
      ...(rule.customIconUrl ? { customIconUrl: rule.customIconUrl } : {}),
    }));
}
/** The arrivals of a monthly transfer on its savings account, one per departure. */
export function transferArrivals(rule: Rule, departures: Transaction[]): Transaction[] {
  if (!rule.toAccountId) return [];
  return departures.map((t) => ({
    id: `${t.id}:to`,
    label: rule.label,
    amount: -t.amount,
    date: t.date,
    accountId: rule.toAccountId!,
    category: "Virement",
    note: "Virement récurrent",
  }));
}
/** Days a debit can take to reach the statement after its planned date. */
export const STATEMENT_DELAY = 3;
/**
 * The days a bank statement covers on an account: from its first to its last imported operation. Undefined when
 * nothing was imported there.
 */
export function statementCoverage(budget: Budget, accountId: string): { from: string; to: string } | undefined {
  let from = "",
    to = "";
  for (const t of budget.transactions)
    if (t.accountId === accountId && t.importBatch) {
      if (!from || t.date < from) from = t.date;
      if (t.date > to) to = t.date;
    }
  return from ? { from, to } : undefined;
}
/**
 * « Seulement quand elle apparaît sur le relevé »: on an account with imports, Pécule no longer records a past date
 * of a recurrence by itself from the first imported day on. The statement brings the real operation; until the
 * statement reaches that day, the date waits (see `waitingForStatement`).
 */
function statementDays(budget: Budget) {
  if (budget.settings.pastRecurrences !== "statement") return () => false;
  const starts = new Map(budget.accounts.map((a) => [a.id, statementCoverage(budget, a.id)?.from]));
  return (accountId: string, date: string) => {
    const from = starts.get(accountId);
    return !!from && date >= from;
  };
}
export function materialize(budget: Budget, today = todayISO()): Budget {
  const ids = new Set(budget.transactions.map((t) => t.id));
  const transactions = [...budget.transactions];
  const waits = statementDays(budget);
  for (const rule of budget.rules) {
    for (const [accountId, arrivals] of [
      [rule.accountId, false],
      [rule.toAccountId, true],
    ] as const) {
      const acc = accountId && budget.accounts.find((a) => a.id === accountId);
      if (!acc) continue;
      // The starting balance already includes all operations on its reference date.
      const from = rule.startDate > acc.openingDate ? rule.startDate : shiftDate(acc.openingDate, 1);
      const departures = occurrences(rule, from, today).filter((t) => !waits(rule.accountId, t.date));
      for (const t of arrivals ? transferArrivals(rule, departures) : departures)
        if (!ids.has(t.id)) {
          transactions.push(t);
          ids.add(t.id);
        }
    }
  }
  return { ...budget, transactions };
}
export function futureTransactions(budget: Budget, from: string, to: string): Transaction[] {
  const existing = budget.transactions.filter((t) => t.date >= from && t.date <= to),
    ids = new Set(budget.transactions.map((t) => t.id));
  const planned = budget.rules.flatMap((r) => {
    const departures = occurrences(r, from, to);
    return [...departures, ...transferArrivals(r, departures)];
  });
  return [...existing, ...planned.filter((t) => !ids.has(t.id))].sort(
    (a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label),
  );
}
export function accountBalance(budget: Budget, id: string, at = todayISO()): number {
  const b = materialize(budget, at),
    acc = b.accounts.find((a) => a.id === id);
  if (!acc || at < acc.openingDate) return 0;
  return (
    acc.openingBalance +
    b.transactions
      .filter((t) => t.accountId === id && !t.balanceIncluded && t.date >= acc.openingDate && t.date <= at)
      .reduce((s, t) => s + t.amount, 0)
  );
}
/**
 * Past dates of a recurrence the statement has not reached yet (« Seulement quand elle apparaît sur le relevé »):
 * the bank may still debit them, so they still count in « ce qu’il vous reste », but not in the balance. A date the
 * statement already covers without the operation is not counted at all; after a month, a date stops waiting.
 */
export function waitingForStatement(budget: Budget, today = todayISO()): Transaction[] {
  if (budget.settings.pastRecurrences !== "statement") return [];
  const out: Transaction[] = [];
  for (const rule of budget.rules) {
    const cover = statementCoverage(budget, rule.accountId),
      acc = budget.accounts.find((a) => a.id === rule.accountId);
    if (!cover || !acc) continue;
    // The last days of a statement can still miss a debit that is on its way.
    let from = shiftDate(cover.to, -(STATEMENT_DELAY - 1));
    const monthAgo = shiftDate(today, -31);
    if (from < monthAgo) from = monthAgo;
    if (from <= acc.openingDate) from = shiftDate(acc.openingDate, 1);
    for (const t of occurrences(rule, from, today)) {
      // Recorded by hand meanwhile, or already linked to this recurrence: nothing to wait for.
      const seen = budget.transactions.some(
        (x) =>
          x.id === t.id ||
          (x.ruleId === rule.id && !x.id.startsWith("r:") && Math.abs(daysBetween(x.date, t.date)) <= 10) ||
          (!x.ruleId &&
            !x.transferId &&
            x.accountId === t.accountId &&
            x.amount > 0 === t.amount > 0 &&
            Math.abs(x.amount - t.amount) <= Math.abs(t.amount) * 0.03 &&
            Math.abs(daysBetween(x.date, t.date)) <= 10),
      );
      if (!seen) out.push({ ...t, note: "En attente du relevé" });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
export function overview(budget: Budget, today = todayISO()) {
  const b = materialize(budget, today),
    current = b.accounts.filter((a) => a.type !== "savings"),
    ids = new Set(current.map((a) => a.id));
  const total = current.reduce((s, a) => s + accountBalance(b, a.id, today), 0),
    saved = b.accounts.filter((a) => a.type === "savings").reduce((s, a) => s + accountBalance(b, a.id, today), 0);
  const salary = futureTransactions(b, shiftDate(today, 1), shiftDate(today, 370)).find(
    (t) => t.amount > 0 && t.category === "Salaire" && ids.has(t.accountId),
  );
  const monthEnd = dateISO(new Date(parseDate(today).getFullYear(), parseDate(today).getMonth() + 1, 0, 12));
  const end = b.settings.horizon === "salary" && salary ? shiftDate(salary.date, -1) : monthEnd;
  const future = futureTransactions(b, shiftDate(today, 1), end).filter((t) => ids.has(t.accountId));
  // Not on the statement yet: still to be debited (or credited), so counted like the charges to come.
  const waiting = waitingForStatement(b, today).filter((t) => ids.has(t.accountId));
  const expenses = Math.max(0, -[...future, ...waiting].filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0));
  const waitingIncome = waiting.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const monthStart = today.slice(0, 7) + "-01";
  const reserve =
    b.settings.reserve +
    b.goals.reduce(
      (s, g) =>
        s +
        Math.max(
          0,
          g.monthly -
            b.transactions
              .filter((t) => t.goalId === g.id && t.amount > 0 && t.date >= monthStart && t.date <= today)
              .reduce((sum, t) => sum + t.amount, 0),
        ),
      0,
    );
  const available = total + waitingIncome - expenses - reserve,
    days = Math.max(1, daysBetween(today, end) + 1);
  const monthly = b.transactions.filter((t) => t.date >= monthStart && t.date <= today && !t.transferId);
  return {
    total,
    saved,
    salary,
    end,
    expenses,
    waiting,
    waitingIncome,
    reserve,
    available,
    days,
    daily: Math.floor(Math.max(0, available) / days),
    income: monthly.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0),
    spent: Math.max(0, -monthly.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0)),
  };
}
export function demoBudget(today = todayISO()): Budget {
  const d = parseDate(today),
    month = today.slice(0, 7),
    b = emptyBudget("Alex");
  b.accounts = [
    {
      id: "demo-c",
      name: "Compte du quotidien",
      bank: "Mon compte principal",
      type: "current",
      openingBalance: 248640,
      openingDate: month + "-01",
      color: colors[0],
    },
    {
      id: "demo-s",
      name: "Livret d’épargne",
      bank: "Pour demain",
      type: "savings",
      openingBalance: 425000,
      openingDate: month + "-01",
      color: colors[1],
    },
  ];
  const samples: [string, number, string, number][] = [
    ["Le café du coin", -480, "Restaurants", 0],
    ["Courses du quotidien", -6245, "Alimentation", 1],
    ["Spotify", -1214, "Abonnements", 2],
    ["Un trajet en ville", -260, "Transport", 2],
    ["Librairie du quartier", -2450, "Shopping", 3],
    ["Dîner entre amis", -3850, "Restaurants", 4],
    ["Cinéma", -1400, "Loisirs", 6],
  ];
  b.transactions = samples
    .map(([label, amount, category, ago], i) => ({
      id: `demo-t${i}`,
      label,
      amount,
      category,
      date: shiftDate(today, -ago),
      accountId: "demo-c",
      note: "",
    }))
    .filter((t) => t.date >= month + "-01");
  const next = shiftDate(today, 1);
  b.rules = [
    {
      id: "demo-salary",
      label: "Mon salaire",
      amount: 245000,
      accountId: "demo-c",
      category: "Salaire",
      startDate: next,
      endDate: "",
      frequency: "monthly",
      timing: "last-business-day",
      day: 28,
      active: true,
      holidays: "FR",
      excludedDates: [],
    },
    {
      id: "demo-rent",
      label: "Loyer",
      amount: -78000,
      accountId: "demo-c",
      category: "Logement",
      startDate: next,
      endDate: "",
      frequency: "monthly",
      timing: "date",
      day: Math.min(d.getDate() + 2, 28),
      active: true,
      holidays: "FR",
      excludedDates: [],
    },
    {
      id: "demo-phone",
      label: "Forfait mobile",
      amount: -1999,
      accountId: "demo-c",
      category: "Abonnements",
      startDate: next,
      endDate: "",
      frequency: "monthly",
      timing: "date",
      day: Math.min(d.getDate() + 3, 28),
      active: true,
      holidays: "FR",
      excludedDates: [],
    },
  ];
  b.goals = [
    {
      id: "demo-g1",
      name: "Une escapade au soleil",
      target: 200000,
      saved: 125000,
      monthly: 15000,
      color: colors[2],
      icon: "sun",
      deadline: dateISO(new Date(d.getFullYear() + 1, 5, 1, 12)),
    },
    {
      id: "demo-g2",
      name: "Le coussin de sécurité",
      target: 600000,
      saved: 300000,
      monthly: 20000,
      color: colors[1],
      icon: "shield",
      deadline: "",
    },
  ];
  return b;
}
