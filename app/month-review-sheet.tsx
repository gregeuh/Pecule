"use client";
import { useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, FileDown, TrendingUp } from "lucide-react";
import { money } from "../lib/budget";
import { monthName, type MonthReview, type MonthReviewAdvice } from "../lib/month-review";
import CategoryIcon from "./category-icon";

/**
 * Le bilan d'un mois (maquettes B et C): the verdict, the month against the one before, what moved most, the goals,
 * the fixed payments and one piece of advice. « Enregistrer en PDF » prints the same page on A4.
 */
export default function MonthReviewSheet({
  review: r,
  hidden,
  busy,
  onAdvice,
}: {
  review: MonthReview;
  hidden: boolean;
  busy: boolean;
  onAdvice: (advice: MonthReviewAdvice) => void;
}) {
  const [declined, setDeclined] = useState(false);
  const m = (cents: number, signed = false) => (hidden ? "•••• €" : money(cents, false, signed));
  const month = monthName(r.month, true);
  const prev = monthName(r.previousMonth);
  const short = (month: string) =>
    new Date(`${month}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "short" });
  const widest = Math.max(r.spent, r.previousSpent, 1);
  const tight = r.verdict === "tight";
  return (
    <article className="month-review" data-verdict={r.verdict} aria-label={`Bilan de ${month}`}>
      <header className="month-review-print-head">
        <span>pécule.</span>
        <span>Bilan de {month}</span>
      </header>
      <div className="month-review-head">
        <span className="month-review-icon" aria-hidden="true">
          {tight ? <AlertTriangle size={30} /> : <TrendingUp size={30} />}
        </span>
        <span className="month-review-month">{month.charAt(0).toUpperCase() + month.slice(1)}</span>
        <h3>{r.title}</h3>
        <p>{hidden ? "Montants masqués." : r.sentence}</p>
      </div>

      {tight && r.causes && (
        <section className="month-review-card" aria-label="D’où ça vient">
          {r.causes.biggest && (
            <p className="month-review-line">
              <span>{r.causes.biggest.label}</span>
              <b>{m(r.causes.biggest.amount, true)}</b>
            </p>
          )}
          {r.causes.increase && (
            <p className="month-review-line">
              <span>{r.causes.increase.category}, plus que d’habitude</span>
              <b>{m(r.causes.increase.difference, true)}</b>
            </p>
          )}
          {r.causes.without !== null && r.causes.biggest && (
            <p className="month-review-note">
              Sans « {r.causes.biggest.label} », le compte serait resté à {m(r.causes.without)} au plus bas.
            </p>
          )}
        </section>
      )}

      <section className="month-review-card" aria-label="Dépenses comparées">
        <p className="month-review-total">
          <span>Dépensé en {monthName(r.month)}</span>
          <b>{m(r.spent)}</b>
        </p>
        {r.comparable && (
          <>
            <div className="month-review-bars" aria-hidden="true">
              <span>
                <small>{short(r.month)}</small>
                <i style={{ width: `${hidden ? 50 : (r.spent / widest) * 100}%` }} data-current />
              </span>
              <span>
                <small>{short(r.previousMonth)}</small>
                <i style={{ width: `${hidden ? 50 : (r.previousSpent / widest) * 100}%` }} />
              </span>
            </div>
            <p className="month-review-delta" data-tone={r.difference <= 0 ? "good" : "warn"}>
              {hidden
                ? "Comparaison masquée"
                : `${r.difference <= 0 ? "−" : "+"}${money(Math.abs(r.difference), false)} par rapport à ${prev} (${money(r.previousSpent, false)})`}
            </p>
          </>
        )}
        <div className="month-review-figures">
          <span>
            <small>Revenus</small>
            <b>{m(r.income)}</b>
          </span>
          <span>
            <small>Épargné</small>
            <b>{m(r.saved)}</b>
          </span>
          <span>
            <small>Restait {r.leftLabel}</small>
            <b>{m(r.left)}</b>
          </span>
        </div>
      </section>

      {r.changes.length > 0 && (
        <section aria-labelledby="review-moved">
          <h4 id="review-moved" className="month-review-group">
            Ce qui a le plus bougé
          </h4>
          <ul className="month-review-list">
            {r.changes.map((c) => (
              <li key={c.category}>
                <CategoryIcon category={c.category} />
                <span>
                  <strong>{c.category}</strong>
                  <small>
                    {m(c.amount)} · {m(c.previous)} en {prev}
                  </small>
                </span>
                <b data-tone={c.difference > 0 ? "warn" : "good"}>
                  {c.difference > 0 ? (
                    <ArrowUpRight size={15} aria-hidden="true" />
                  ) : (
                    <ArrowDownRight size={15} aria-hidden="true" />
                  )}
                  {m(c.difference, true)}
                </b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.goals.length > 0 && (
        <section aria-labelledby="review-goals">
          <h4 id="review-goals" className="month-review-group">
            Vos objectifs ce mois-ci
          </h4>
          <ul className="month-review-list">
            {r.goals.map((g) => (
              <li key={g.id}>
                <span>
                  <strong>{g.name}</strong>
                  {g.percent !== null && <small>{g.percent} %</small>}
                </span>
                <b data-tone="good">{m(g.gained, true)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.recurring > 0 && (
        <p className="month-review-card month-review-line">
          <span>
            <strong>Abonnements et prélèvements</strong>
            {r.recurringLabels.length > 0 && <small>{r.recurringLabels.join(", ")}…</small>}
          </span>
          <b>{m(r.recurring)}</b>
        </p>
      )}

      <section className="month-review-print-only" aria-hidden="true">
        <h4>Dépenses par catégorie</h4>
        <table>
          <thead>
            <tr>
              <th>Catégorie</th>
              <th>{monthName(r.month)}</th>
              <th>{prev}</th>
            </tr>
          </thead>
          <tbody>
            {r.categories.map((c) => (
              <tr key={c.category}>
                <td>{c.category}</td>
                <td>{money(c.amount, false)}</td>
                <td>{money(c.previous, false)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {r.advice && !declined && (
        <section className="month-review-advice" aria-labelledby="review-advice">
          <h4 id="review-advice">Pour {monthName(nextMonth(r.month))}</h4>
          {r.advice.kind === "limit" ? (
            <>
              <strong>
                {r.advice.category} : {m(r.advice.rise)} de plus qu’en {prev}.
              </strong>
              <p>
                Un repère de {m(r.advice.amount)} par mois pour « {r.advice.category} » vous ferait garder{" "}
                {m(Math.max(0, r.advice.spent - r.advice.amount))} de plus.
              </p>
            </>
          ) : (
            <>
              <strong>Prévoir un petit coussin pour les imprévus ?</strong>
              <p>{m(r.advice.monthly)} par mois vers le livret, réservés aux coups durs.</p>
            </>
          )}
          <div className="month-review-actions">
            <button type="button" className="primary" disabled={busy} onClick={() => onAdvice(r.advice!)}>
              {r.advice.kind === "limit"
                ? `Fixer ${money(r.advice.amount, false)}`
                : `Prévoir ${money(r.advice.monthly, false)}/mois`}
            </button>
            <button type="button" className="secondary" onClick={() => setDeclined(true)}>
              Pas cette fois
            </button>
          </div>
        </section>
      )}

      <button type="button" className="secondary month-review-pdf" onClick={() => window.print()}>
        <FileDown size={18} aria-hidden="true" />
        Enregistrer en PDF
      </button>
      <p className="month-review-print-foot">
        Document personnel établi par Pécule à partir des opérations enregistrées. Les virements entre vos comptes ne
        sont pas comptés comme des dépenses.
      </p>
    </article>
  );
}

function nextMonth(month: string) {
  const [y, mo] = month.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
}
