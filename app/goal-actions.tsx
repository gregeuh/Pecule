"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { shortDate, type Goal } from "../lib/budget";
import { goalProgress } from "../lib/budget-presentation";

/** The detail of a savings goal: where it stands, then add money, modify, or delete (still confirmed). */
export default function GoalActions({
  goal: g,
  hidden,
  m,
  onGive,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  hidden: boolean;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onGive: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { percent } = goalProgress(g.saved, g.target);
  return (
    <div className="rule-actions-sheet">
      <p className="rule-actions-summary">
        <b>
          {m(g.saved, false)} sur {m(g.target, false)}
        </b>
        <small>
          {hidden ? "Progression masquée" : `${percent} % du chemin`}
          {g.monthly > 0 ? ` · ${m(g.monthly, false)} réservés par mois` : ""}
          {g.deadline ? ` · jusqu’au ${shortDate(g.deadline)} ${g.deadline.slice(0, 4)}` : ""}
        </small>
        {!hidden && g.saved < g.target && (
          <small className="goal-remaining">
            <strong>{m(g.target - g.saved, false)}</strong> restent à mettre de côté
          </small>
        )}
      </p>
      <button type="button" className="primary full-width" onClick={onGive}>
        <Plus size={16} aria-hidden="true" />
        Mettre de côté
      </button>
      <button type="button" className="secondary full-width" onClick={onEdit}>
        <Pencil size={16} aria-hidden="true" />
        Modifier
      </button>
      <button type="button" className="destructive-action rule-actions-delete" onClick={onDelete}>
        <Trash2 size={16} aria-hidden="true" />
        Supprimer cet objectif
      </button>
    </div>
  );
}
