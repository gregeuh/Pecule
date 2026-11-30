"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { money, parseDate, type Budget } from "../lib/budget";
import { savingsBridge, type SavingsBridge } from "../lib/savings-bridge";

const day = (date: string) =>
  parseDate(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/**
 * « Combler le mois »: how much to move from savings to the current account, and by when.
 * Pécule records the transfer; the bank transfer itself is still to do.
 */
export default function SavingsBridgeSheet({
  budget,
  today,
  busy,
  onConfirm,
  onClose,
}: {
  budget: Budget;
  today: string;
  busy: boolean;
  onConfirm: (bridge: SavingsBridge, amount: number, remind: boolean) => void;
  onClose: () => void;
}) {
  const bridge = savingsBridge(budget, today);
  const [choice, setChoice] = useState<string>("juste");
  const [remind, setRemind] = useState(true);
  if (!bridge)
    return (
      <div className="savings-bridge">
        <p className="savings-bridge-done">Votre compte ne passe plus sous zéro d’ici la paie : rien à combler.</p>
        <button type="button" className="secondary full-width" onClick={onClose}>
          Fermer
        </button>
      </div>
    );
  const option = bridge.options.find((o) => o.id === choice) ?? bridge.options[0];
  const after = bridge.sourceBalance - option.amount;
  const touchesGoals = bridge.goals.length > 0 && option.amount > bridge.free;
  return (
    <div className="savings-bridge">
      <div className="savings-bridge-head">
        <span>
          Du {bridge.source.name} vers le {bridge.account.name}
        </span>
        <strong>{money(option.amount, false)}</strong>
        <span>{bridge.by > today ? `au plus tard le ${day(bridge.by)}` : "dès aujourd’hui"}</span>
      </div>

      <section className="ios-group">
        <h3 className="ios-group-title">Combien ?</h3>
        <div className="ios-plate" role="radiogroup" aria-label="Montant à virer">
          {bridge.options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={o.id === option.id}
              className="ios-row ios-choice"
              onClick={() => setChoice(o.id)}
            >
              <span className="ios-label">
                {o.label}
                <small>{o.hint}</small>
              </span>
              <span className="ios-value">{money(o.amount, false)}</span>
              <Check className="ios-check" size={19} strokeWidth={2.6} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <div className="savings-bridge-impact">
        <span>
          <span>{bridge.source.name}</span>
          <span>
            {money(bridge.sourceBalance, false)} → <b>{money(after, false)}</b>
          </span>
        </span>
        {bridge.goals.length > 0 && (
          <span className={touchesGoals ? "savings-bridge-warning" : "savings-bridge-ok"}>
            {touchesGoals
              ? `Ce montant entame l’argent réservé à vos objectifs (${bridge.goals.map((g) => g.name).join(", ")}).`
              : `Vos objectifs (${bridge.goals.map((g) => g.name).join(", ")}) ne sont pas touchés.`}
          </span>
        )}
      </div>

      <label className="savings-bridge-remind">
        <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.currentTarget.checked)} />
        <span>Me proposer de le remettre à la prochaine paie</span>
      </label>

      <button
        type="button"
        className="primary full-width"
        disabled={busy}
        onClick={() => onConfirm(bridge, option.amount, remind)}
      >
        Enregistrer le virement de {money(option.amount, false)}
      </button>
      <p className="savings-bridge-note">
        Pécule l’enregistre ; le virement reste à faire dans l’appli de votre banque.
      </p>
    </div>
  );
}
