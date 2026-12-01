"use client";
import { ArrowUp } from "lucide-react";
import { parseDate, type Budget, type Transaction } from "../lib/budget";
import { untilPayday } from "../lib/until-payday";

/**
 * « D'ici la paie » (maquette 6): what the recurrences will still take before the pay, split by category,
 * then day by day, « Cette semaine » and « Plus tard », ending with the pay itself.
 */
export default function PaydayAgenda({
  budget,
  today,
  m,
  onOpen,
}: {
  budget: Budget;
  today: string;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onOpen: (t: Transaction) => void;
}) {
  const a = untilPayday(budget, today);
  if (!a.items.length && !a.salary) return null;
  const week = a.items.filter((t) => t.date <= a.weekEnd);
  const later = a.items.filter((t) => t.date > a.weekEnd);
  const day = (date: string) => parseDate(date);
  const row = (t: Transaction) => (
    <li key={t.id}>
      <button type="button" className="payday-row" onClick={() => onOpen(t)}>
        <span className="payday-date" aria-hidden="true">
          <small>{day(t.date).toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</small>
          <b>{day(t.date).getDate()}</b>
        </span>
        <span className="payday-label">
          <strong>{t.label}</strong>
          <small>{day(t.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</small>
        </span>
        <span className="payday-amount">{m(t.amount, true, true)}</span>
      </button>
    </li>
  );
  const title = a.salary ? "D’ici la paie" : "D’ici la fin du mois";
  return (
    <section className="payday-agenda" aria-labelledby="payday-title">
      <div className="payday-total">
        <h2 id="payday-title">{title}</h2>
        <div className="payday-total-line">
          <span>Encore à payer</span>
          <strong>{m(-a.total, true, true)}</strong>
        </div>
        {a.parts.length > 0 && (
          <>
            <span className="payday-bar" aria-hidden="true">
              {a.parts.map((p, i) => (
                <i key={p.category} data-part={i} style={{ flexGrow: p.amount }} />
              ))}
            </span>
            <ul className="payday-legend" aria-label="Répartition">
              {a.parts.map((p, i) => (
                <li key={p.category}>
                  <i data-part={i} aria-hidden="true" />
                  {p.category} {m(p.amount, false)}
                </li>
              ))}
            </ul>
          </>
        )}
        {!a.items.length && <p className="payday-empty">Plus rien de prévu avant la paie.</p>}
      </div>
      {week.length > 0 && (
        <>
          <h3 className="payday-group">Cette semaine</h3>
          <ul className="payday-list">{week.map(row)}</ul>
        </>
      )}
      {later.length > 0 && (
        <>
          <h3 className="payday-group">Plus tard</h3>
          <ul className="payday-list">{later.map(row)}</ul>
        </>
      )}
      {a.salary && (
        <div className="payday-salary">
          <ArrowUp size={19} aria-hidden="true" />
          <span>
            Paie · {day(a.salary.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}
          </span>
          <strong>{m(a.salary.amount, true, true)}</strong>
        </div>
      )}
    </section>
  );
}
