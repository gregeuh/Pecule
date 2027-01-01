"use client";
import { Plus } from "lucide-react";
import { accountBalance, parseDate, shiftDate, type Budget } from "../lib/budget";
import { goalProgress } from "../lib/budget-presentation";
import { recurrenceMonthSummary, recurrencesBetween } from "../lib/recurrence-calendar";
import { isUnrecorded } from "../lib/catch-up";
import { monthChange, savingsAccounts } from "../lib/savings";

type Props = {
  budget: Budget;
  today: string;
  /** Last day of the period (the day before payday, or the end of the month). */
  end: string;
  untilPayday: boolean;
  spent: number;
  income: number;
  hidden: boolean;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onAccounts: () => void;
  onRecurring: () => void;
  onTransactions: () => void;
  onGoals: () => void;
};

/** iPhone home: the desktop dashboard as four calm rows, everything at a glance. Each row opens its page. */
export default function HomeTiles(p: Props) {
  const b = p.budget;
  const month = parseDate(p.today).toLocaleDateString("fr-FR", { month: "long" });
  const accounts = [...b.accounts].sort((a, c) => Number(a.type === "savings") - Number(c.type === "savings"));
  const total = b.accounts.reduce((sum, a) => sum + accountBalance(b, a.id, p.today), 0);
  const summary = recurrenceMonthSummary(b, p.today, p.end);
  const next = recurrencesBetween(b, shiftDate(p.today, 1), shiftDate(p.today, 45)).slice(0, 3);
  const goal = b.goals[0];
  const livret = savingsAccounts(b)[0];
  const change = livret ? monthChange(b, livret.id, p.today) : 0;
  const { percent } = goal ? goalProgress(goal.saved, goal.target) : { percent: 0 };
  const until = p.untilPayday ? "avant la paie" : "d’ici la fin du mois";
  // Nothing received yet this month: say when the pay arrives rather than show « 0,00 € ».
  const salary =
    p.income === 0
      ? recurrencesBetween(b, shiftDate(p.today, 1), shiftDate(p.today, 45)).find(
          (t) => t.amount > 0 && t.category === "Salaire",
        )
      : undefined;
  const unrecorded = b.transactions.reduce(
    (sum, t) =>
      t.amount < 0 && isUnrecorded(t) && t.date.startsWith(p.today.slice(0, 7)) && t.date <= p.today
        ? sum - t.amount
        : sum,
    0,
  );
  const goals = b.goals.filter((g) => g.target > 0).slice(0, 2);
  const nextCharges = next.filter((t) => t.amount < 0).slice(0, 2);
  const day = (date: string) => parseDate(date).getDate();
  // Calm rows (« accueil calme » of the video: Muji, Pentagram, Linear): a name, one line of detail, one figure.
  return (
    <div className="home-tiles home-rows">
      <button
        type="button"
        className="home-tile home-tile-accounts home-row"
        aria-label={`Mes comptes : ${p.hidden ? "soldes masqués" : p.m(total)} sur ${b.accounts.length} compte${b.accounts.length > 1 ? "s" : ""}`}
        onClick={p.onAccounts}
      >
        <span className="home-row-text">
          <span className="home-tile-title">Mes comptes</span>
          <small className="home-row-detail">
            {accounts.length
              ? accounts
                  .slice(0, 2)
                  .map((a) => a.name)
                  .join(" et ") +
                (accounts.length > 2 ? ` et ${accounts.length - 2} autre${accounts.length > 3 ? "s" : ""}` : "")
              : "Ajoutez votre premier compte"}
          </small>
        </span>
        <span className="home-tile-figure">
          <b>{p.m(total)}</b>
        </span>
      </button>

      <button type="button" className="home-tile home-tile-recurring home-row" onClick={p.onRecurring}>
        <span className="home-row-text">
          <span className="home-tile-title">{summary.chargesCount > 0 ? "Encore à payer" : "Récurrences"}</span>
          <small className="home-row-detail">
            {nextCharges.length
              ? nextCharges.map((t) => `${t.label} le ${day(t.date)}`).join(", ")
              : summary.chargesCount > 0
                ? `Plus aucune charge ${until}`
                : "Loyer, salaire, abonnements : prévoyez-les ici."}
          </small>
        </span>
        {summary.chargesCount > 0 && summary.remaining > 0 && (
          <span className="home-tile-figure">
            <b>{p.m(summary.remaining)}</b>
          </span>
        )}
      </button>

      <button type="button" className="home-tile home-tile-month home-row" onClick={p.onTransactions}>
        <span className="home-row-text">
          <span className="home-tile-title">Dépensé en {month}</span>
          <small className="home-row-detail">
            {unrecorded > 0 ? (
              <>Dont {p.m(unrecorded)} non notés</>
            ) : salary ? (
              <>
                Salaire attendu{" "}
                {parseDate(salary.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}
              </>
            ) : (
              <>
                Revenus <b className={p.income > 0 ? "positive" : undefined}>{p.m(p.income)}</b>
              </>
            )}
          </small>
        </span>
        <span className="home-tile-figure">
          <b>{p.m(p.spent)}</b>
        </span>
      </button>

      {livret ? (
        <button
          type="button"
          className="home-tile home-tile-savings home-row"
          aria-label={`Épargne, ${livret.name} : ${p.hidden ? "solde masqué" : p.m(accountBalance(b, livret.id, p.today))}`}
          onClick={p.onGoals}
        >
          <span className="home-row-text">
            <span className="home-tile-title">Épargne · {livret.name}</span>
            <small className="home-row-detail">
              {!p.hidden && goals.length
                ? goals.map((g) => (
                    <span key={g.id} className="home-tile-goal-line">
                      {g.name} <b>{goalProgress(g.saved, g.target).percent} %</b>
                    </span>
                  ))
                : change !== 0 && !p.hidden
                  ? `${p.m(change, false, true)} en ${month}`
                  : "Votre livret"}
            </small>
          </span>
          <span className="home-tile-figure">
            <b>{p.m(accountBalance(b, livret.id, p.today))}</b>
          </span>
        </button>
      ) : goal ? (
        <button type="button" className="home-tile home-tile-goal home-row" onClick={p.onGoals}>
          <span className="home-row-text">
            <span className="home-tile-title">{goal.name}</span>
            <small className="home-row-detail">
              {p.m(goal.saved, false)} sur {p.m(goal.target, false)}
            </small>
          </span>
          <span className="home-tile-figure">
            <b>{p.hidden ? "•" : `${percent} %`}</b>
          </span>
        </button>
      ) : (
        <button type="button" className="home-tile home-tile-add home-row" onClick={p.onGoals}>
          <span className="home-row-text">
            <span className="home-tile-title">Créer un objectif d’épargne</span>
          </span>
          <Plus size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
