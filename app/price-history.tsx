"use client";
import { ChevronRight } from "lucide-react";
import { parseDate, type Budget, type Rule } from "../lib/budget";
import { priceHistory } from "../lib/price-change";

/** Maquette 8 · « Hausses de l’année » : the price changes of the last twelve months, on Récurrences. */
export default function PriceHistory({
  budget,
  today,
  m,
  onOpen,
}: {
  budget: Budget;
  today: string;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onOpen: (rule: Rule) => void;
}) {
  const items = priceHistory(budget, today);
  if (!items.length) return null;
  const rises = items.filter((i) => i.yearly > 0).reduce((s, i) => s + i.yearly, 0);
  return (
    <section className="price-history" aria-labelledby="price-history-title">
      <div className="section-heading">
        <h2 id="price-history-title">Hausses de l’année</h2>
        {rises > 0 && <span>{m(rises, false)} de plus par an</span>}
      </div>
      <ul className="price-history-list">
        {items.map((i) => (
          <li key={`${i.rule.id}:${i.date}:${i.to}`}>
            <button type="button" onClick={() => onOpen(i.rule)}>
              <span className="price-history-label">
                <strong>{i.rule.label}</strong>
                <small>
                  {parseDate(i.date).toLocaleDateString("fr-FR", { month: "long" })} · {m(-i.from).replace(/\s*€$/u, "")} →{" "}
                  {m(-i.to)}
                </small>
              </span>
              <b data-tone={i.yearly > 0 ? "up" : "down"}>
                {i.yearly > 0 ? "+" : "−"}
                {m(Math.abs(i.yearly), false)}/an
              </b>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
