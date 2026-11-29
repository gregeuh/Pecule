"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useViewMotion } from "./use-view-motion";
import { bulkEditable } from "../lib/bulk-transactions";
import type { Transaction } from "../lib/budget";
type Props = {
  items: Transaction[];
  renderRow: (t: Transaction) => ReactNode;
  dateLabel: (date: string) => string;
  onBulk: (ids: string[]) => void;
  formatAmount: (amount: number) => string;
};
export default function TransactionSelection({ items, renderRow, dateLabel, onBulk, formatAmount }: Props) {
  const [mode, setMode] = useState(false),
    [selected, setSelected] = useState<Set<string>>(new Set()),
    [page, setPage] = useState(0);
  const header = useRef<HTMLInputElement>(null),
    heading = useRef<HTMLDivElement>(null),
    pageSize = 40;
  const safePage = Math.min(page, Math.max(0, Math.ceil(items.length / pageSize) - 1)),
    visible = items.slice(safePage * pageSize, (safePage + 1) * pageSize),
    eligible = items.filter(bulkEditable),
    pageIds = visible.filter(bulkEditable).map((t) => t.id),
    chosen = eligible.filter((t) => selected.has(t.id)).map((t) => t.id),
    count = pageIds.filter((id) => selected.has(id)).length;
  const pageMotion = useViewMotion<HTMLDivElement>(String(safePage));
  useEffect(() => {
    if (header.current) header.current.indeterminate = count > 0 && count < pageIds.length;
  }, [count, pageIds.length]);
  function toggle(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }
  function move(next: number) {
    setPage(next);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start" });
  }
  return (
    <div ref={pageMotion} className="transaction-groups">
      <div className="selection-toolbar" data-selecting={mode} ref={heading} tabIndex={-1}>
        {!mode ? (
          <button type="button" className="text-button" onClick={() => setMode(true)}>
            Sélectionner plusieurs opérations
          </button>
        ) : (
          <>
            <p role="status">{chosen.length} opérations sélectionnées</p>
            <label className="bank-tools-check">
              <input
                ref={header}
                type="checkbox"
                checked={pageIds.length > 0 && count === pageIds.length}
                disabled={!pageIds.length}
                onChange={(e) =>
                  setSelected((previous) => {
                    const next = new Set(previous);
                    for (const id of pageIds) {
                      if (e.target.checked) next.add(id);
                      else next.delete(id);
                    }
                    return next;
                  })
                }
              />
              Sélectionner les opérations modifiables de cette page ({pageIds.length})
            </label>
            <div className="bank-tools-actions">
              <button
                type="button"
                className="text-button"
                disabled={!eligible.length}
                onClick={() => setSelected(new Set(eligible.map((t) => t.id)))}
              >
                Sélectionner tous les résultats modifiables ({eligible.length})
              </button>
              <button
                type="button"
                className="secondary compact"
                disabled={!chosen.length}
                onClick={() => onBulk(chosen)}
              >
                Modifier la sélection
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setMode(false);
                  setSelected(new Set());
                }}
              >
                Terminer la sélection
              </button>
            </div>
            <p className="field-hint">
              Les virements et versements liés aux objectifs sont exclus. Changer les filtres annule la sélection.
            </p>
          </>
        )}
      </div>
      <div className="date-blocks">
        {[...new Set(visible.map((t) => t.date))].map((date) => {
          const day = items.filter((t) => t.date === date);
          return (
            <div key={date} className="date-block">
              <div className="date-group">
                <strong>{dateLabel(date)}</strong>
                {/* One operation shows its own amount: a day total only helps when there are several. */}
                {day.length > 1 && (
                  <span className="day-summary">
                    <small>{day.length} opérations</small>
                    <b title="Total net des opérations de cette journée correspondant aux filtres">
                      {formatAmount(day.reduce((sum, t) => sum + t.amount, 0))}
                    </b>
                  </span>
                )}
              </div>
              {visible
                .filter((t) => t.date === date)
                .map((t) => (
                  <div className={mode ? "transaction-select-row" : ""} key={t.id}>
                    {mode && (
                      <label className="transaction-select-toggle">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner ${t.label} du ${t.date}`}
                          disabled={!bulkEditable(t)}
                          checked={selected.has(t.id) && bulkEditable(t)}
                          onChange={(e) => toggle(t.id, e.target.checked)}
                        />
                      </label>
                    )}
                    <div className="transaction-select-content">{renderRow(t)}</div>
                  </div>
                ))}
            </div>
          );
        })}
      </div>
      {items.length > pageSize ? (
        <div className="bank-tools-pages">
          <button type="button" className="secondary compact" disabled={!safePage} onClick={() => move(safePage - 1)}>
            Page précédente
          </button>
          <span>
            {items.length
              ? `${safePage * pageSize + 1}–${Math.min((safePage + 1) * pageSize, items.length)} sur ${items.length}`
              : "Aucune opération"}
          </span>
          <button
            type="button"
            className="secondary compact"
            disabled={(safePage + 1) * pageSize >= items.length}
            onClick={() => move(safePage + 1)}
          >
            Page suivante
          </button>
        </div>
      ) : (
        <p className="table-count">
          {items.length} opération{items.length > 1 ? "s" : ""}
        </p>
      )}
      <div className="table-footer">Les virements internes sont exclus des revenus et dépenses.</div>
    </div>
  );
}
