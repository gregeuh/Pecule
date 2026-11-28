"use client";
import { ChevronRight } from "lucide-react";
import { type Rule, type Transaction, shortDate } from "../lib/budget";
import CategoryIcon from "./category-icon";
import { MerchantIcon } from "./merchant-fields";

export type RuleState = "active" | "paused" | "ended";

/** What the line under a recurrence's name says: its next date, or why it has none. */
export function ruleWhen(r: Rule, state: RuleState, next?: Transaction) {
  if (state === "ended") return "Terminée";
  if (state === "paused") return "En pause";
  return next ? `Prochaine : ${shortDate(next.date)}` : "Aucune échéance sur 12 mois";
}

/** One recurrence on one line; a tap opens its actions (modify, pause, delete) in a sheet. */
export default function RecurringItem({
  rule: r,
  state,
  next,
  formatMoney,
  onOpen,
}: {
  rule: Rule;
  state: RuleState;
  next?: Transaction;
  formatMoney: (amount: number) => string;
  onOpen: () => void;
}) {
  return (
    <li className="rule-card rule-row" data-rule-state={state}>
      <button type="button" aria-haspopup="dialog" onClick={onOpen}>
        <MerchantIcon
          label={r.label}
          merchantId={r.merchantId}
          customIconUrl={r.customIconUrl}
          fallback={<CategoryIcon category={r.category} />}
        />
        <span className="rule-row-text">
          <strong>{r.label}</strong>
          <small>{ruleWhen(r, state, next)}</small>
        </span>
        <b className={r.amount > 0 ? "positive" : undefined}>{formatMoney(r.amount)}</b>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </li>
  );
}
