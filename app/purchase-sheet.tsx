"use client";
import { useDeferredValue, useState } from "react";
import { ArrowUp, Check, Clock, Target, TriangleAlert, X } from "lucide-react";
import { money, parseDate, type Budget } from "../lib/budget";
import { parseAmount } from "../lib/csv";
import { simulatePurchase, type PurchaseSimulation, type PurchaseWhen } from "../lib/purchase-sim";

export type PurchaseAction =
  | { kind: "buy"; amount: number; label: string; date: string; accountId?: string }
  | { kind: "split"; amount: number; monthly: number; label: string }
  | { kind: "goal"; amount: number; monthly: number; label: string };

const day = (date: string, month = false) =>
  parseDate(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", ...(month ? { month: "long" } : {}) });

/**
 * « Est-ce que je peux me le permettre ? » (maquettes https://claude.ai/artifact/PGVZZrcVcc2sW3VKzpnnwc): a price,
 * today or after the pay, and the answer with what would be left. Nothing is recorded until « Je l'achète ».
 */
export default function PurchaseSheet({
  budget,
  today,
  accountId,
  hidden,
  onAction,
}: {
  budget: Budget;
  today: string;
  accountId: string;
  hidden: boolean;
  onAction: (action: PurchaseAction) => void;
}) {
  const [text, setText] = useState("");
  const [label, setLabel] = useState("");
  const [when, setWhen] = useState<PurchaseWhen>("now");
  const deferred = useDeferredValue(text);
  const amount = parseAmount(deferred) ?? 0;
  const valid = amount > 0;
  const s: PurchaseSimulation | null = valid ? simulatePurchase(budget, today, amount, when, accountId) : null;
  const m = (cents: number) => (hidden ? "•••• €" : money(cents, false));
  const name = label.trim() || "Achat";
  const canWait = !!simulatePurchase(budget, today, 0, "now", accountId).payday;
  const verdict =
    s?.tone === "good"
      ? "Oui, sans souci"
      : s?.tone === "tight"
        ? "Oui, mais ce sera juste"
        : s?.when === "now"
          ? "Pas avant la paie"
          : "Ce sera difficile";
  const until = s?.untilPay ? "jusqu’à la paie" : "jusqu’à la fin du mois";
  return (
    <div className="purchase-sim">
      <label className="purchase-amount">
        <span>Prix</span>
        <span>
          <input
            inputMode="decimal"
            autoFocus
            autoComplete="off"
            aria-label="Prix de l’achat"
            placeholder="0"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <b aria-hidden="true">€</b>
        </span>
      </label>
      <div className="purchase-chips" role="group" aria-label="Montants rapides">
        {[50, 100, 250, 500].map((v) => (
          <button key={v} type="button" onClick={() => setText(String(v))}>
            {v} €
          </button>
        ))}
      </div>
      <label className="purchase-label">
        <span>Quoi</span>
        <input
          autoComplete="off"
          placeholder="Facultatif"
          aria-label="Ce que vous voulez acheter"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </label>
      {canWait && (
        <div className="purchase-when" role="group" aria-label="Quand">
          <button type="button" aria-pressed={when === "now"} onClick={() => setWhen("now")}>
            Aujourd’hui
          </button>
          <button type="button" aria-pressed={when === "pay"} onClick={() => setWhen("pay")}>
            Après la paie
          </button>
        </div>
      )}

      {!s ? (
        <p className="purchase-hint">Tapez un prix : Pécule vous dit ce qu’il vous resterait.</p>
      ) : (
        <>
          <section className="purchase-result" data-tone={s.tone} aria-live="polite" aria-label="Réponse">
            <div className="purchase-verdict">
              <span aria-hidden="true">
                {s.tone === "good" ? <Check size={22} /> : s.tone === "tight" ? <TriangleAlert size={22} /> : <X size={22} />}
              </span>
              <span>
                <strong>{verdict}</strong>
                <small>
                  {s.when === "pay" ? `Acheté le ${day(s.date)}, après la paie.` : `Acheté aujourd’hui.`}
                </small>
              </span>
            </div>
            <p className="purchase-rest">
              <span>{s.when === "pay" ? "Il vous resterait sur le mois suivant" : `Il vous resterait ${until}`}</span>
              <b>{hidden ? "•••• €" : money(s.rest, false)}</b>
            </p>
            <span className="purchase-bar" aria-hidden="true">
              <i style={{ width: `${Math.max(0, Math.min(100, (s.rest / Math.max(1, s.before)) * 100))}%` }} />
            </span>
            <p className="purchase-daily">
              <span>Par jour</span>
              <b>
                {m(s.daily)} <small>au lieu de {m(s.dailyBefore)}</small>
              </b>
            </p>
            {s.lowest && (
              <p className="purchase-warning" role="status">
                Le {day(s.lowest.date, true)}
                {s.lowest.cause ? `, après « ${s.lowest.cause} »,` : ","} votre compte passerait à{" "}
                {hidden ? "•••• €" : money(s.lowest.amount, false)}.
              </p>
            )}
          </section>

          {s.alternatives && (
            <section className="purchase-alternatives" aria-labelledby="purchase-other">
              <h3 id="purchase-other">Les autres façons</h3>
              <ul>
                {s.alternatives.fromSavings && (
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        onAction({ kind: "buy", amount, label: name, date: today, accountId: s.alternatives!.fromSavings!.accountId })
                      }
                    >
                      <span className="purchase-alt-icon" data-kind="savings" aria-hidden="true">
                        <ArrowUp size={18} />
                      </span>
                      <span>
                        <strong>Payer avec le {s.alternatives.fromSavings.name}</strong>
                        <small>
                          Il passerait de {m(s.alternatives.fromSavings.before)} à {m(s.alternatives.fromSavings.after)}.{" "}
                          {amount <= s.alternatives.fromSavings.free
                            ? "Vos objectifs restent intacts."
                            : "Ce montant entame l’argent de vos objectifs."}
                        </small>
                      </span>
                    </button>
                  </li>
                )}
                {s.alternatives.wait && (
                  <li>
                    <button type="button" onClick={() => setWhen("pay")}>
                      <span className="purchase-alt-icon" data-kind="wait" aria-hidden="true">
                        <Clock size={18} />
                      </span>
                      <span>
                        <strong>Attendre la paie ({day(s.alternatives.wait.date)})</strong>
                        <small>
                          Il vous resterait {m(s.alternatives.wait.rest)} sur le mois suivant, soit{" "}
                          {m(s.alternatives.wait.daily)} par jour.
                        </small>
                      </span>
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => onAction({ kind: "split", amount, monthly: s.alternatives!.split.monthly, label: name })}
                  >
                    <span className="purchase-alt-icon" data-kind="split" aria-hidden="true">
                      ×3
                    </span>
                    <span>
                      <strong>Payer en 3 fois</strong>
                      <small>
                        {m(s.alternatives.split.monthly)} par mois sur 3 mois. Il vous resterait{" "}
                        {m(s.alternatives.split.rest)} {until}.
                      </small>
                    </span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onAction({ kind: "goal", amount, monthly: s.alternatives!.goal.monthly, label: name })}
                  >
                    <span className="purchase-alt-icon" data-kind="goal" aria-hidden="true">
                      <Target size={18} />
                    </span>
                    <span>
                      <strong>En faire un objectif</strong>
                      <small>
                        {m(s.alternatives.goal.monthly)} par mois : prêt en{" "}
                        {parseDate(s.alternatives.goal.ready).toLocaleDateString("fr-FR", { month: "long" })}.
                      </small>
                    </span>
                  </button>
                </li>
              </ul>
            </section>
          )}

          <div className="purchase-actions">
            <button
              type="button"
              className="primary"
              onClick={() => onAction({ kind: "buy", amount, label: name, date: s.date })}
            >
              Je l’achète : l’ajouter aux dépenses
            </button>
            {!s.alternatives && (
              <button
                type="button"
                className="secondary"
                onClick={() => onAction({ kind: "goal", amount, monthly: Math.ceil(amount / 4 / 500) * 500, label: name })}
              >
                Mettre de côté pour plus tard
              </button>
            )}
          </div>
          <p className="purchase-note">
            Rien n’est enregistré tant que vous ne choisissez pas. Le calcul est celui de « Ce qu’il vous reste » : le
            loyer et les prélèvements prévus sont déjà comptés.
          </p>
        </>
      )}
    </div>
  );
}
