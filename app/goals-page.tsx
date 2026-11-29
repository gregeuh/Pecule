"use client";
import InfoNote from "./info-note";
import type { CSSProperties } from "react";
import { Plus, Sparkles } from "lucide-react";
import type { Budget } from "../lib/budget";
import { walletColor } from "../lib/wallet-presentation";
import { goalProgress } from "../lib/budget-presentation";
import type { Modal } from "./budget-modal";
import SavingsOverview from "./savings-overview";
import { looseGoals, savingsAccounts } from "../lib/savings";

export type GoalsPageProps = {
  budget: Budget;
  today: string;
  hidden: boolean;
  /** Amount formatter that honours the privacy mode. */
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  open: (modal: Modal) => void;
};

/** Mon épargne: savings goals, progress and monthly reserves. */
export default function GoalsPage({ budget: b, today, hidden, m, open }: GoalsPageProps) {
  const withSavings = savingsAccounts(b).length > 0;
  const goals = withSavings ? looseGoals(b) : b.goals;
  return (
    <>
      {withSavings && <SavingsOverview budget={b} today={today} hidden={hidden} m={m} open={open} />}
      {withSavings && goals.length > 0 && (
        <div className="section-heading savings-loose-title">
          <h2>Suivis à part</h2>
          <span>Pas encore rangés dans un livret</span>
        </div>
      )}
      {!withSavings && (
        <div className="goal-intro">
          <div>
            <h2>
              {m(
                b.goals.reduce((s, g) => s + g.saved, 0),
                false,
              )}{" "}
              <span>déjà consacrés à vos projets.</span>
            </h2>
            <p>Le suivi de vos objectifs est indépendant du solde de vos livrets.</p>
          </div>
          <div className="goal-intro-icon">
            <Sparkles size={32} strokeWidth={1.2} />
          </div>
        </div>
      )}
      {goals.length > 0 && (
        <ul className="goal-list">
          {goals.map((g) => {
            const { share, percent } = goalProgress(g.saved, g.target);
            return (
              <li className="goal-card goal-row" key={g.id}>
                <span
                  className="goal-ring"
                  aria-hidden="true"
                  style={{ "--share": `${hidden ? 0 : share}%`, "--item-color": walletColor(g.color) } as CSSProperties}
                >
                  <span>{hidden ? "•" : `${percent} %`}</span>
                </span>
                <button
                  type="button"
                  className="goal-row-open"
                  aria-haspopup="dialog"
                  onClick={() => open({ type: "goal-actions", goalId: g.id })}
                >
                  <strong>{g.name}</strong>
                  <small>
                    {m(g.saved, false)} sur {m(g.target, false)}
                  </small>
                </button>
                <button
                  type="button"
                  className="secondary compact goal-row-give"
                  aria-label={`Mettre de côté pour ${g.name}`}
                  onClick={() => open({ type: "contribution", goal: g })}
                >
                  <Plus size={18} aria-hidden="true" />
                  <span className="goal-row-give-label">Mettre de côté</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!withSavings && (
        <button className="goal-add" type="button" onClick={() => open({ type: "goal" })}>
          <Plus size={18} aria-hidden="true" />
          Nouvel objectif
        </button>
      )}
      {!withSavings && (
        <InfoNote title="Votre épargne reste un choix.">
          <p>
            Choisissez votre objectif et votre réserve mensuelle. Cette réserve réduit le disponible sans déplacer
            d’argent. Un versement enregistré entre un compte courant et un compte d’épargne réduit la réserve restante
            du mois. Ajoutez votre livret comme compte d’épargne pour suivre votre épargne à partir de son vrai solde.
          </p>
        </InfoNote>
      )}
    </>
  );
}
