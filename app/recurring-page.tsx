"use client";
import type { RefObject } from "react";
import { ArrowDownLeft, CalendarDays, ChevronDown, Plus, Repeat2 } from "lucide-react";
import { futureTransactions, shiftDate, type Budget, type Rule } from "../lib/budget";
import { transactionRecurrence } from "../lib/transaction-recurrence";
import AnimatedDetails from "./animated-details";
import Empty from "./budget-empty";
import type { Modal } from "./budget-modal";
import PaydayAgenda from "./payday-agenda";
import PriceHistory from "./price-history";
import RecurrenceCalendar from "./recurrence-calendar";
import BudgetChecks from "./budget-checks";
import RecurringItem, { type RuleState } from "./recurring-item";
import RecurringSuggestions from "./recurring-suggestions";
import SubscriptionOverview from "./subscription-overview";

export type RecurringPageProps = {
  budget: Budget;
  today: string;
  hidden: boolean;
  busy: boolean;
  /** Amount formatter that honours the privacy mode. */
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  open: (modal: Modal) => void;
  save: (next: Budget, message?: string) => Promise<boolean>;
  setToast: (message: string) => void;
  recurrenceMotion: RefObject<HTMLUListElement | null>;
};

/** Récurrences: subscriptions, suggestions and scheduled income and expenses. */
export default function RecurringPage({
  budget: b,
  today,
  hidden,
  busy,
  m,
  open,
  save,
  setToast,
  recurrenceMotion,
}: RecurringPageProps) {
  const ruleState = (r: Rule): RuleState => (r.endDate && r.endDate < today ? "ended" : r.active ? "active" : "paused");
  return (
    <>
      <PaydayAgenda
        budget={b}
        today={today}
        m={m}
        onOpen={(t) => {
          const rule = b.rules.find((r) => r.id === t.ruleId);
          if (rule) open({ type: "rule", item: rule });
        }}
      />
      <BudgetChecks budget={b} today={today} busy={busy} m={m} save={save} />
      <RecurrenceCalendar
        budget={b}
        today={today}
        m={m}
        onOpen={(t) => {
          const rule = b.rules.find((r) => r.id === t.ruleId);
          if (rule) open({ type: "rule", item: rule });
        }}
      />
      <PriceHistory budget={b} today={today} m={m} onOpen={(item) => open({ type: "rule", item })} />
      <SubscriptionOverview
        budget={b}
        today={today}
        hidden={hidden}
        onEdit={(item) => open({ type: "rule", item })}
        onCreate={(item) => {
          const proposal = transactionRecurrence(item, b, today);
          if (proposal) open({ type: "rule", proposal, sourceTransactionId: item.id });
          else setToast("Ouvrez cette opération pour vérifier ses données avant de prévoir la suite.");
        }}
      />
      <RecurringSuggestions
        budget={b}
        today={today}
        hidden={hidden}
        onReview={(suggestion) => open({ type: "rule", proposal: suggestion.rule })}
      />
      <AnimatedDetails className="recurrence-help">
        <summary>
          <CalendarDays size={18} />
          Dates et jours ouvrés
          <ChevronDown size={17} />
        </summary>
        <p>
          Choisissez une date fixe ou le dernier jour du mois hors week-end et jours fériés. Les opérations sont
          ajoutées à leur échéance, à partir de la date choisie.
        </p>
      </AnimatedDetails>
      {(
        [
          ["Les rentrées d’argent", (r: Rule) => ruleState(r) === "active" && r.amount > 0],
          ["Les dépenses récurrentes", (r: Rule) => ruleState(r) === "active" && r.amount <= 0],
          ["En pause", (r: Rule) => ruleState(r) === "paused"],
          ["Terminées", (r: Rule) => ruleState(r) === "ended"],
        ] as [string, (r: Rule) => boolean][]
      ).map(([title, keep], i) => {
        const rules = b.rules.filter(keep);
        // Income and expenses always show (with a way to add one); paused and ended only when there are some.
        if (!rules.length && i > 1) return null;
        const income = i === 0;
        return (
          <section className="recurring-section" key={title}>
            <div className="section-heading">
              <h2>{title}</h2>
              <span>
                {rules.length} récurrence{rules.length > 1 ? "s" : ""}
              </span>
            </div>
            {rules.length ? (
              <ul ref={i === 1 ? recurrenceMotion : undefined} className="rule-list">
                {rules.map((r) => (
                  <RecurringItem
                    key={r.id}
                    rule={r}
                    state={ruleState(r)}
                    next={
                      futureTransactions(
                        { ...b, rules: [r], transactions: [] },
                        shiftDate(today, 1),
                        shiftDate(today, 370),
                      )[0]
                    }
                    formatMoney={(n) => m(n, true, true)}
                    onOpen={() => open({ type: "rule-actions", ruleId: r.id })}
                  />
                ))}
              </ul>
            ) : (
              <div className="card">
                <Empty
                  icon={income ? ArrowDownLeft : Repeat2}
                  title={income ? "Prévoyez votre prochain revenu" : "Anticipez les sorties d’argent"}
                  description={
                    income
                      ? "Salaire, allocation, revenu complémentaire : chacun a son rythme."
                      : "Loyer, abonnement, assurance… gardez une longueur d’avance."
                  }
                  action={
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => (b.accounts.length ? open({ type: "rule" }) : open({ type: "account" }))}
                    >
                      Ajouter une récurrence <Plus size={14} />
                    </button>
                  }
                />
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
