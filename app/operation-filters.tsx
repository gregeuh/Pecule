"use client";
import type { ReactNode } from "react";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { dateISO, parseDate, type Account, type Transaction } from "../lib/budget";
import {
  amountHistogram,
  categoryCounts,
  defaultFilters,
  filterBound,
  operationMatches,
  type OperationFilterValues,
} from "../lib/operation-filter";
import CategoryIcon from "./category-icon";
import { FormField, ValidatedForm } from "./validated-form";
export type { OperationFilterValues };
type ControlsProps = {
  values: OperationFilterValues;
  accounts: Account[];
  onChange: (values: OperationFilterValues) => void;
  dialog?: boolean;
};
/** Same committed fields on desktop and draft fields in the mobile sheet. */
export function OperationFilterControls({ values, accounts, onChange, dialog = false }: ControlsProps) {
  const changeMonth = (offset: number) =>
    onChange({
      ...values,
      month: dateISO(
        new Date(Number(values.month.slice(0, 4)), Number(values.month.slice(5, 7)) - 1 + offset, 1, 12),
      ).slice(0, 7),
    });
  return (
    <div className={dialog ? "operation-filter-fields" : "filter-bar"}>
      <div className="filter-type">
        <span className={dialog ? "filter-field-title" : "sr-only"}>Type d’opération</span>
        <div className="segmented" role="group" aria-label="Type d’opération">
          {[
            { id: "all", label: "Toutes" },
            { id: "expense", label: "Dépenses" },
            { id: "income", label: "Revenus" },
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              className={values.type === item.id ? "selected" : ""}
              aria-pressed={values.type === item.id}
              onClick={() => onChange({ ...values, type: item.id })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {dialog ? (
        <FormField label="Compte">
          <select
            name="filterAccount"
            value={values.account}
            onChange={(e) => onChange({ ...values, account: e.target.value })}
          >
            <option value="all">Tous les comptes</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </FormField>
      ) : (
        <select
          className="filter-select"
          aria-label="Filtrer par compte"
          value={values.account}
          onChange={(e) => onChange({ ...values, account: e.target.value })}
        >
          <option value="all">Tous les comptes</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      )}
      <div className="filter-period">
        <span className={dialog ? "filter-field-title" : "sr-only"}>Période</span>
        <div className="month-control">
          <button
            type="button"
            className="icon-button small"
            aria-label="Mois précédent"
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <strong>
            {parseDate(values.month + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
          </strong>
          <button type="button" className="icon-button small" aria-label="Mois suivant" onClick={() => changeMonth(1)}>
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
export default function TransactionFilters({
  initial,
  accounts,
  transactions,
  today,
  onApply,
  onCancel,
}: {
  initial: OperationFilterValues;
  accounts: Account[];
  transactions: Transaction[];
  today: string;
  onApply: (values: OperationFilterValues) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const inMonth = transactions.filter((t) => t.date.startsWith(draft.month));
  // Tiles list the month's categories for the chosen type and account; a chosen one stays even if it no longer fits.
  const base = inMonth.filter((t) => operationMatches(t, { ...draft, categories: [], min: "", max: "" }));
  const tiles = categoryCounts(base);
  for (const name of draft.categories) if (!tiles.some((c) => c.name === name)) tiles.push({ name, count: 0 });
  // Bars over the spending (or the income when only income is shown), so a salary does not flatten them.
  const histogram = amountHistogram(
    base.filter(
      (t) =>
        (draft.type === "income" ? t.amount > 0 : t.amount < 0) &&
        (!draft.categories.length || draft.categories.includes(t.category)),
    ),
  );
  const min = filterBound(draft.min),
    max = filterBound(draft.max);
  const count = inMonth.filter((t) => operationMatches(t, draft)).length;
  const toggle = (name: string) =>
    setDraft({
      ...draft,
      categories: draft.categories.includes(name)
        ? draft.categories.filter((c) => c !== name)
        : [...draft.categories, name],
    });
  return (
    <ValidatedForm
      actions={
        <>
          <button type="submit" className="primary">
            <Check size={17} />
            {count === 0 ? "Aucune opération" : `Voir ${count} opération${count > 1 ? "s" : ""}`}
          </button>
          <button type="button" className="text-button panel-cancel" onClick={onCancel}>
            Annuler
          </button>
        </>
      }
      onSubmit={(e) => {
        e.preventDefault();
        onApply(draft);
      }}
    >
      <OperationFilterControls values={draft} accounts={accounts} onChange={setDraft} dialog />
      {tiles.length > 0 && (
        <div className="filter-categories">
          <span className="filter-field-title">Catégories</span>
          <div className="filter-category-grid" role="group" aria-label="Catégories">
            {tiles.map((c) => (
              <button
                type="button"
                key={c.name}
                aria-pressed={draft.categories.includes(c.name)}
                onClick={() => toggle(c.name)}
              >
                <CategoryIcon category={c.name} size={15} />
                <span>{c.name}</span>
                <small>{c.count}</small>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="filter-amount">
        <span className="filter-field-title">Montant</span>
        {histogram.bars.length > 0 && (
          <div className="filter-histogram" aria-hidden="true">
            {histogram.bars.map((n, i) => {
              const from = i * histogram.step,
                to = from + histogram.step,
                inside = (min === null || to > min) && (max === null || from <= max);
              return (
                <span
                  key={i}
                  data-inside={inside || undefined}
                  style={{ height: `${n ? 12 + (88 * n) / Math.max(...histogram.bars) : 4}%` }}
                />
              );
            })}
          </div>
        )}
        <div className="filter-amount-fields">
          <FormField label="Minimum">
            <input
              name="filterMin"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0 €"
              value={draft.min}
              onChange={(e) => setDraft({ ...draft, min: e.target.value })}
            />
          </FormField>
          <FormField label="Maximum">
            <input
              name="filterMax"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Sans limite"
              value={draft.max}
              onChange={(e) => setDraft({ ...draft, max: e.target.value })}
            />
          </FormField>
        </div>
      </div>
      <button
        type="button"
        className="text-button filter-reset"
        onClick={() => setDraft(defaultFilters(today.slice(0, 7)))}
      >
        Tout effacer
      </button>
    </ValidatedForm>
  );
}

/** Import, imports, transfers and export: shown under the search bar once « Importer et gérer les données » is tapped. */
export function LedgerTools({ compact, open, children }: { compact: boolean; open: boolean; children: ReactNode }) {
  if (compact) return open ? <div className="ledger-tools ledger-tools-open">{children}</div> : null;
  return <div className="ledger-tools-desktop">{children}</div>;
}
