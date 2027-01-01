"use client";
import { useMemo, useState, type ReactNode, type RefObject } from "react";
import { ChevronDown, ChevronRight, Download, Funnel, Plus, Repeat2, Search, Sparkles, Upload, X } from "lucide-react";
import { addedByPecule, notOnStatement } from "../lib/statement-check";
import { accountBalance, parseDate, shiftDate, shortDate, type Budget, type Transaction } from "../lib/budget";
import { recordedOperationTotals } from "../lib/operation-totals";
import { matchesSearch } from "../lib/global-search";
import AnimatedDetails from "./animated-details";
import Empty from "./budget-empty";
import CategoryIcon from "./category-icon";
import { MerchantIcon } from "./merchant-fields";
import OperationGesture from "./operation-gesture";
import SpendingInsights from "./spending-insights";
import TransactionSelection from "./transaction-selection";
import type { Modal } from "./budget-modal";
import type { ImportDraft } from "./bank-import";
import { LedgerTools, OperationFilterControls, type OperationFilterValues } from "./operation-filters";
import {
  activeFilterCount,
  categoryCounts,
  defaultFilters,
  filterBound,
  operationMatches,
} from "../lib/operation-filter";

function dateLabel(date: string, today: string) {
  return date === today
    ? "Aujourd’hui"
    : date === shiftDate(today, -1)
      ? "Hier"
      : parseDate(date).toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          ...(date.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" } : {}),
        });
}

export type TransactionsPageProps = {
  budget: Budget;
  today: string;
  hidden: boolean;
  compact: boolean;
  /** Amount formatter that honours the privacy mode. */
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  open: (modal: Modal) => void;
  query: string;
  setQuery: (value: string) => void;
  typeFilter: string;
  setTypeFilter: (value: string) => void;
  accountFilter: string;
  setAccountFilter: (value: string) => void;
  month: string;
  setMonth: (value: string) => void;
  filterValues: OperationFilterValues;
  updateFilters: (value: OperationFilterValues) => void;
  transactionEpoch: number;
  /** The operation just captured, whose row glows once. */
  freshId?: string | null;
  operationMotion: RefObject<HTMLElement | null>;
  importDraft: ImportDraft | null;
  exportCSV: () => void;
  /** « Ma saisie et mes favoris », folded under the month totals. */
  capture?: ReactNode;
};

/** Opérations: month ledger with filters, search, totals and spending insights. */
export default function TransactionsPage({
  budget: b,
  today,
  hidden,
  compact,
  m,
  open,
  query,
  setQuery,
  typeFilter,
  setTypeFilter,
  accountFilter,
  setAccountFilter,
  month,
  setMonth,
  filterValues,
  updateFilters,
  transactionEpoch,
  freshId = null,
  operationMotion,
  importDraft,
  exportCSV,
  capture,
}: TransactionsPageProps) {
  /** Quick filters above the list: everything, big spends, subscriptions, or what Pécule added itself. */
  const [quick, setQuick] = useState<"all" | "spent" | "coming" | "added">("all");
  const [toolsOpen, setToolsOpen] = useState(false);
  /** A search looks through every month unless asked to stay on the month shown. */
  const [searchScope, setSearchScope] = useState<"all" | "month">("all");
  const quickMatch = (t: Transaction) =>
    quick === "spent"
      ? t.amount < 0 && t.date <= today
      : quick === "coming"
        ? t.date > today
        : quick === "added"
          ? addedByPecule(t) && t.date <= today
          : true;
  const missing = useMemo(() => new Set(notOnStatement(b).map((f) => f.transaction.id)), [b]);
  const thisMonth = today.slice(0, 7);
  const filterCount = activeFilterCount(filterValues, thisMonth);
  const chosen = filterValues.categories;
  const pickCategory = (name: string | null) =>
    updateFilters({
      ...filterValues,
      categories: name === null || (chosen.length === 1 && chosen[0] === name) ? [] : [name],
    });
  const accountName = (id: string) => b.accounts.find((a) => a.id === id)?.name;
  const searching = query.trim().length > 0;
  const everyMonth = searching && searchScope === "all";
  // The month totals and the list read the same filters; only the list also shows the operations to come.
  const matches = (t: Transaction) =>
    (everyMonth || t.date.startsWith(month)) &&
    operationMatches(t, filterValues) &&
    (!searching || matchesSearch(query, [t.label, t.category, t.note], t.amount));
  const transactionRow = (t: Transaction) => (
    <OperationGesture
      id={t.id}
      label={t.label}
      className={t.id === freshId ? "transaction-row full is-fresh" : "transaction-row full"}
      key={t.id}
      onClick={() => open({ type: "transaction", item: t })}
    >
      <MerchantIcon
        label={t.label}
        merchantId={t.merchantId}
        customIconUrl={t.customIconUrl}
        fallback={<CategoryIcon category={t.category} />}
      />
      <span className="transaction-title">
        <strong>{t.label}</strong>
        <small>
          <span className="transaction-mobile-category">{t.category}</span>
          <span className="transaction-account">{accountName(t.accountId)}</span>
          {t.ruleId && <Repeat2 size={11} />}
        </small>
        {addedByPecule(t) && t.date <= today && (
          <span className="operation-origin">
            <span className="origin-badge" data-kind="added">
              Ajoutée par Pécule
            </span>
            {missing.has(t.id) && (
              <span className="origin-badge" data-kind="missing">
                Pas sur le relevé
              </span>
            )}
          </span>
        )}
      </span>
      <span className="category-label">{t.category}</span>
      <span className="transaction-amount">
        <strong className={t.amount > 0 ? "positive" : ""}>{m(t.amount, true, true)}</strong>
        <small>{shortDate(t.date)}</small>
      </span>
      <ChevronRight className="row-chevron" size={15} />
    </OperationGesture>
  );
  const { income: monthIncome, spent: monthSpent } = recordedOperationTotals(
    b.transactions.filter((t) => t.date <= today && matches(t)),
    today,
  );
  const monthName = parseDate(month + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const shortMonth = month.slice(0, 4) === today.slice(0, 4) ? monthName.replace(/ \d{4}$/, "") : monthName;
  const found = everyMonth ? b.transactions.filter((t) => t.date <= today && matches(t)) : [];
  const oldest = found.reduce((first, t) => (t.date < first ? t.date : first), today);
  const since = parseDate(oldest).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return (
    <>
      {accountFilter !== "all" && b.accounts.some((a) => a.id === accountFilter) && (
        <section className="account-ledger-context" aria-label="Compte sélectionné">
          <div>
            <span>{accountName(accountFilter)}</span>
            <strong>{m(accountBalance(b, accountFilter, today))}</strong>
            <small>Solde actuel</small>
          </div>
          <button type="button" className="text-button" onClick={() => setAccountFilter("all")}>
            Tous les comptes
          </button>
        </section>
      )}
      <section className="metric-strip ops-month" aria-label={`Totaux de ${monthName}`}>
        <div>
          <span>{everyMonth ? "Entré, tous les mois" : `Entré en ${shortMonth}`}</span>
          <strong className={monthIncome > 0 ? "positive" : undefined}>{m(monthIncome, true, true)}</strong>
        </div>
        <div>
          <span>{everyMonth ? "Sorti, tous les mois" : `Sorti en ${shortMonth}`}</span>
          <strong>{m(monthSpent ? -monthSpent : 0, true, true)}</strong>
        </div>
      </section>
      {capture && (
        <AnimatedDetails className="wallet-capture ops-capture">
          <summary>
            Ma saisie et mes favoris
            <ChevronDown size={17} aria-hidden="true" />
          </summary>
          {capture}
        </AnimatedDetails>
      )}
      <section ref={operationMotion} className="card transactions-card">
        <div className="toolbar">
          <div className="search-input">
            <Search size={17} />
            <input
              aria-label="Rechercher une opération"
              placeholder="Rechercher…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="icon-button"
                aria-label="Effacer la recherche"
                onClick={(e) => {
                  setQuery("");
                  e.currentTarget.parentElement?.querySelector("input")?.focus();
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          {compact && (
            <button
              type="button"
              className="secondary operation-filter-trigger"
              aria-label={`Filtrer les opérations, ${filterCount} filtre${filterCount > 1 ? "s" : ""} actif${filterCount > 1 ? "s" : ""}`}
              aria-haspopup="dialog"
              onClick={() => open({ type: "filters" })}
            >
              <Funnel size={19} aria-hidden="true" />
              {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
            </button>
          )}
          {compact && (
            <button
              type="button"
              className="secondary ledger-tools-trigger"
              aria-label="Importer et gérer les données"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((v) => !v)}
            >
              <Upload size={19} aria-hidden="true" />
            </button>
          )}
        </div>
        {(() => {
          // Categories of the month shown, for the type and account chosen, most used first.
          const counts = categoryCounts(
            b.transactions.filter(
              (t) =>
                (everyMonth || t.date.startsWith(month)) && operationMatches(t, { ...filterValues, categories: [] }),
            ),
          );
          if (counts.length < 2 && !chosen.length) return null;
          return (
            <div className="category-strip" role="group" aria-label="Catégories">
              <button type="button" aria-pressed={!chosen.length} onClick={() => pickCategory(null)}>
                <span className="category-strip-all" aria-hidden="true">
                  <Search size={15} />
                </span>
                <span>Tout</span>
              </button>
              {counts.map((c) => (
                <button
                  type="button"
                  key={c.name}
                  aria-pressed={chosen.includes(c.name)}
                  onClick={() => pickCategory(c.name)}
                >
                  <CategoryIcon category={c.name} size={16} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          );
        })()}
        <LedgerTools compact={compact} open={toolsOpen}>
          <div className="toolbar-actions">
            <button type="button" className="secondary compact" onClick={() => open({ type: "import" })}>
              <Upload size={15} />
              {importDraft ? "Reprendre l’import" : "Importer"}
            </button>
            <button type="button" className="secondary compact" onClick={() => open({ type: "imports" })}>
              Mes imports
            </button>
            <button type="button" className="secondary compact" onClick={() => open({ type: "match-transfers" })}>
              Associer des virements
            </button>
            <button
              type="button"
              className="secondary compact"
              title="Exporter toutes les opérations en CSV"
              aria-label="Exporter en CSV"
              onClick={exportCSV}
            >
              <Download size={18} />
              <span>Exporter CSV</span>
            </button>
          </div>
        </LedgerTools>
        {!compact && <OperationFilterControls values={filterValues} accounts={b.accounts} onChange={updateFilters} />}
        {searching && (
          <div className="search-scope">
            <div className="origin-filter ops-segments" role="group" aria-label="Où chercher">
              <button type="button" aria-pressed={searchScope === "all"} onClick={() => setSearchScope("all")}>
                Tous les mois
              </button>
              <button type="button" aria-pressed={searchScope === "month"} onClick={() => setSearchScope("month")}>
                {shortMonth.charAt(0).toUpperCase() + shortMonth.slice(1)}
              </button>
            </div>
            <p role="status">
              {everyMonth && found.length > 0
                ? `${found.length} opération${found.length > 1 ? "s" : ""} trouvée${found.length > 1 ? "s" : ""}, depuis ${since}.`
                : ""}
            </p>
          </div>
        )}
        {(query || filterCount > 0) && (
          <div className="active-filters" aria-label="Filtres actifs">
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Retirer le filtre de recherche">
                Recherche : {query}
                <X size={14} />
              </button>
            )}
            {typeFilter !== "all" && (
              <button type="button" onClick={() => setTypeFilter("all")} aria-label="Retirer le filtre de type">
                {typeFilter === "expense" ? "Dépenses" : "Revenus"}
                <X size={14} />
              </button>
            )}
            {accountFilter !== "all" && (
              <button type="button" onClick={() => setAccountFilter("all")} aria-label="Retirer le filtre de compte">
                {accountName(accountFilter)}
                <X size={14} />
              </button>
            )}
            {month !== thisMonth && (
              <button type="button" onClick={() => setMonth(thisMonth)} aria-label="Revenir au mois actuel">
                {monthName}
                <X size={14} />
              </button>
            )}
            {chosen.length > 0 && (
              <button type="button" onClick={() => pickCategory(null)} aria-label="Retirer le filtre de catégorie">
                {chosen.length === 1 ? chosen[0] : `${chosen.length} catégories`}
                <X size={14} />
              </button>
            )}
            {(filterBound(filterValues.min) !== null || filterBound(filterValues.max) !== null) && (
              <button
                type="button"
                onClick={() => updateFilters({ ...filterValues, min: "", max: "" })}
                aria-label="Retirer le filtre de montant"
              >
                {filterBound(filterValues.min) === null
                  ? `Jusqu’à ${m(filterBound(filterValues.max) ?? 0)}`
                  : filterBound(filterValues.max) === null
                    ? `À partir de ${m(filterBound(filterValues.min) ?? 0)}`
                    : `${m(filterBound(filterValues.min) ?? 0)} à ${m(filterBound(filterValues.max) ?? 0)}`}
                <X size={14} />
              </button>
            )}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setQuery("");
                updateFilters(defaultFilters(thisMonth));
              }}
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
        {missing.size > 0 && (
          <button type="button" className="statement-banner" onClick={() => open({ type: "not-on-statement" })}>
            <span>
              <strong>
                {missing.size} opération{missing.size > 1 ? "s" : ""} pas sur votre relevé
              </strong>
              <small>
                {missing.size > 1
                  ? "Ajoutées par Pécule, mais votre banque ne les montre pas."
                  : "Ajoutée par Pécule, mais votre banque ne la montre pas."}
              </small>
            </span>
            <span className="statement-banner-action">Vérifier</span>
          </button>
        )}
        {(() => {
          const added = b.transactions.filter(
            (t) => t.date.startsWith(month) && t.date <= today && addedByPecule(t),
          ).length;
          const chips: [typeof quick, string][] = [
            ["all", "Tout"],
            ["spent", "Dépenses"],
            ["coming", "À venir"],
            ...(added > 0 || quick === "added"
              ? [["added", `Ajoutées par Pécule · ${added}`] as [typeof quick, string]]
              : []),
          ];
          return (
            <div className="origin-filter ops-segments" role="group" aria-label="Afficher">
              {chips.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={quick === id} onClick={() => setQuick(id)}>
                  {id === "added" && <Sparkles size={14} aria-hidden="true" />}
                  {label}
                </button>
              ))}
            </div>
          );
        })()}
        {(() => {
          const items = b.transactions
            .filter((t) => quickMatch(t) && matches(t))
            .sort((a, b) => b.date.localeCompare(a.date));
          const total = items.reduce((sum, t) => sum + t.amount, 0);
          return items.length ? (
            <>
              {chosen.length > 0 && (
                <p className="category-summary" role="status">
                  <span>
                    {items.length} opération{items.length > 1 ? "s" : ""}
                  </span>
                  <strong>{m(total, true, true)}</strong>
                </p>
              )}
              <TransactionSelection
                key={JSON.stringify([
                  query,
                  typeFilter,
                  accountFilter,
                  month,
                  transactionEpoch,
                  quick,
                  everyMonth,
                  chosen,
                  filterValues.min,
                  filterValues.max,
                ])}
                items={items}
                renderRow={transactionRow}
                formatAmount={(n) => m(n, true, true)}
                dateLabel={(date) => dateLabel(date, today) + (date > today ? " · À venir" : "")}
                onBulk={(ids) => open({ type: "bulk", ids })}
              />
            </>
          ) : (
            <Empty
              icon={Search}
              title="Rien pour le moment"
              description="Aucune opération ne correspond à cette période ou à vos filtres."
              action={
                <button
                  type="button"
                  className="text-button"
                  onClick={() => (b.accounts.length ? open({ type: "transaction" }) : open({ type: "account" }))}
                >
                  Ajouter une opération <Plus size={14} />
                </button>
              }
            />
          );
        })()}
      </section>
      <p className="metric-note">
        Totaux des opérations enregistrées pour la période et les filtres choisis, hors virements et opérations futures.
      </p>
      <SpendingInsights
        key={month}
        budget={b}
        month={month}
        today={today}
        hidden={hidden}
        onReview={(target) => open({ type: "month-review", month: target })}
      />
    </>
  );
}
