"use client";
import { monthlyBrief } from "../lib/monthly-brief";
import MonthlyBrief from "./monthly-brief";
import AnimatedDetails from "./animated-details";
import { useState } from "react";
import { spendingInsights, spendingAlerts } from "../lib/spending-insights";
import { money, parseDate, type Budget } from "../lib/budget";
import { monthName as fullMonth, previousMonthOf } from "../lib/month-review";
export default function SpendingInsights({
  budget,
  month,
  today,
  hidden,
  onReview,
}: {
  budget: Budget;
  month: string;
  today: string;
  hidden: boolean;
  /** Opens the review of a finished month. */
  onReview?: (month: string) => void;
}) {
  const [shown, setShown] = useState(8),
    summary = spendingInsights(budget, month, today),
    brief = monthlyBrief(budget, month, today),
    alerts = spendingAlerts(budget, month, today);
  const m = (n: number) => (hidden ? "•••• €" : money(n)),
    maximum = Math.max(1, ...summary.history.map((m) => m.total)),
    totalPositive = summary.current.categories.reduce((n, c) => n + Math.max(0, c.amount), 0);
  const monthName = (month: string) =>
    parseDate(month + "-01").toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
  return (
    <AnimatedDetails className="card spending-insights">
      <summary>
        Comprendre mes dépenses
        {!hidden && alerts.length > 0
          ? ` · ${alerts.length} seuil${alerts.length > 1 ? "s" : ""} atteint${alerts.length > 1 ? "s" : ""}`
          : ""}
      </summary>
      <div className="insight-content">
        <MonthlyBrief budget={budget} month={month} today={today} hidden={hidden} />
        {(() => {
          // A finished month has its review; in the first week, the month that just ended too.
          const current = today.slice(0, 7);
          const target = month < current ? month : Number(today.slice(8)) <= 7 ? previousMonthOf(current) : null;
          return (
            target &&
            onReview && (
              <button type="button" className="secondary month-review-open" onClick={() => onReview(target)}>
                Voir le bilan de {fullMonth(target)}
              </button>
            )
          );
        })()}
        <p>
          Opérations comptabilisées, remboursements déduits dans leur catégorie. Les virements internes, l’épargne et
          les revenus sont exclus.
        </p>
        {month === today.slice(0, 7) && (
          <p className="field-hint">
            Le mois en cours est comparé au même stade du mois précédent. L’historique plus bas présente les totaux de
            chaque mois.
          </p>
        )}
        <dl className="insight-totals">
          <div>
            <dt>Ce mois sélectionné</dt>
            <dd>{m(summary.current.total)}</dd>
          </div>
          <div>
            <dt>{brief.partial ? "Mois précédent au même stade" : "Mois précédent"}</dt>
            <dd>{m(brief.previous.total)}</dd>
          </div>
          <div>
            <dt>Écart</dt>
            <dd>{hidden ? m(0) : money(summary.current.total - brief.previous.total, true, true)}</dd>
          </div>
        </dl>
        {!summary.current.count ? (
          <p>Aucune opération comptabilisée pour ce mois. Importez un relevé ou ajoutez vos dépenses.</p>
        ) : (
          <>
            <h3>Par catégorie</h3>
            <ul className="insight-list">
              {summary.current.categories.slice(0, shown).map((row) => (
                <li key={row.category}>
                  <span>{row.category}</span>
                  <strong>{m(row.amount)}</strong>
                  <span className="insight-track" aria-hidden="true">
                    <span
                      style={{
                        width: hidden
                          ? "0%"
                          : `${totalPositive ? (Math.max(0, row.amount) / totalPositive) * 100 : 0}%`,
                      }}
                    />
                  </span>
                </li>
              ))}
            </ul>
            {shown < summary.current.categories.length && (
              <button type="button" className="text-button" onClick={() => setShown(shown + 8)}>
                Afficher 8 catégories de plus
              </button>
            )}
          </>
        )}
        <h3>Les six derniers mois</h3>
        <ul className="insight-list">
          {summary.history.map((row) => (
            <li key={row.month}>
              <span>{monthName(row.month)}</span>
              <strong>{m(row.total)}</strong>
              <span className="insight-track" aria-hidden="true">
                <span style={{ width: hidden ? "0%" : `${(Math.max(0, row.total) / maximum) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
        {!!alerts.length && !hidden && (
          <div className="info-callout">
            <div>
              <h3>Vos seuils de catégories</h3>
              {alerts.map((alert) => (
                <p key={alert.category}>
                  {alert.category} : {m(alert.spent)} sur un seuil de {m(alert.limit)}.
                </p>
              ))}
            </div>
          </div>
        )}
        <p className="field-hint">
          Ces analyses portent sur les opérations présentes dans Pécule. Un historique incomplet limite les
          comparaisons. Les seuils sont consultables dans l’application, sans e-mail ni notification externe.
        </p>
      </div>
    </AnimatedDetails>
  );
}
