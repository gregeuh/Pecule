"use client";
import { Pause, Pencil, Play, Trash2 } from "lucide-react";
import { futureTransactions, shiftDate, type Budget, type Rule } from "../lib/budget";
import { ruleWhen } from "./recurring-item";

/** The sheet a recurrence opens: modify, pause or resume, and delete (which still asks for confirmation). */
export default function RuleActions({
  budget: b,
  rule: r,
  today,
  busy,
  m,
  onEdit,
  onToggle,
  onDelete,
}: {
  budget: Budget;
  rule: Rule;
  today: string;
  busy: boolean;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const state = r.endDate && r.endDate < today ? "ended" : r.active ? "active" : "paused";
  const next = futureTransactions(
    { ...b, rules: [r], transactions: [] },
    shiftDate(today, 1),
    shiftDate(today, 370),
  )[0];
  const rhythm = r.frequency === "weekly" ? "semaine" : r.frequency === "yearly" ? "an" : "mois";
  return (
    <div className="rule-actions-sheet">
      <p className="rule-actions-summary">
        <b className={r.amount > 0 ? "positive" : undefined}>
          {m(r.amount, true, true)} / {rhythm}
        </b>
        <small>
          {ruleWhen(r, state, next)} · {b.accounts.find((a) => a.id === r.accountId)?.name}
        </small>
      </p>
      <button type="button" className="primary full-width" disabled={busy} onClick={onEdit}>
        <Pencil size={16} aria-hidden="true" />
        Modifier
      </button>
      {state !== "ended" && (
        <button type="button" className="secondary full-width" disabled={busy} onClick={onToggle}>
          {r.active ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {r.active ? "Mettre en pause" : "Reprendre"}
        </button>
      )}
      <button type="button" className="destructive-action rule-actions-delete" disabled={busy} onClick={onDelete}>
        <Trash2 size={16} aria-hidden="true" />
        Supprimer la récurrence
      </button>
    </div>
  );
}
