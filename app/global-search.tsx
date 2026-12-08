"use client";
import { rhythmLabel } from "../lib/rhythm";
import { useDeferredValue, useMemo, useState } from "react";
import { ChevronRight, Clock, Search, X } from "lucide-react";
import { money, shortDate, type Account, type Budget, type Goal, type Rule, type Transaction } from "../lib/budget";
import { globalSearch, searchSuggestions, type SearchSuggestion } from "../lib/global-search";
import {
  emptySearchMemory,
  frequentItems,
  parseSearchMemory,
  rememberOpen,
  rememberQuery,
  searchShortcuts,
  type OpenedKind,
  type SearchMemory,
} from "../lib/search-memory";

/** Recent searches stay on this device only. */
const MEMORY_KEY = "pecule-search-memory";
const loadMemory = () => {
  try {
    return parseSearchMemory(localStorage.getItem(MEMORY_KEY));
  } catch {
    return emptySearchMemory();
  }
};

/** One search for the whole budget: operations of every month, recurrences, goals and accounts. */
export default function GlobalSearch({
  budget,
  today,
  hidden,
  onTransaction,
  onRule,
  onGoal,
  onAccount,
}: {
  budget: Budget;
  today: string;
  hidden: boolean;
  onTransaction: (item: Transaction) => void;
  onRule: (item: Rule) => void;
  onGoal: (item: Goal) => void;
  onAccount: (item: Account) => void;
}) {
  const [query, setQuery] = useState("");
  const [memory, setMemory] = useState<SearchMemory>(loadMemory);
  const keep = (next: SearchMemory) => {
    setMemory(next);
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
    } catch {}
  };
  /** Opening a result remembers the search that led to it, and the item itself. */
  const opened = (kind: OpenedKind, id: string) => keep(rememberOpen(rememberQuery(memory, query), kind, id));
  const deferred = useDeferredValue(query);
  const results = useMemo(() => globalSearch(budget, deferred, today), [budget, deferred, today]);
  const m = (cents: number, signed = false) => (hidden ? "•••• €" : money(cents, true, signed));
  const accountName = (id: string) => budget.accounts.find((a) => a.id === id)?.name ?? "";
  const count =
    results.transactions.length +
    results.moreTransactions +
    results.rules.length +
    results.goals.length +
    results.accounts.length;
  const ready = deferred.trim().length >= 1;
  const suggestions = useMemo(() => searchSuggestions(budget, deferred, today), [budget, deferred, today]);
  const suggestionKind = (s: SearchSuggestion) =>
    s.kind === "label"
      ? `${s.count} opération${s.count > 1 ? "s" : ""}`
      : { category: "Catégorie", account: "Compte", rule: "Récurrence", goal: "Objectif" }[s.kind];
  const shortcuts = searchShortcuts(budget, today);
  const frequent = frequentItems(memory, budget);
  const openFrequent = (kind: OpenedKind, id: string) => {
    keep(rememberOpen(memory, kind, id));
    if (kind === "transaction") onTransaction(budget.transactions.find((t) => t.id === id)!);
    else if (kind === "rule") onRule(budget.rules.find((r) => r.id === id)!);
    else if (kind === "goal") onGoal(budget.goals.find((g) => g.id === id)!);
    else onAccount(budget.accounts.find((a) => a.id === id)!);
  };
  const kindLabel = { transaction: "Opération", rule: "Récurrence", goal: "Objectif", account: "Compte" };
  // Before typing: the last searches, the categories used most this month, and what is often opened.
  const idlePanel = (
    <>
      {memory.recent.length > 0 && (
        <section aria-label="Recherches récentes" className="global-search-recent">
          <div className="global-search-heading">
            <h3>Récentes</h3>
            <button type="button" className="text-button" onClick={() => keep({ ...memory, recent: [] })}>
              Effacer
            </button>
          </div>
          <ul>
            {memory.recent.map((r) => (
              <li key={r}>
                <button type="button" onClick={() => setQuery(r)}>
                  <Clock size={16} aria-hidden="true" />
                  <span>
                    <strong>{r}</strong>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {shortcuts.length > 0 && (
        <section aria-label="Raccourcis" className="global-search-shortcuts">
          <h3>Raccourcis</h3>
          <div>
            {shortcuts.map((c) => (
              <button key={c} type="button" onClick={() => setQuery(c)}>
                {c}
              </button>
            ))}
          </div>
        </section>
      )}
      {frequent.length > 0 && (
        <section aria-label="Souvent consultés">
          <h3>Souvent consultés</h3>
          <ul>
            {frequent.map((f) => (
              <li key={`${f.kind}:${f.id}`}>
                <button type="button" onClick={() => openFrequent(f.kind, f.id)}>
                  <span>
                    <strong>{f.label}</strong>
                    <small>{kindLabel[f.kind]}</small>
                  </span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
  return (
    <div className="global-search">
      <label className="global-search-field">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          autoFocus
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Rechercher dans Pécule"
          aria-describedby="global-search-status"
          placeholder="Opération, montant, récurrence, objectif…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") keep(rememberQuery(memory, query));
          }}
        />
        {query && (
          <button
            type="button"
            className="global-search-clear"
            aria-label="Effacer la recherche"
            onClick={() => setQuery("")}
          >
            <X size={16} />
          </button>
        )}
      </label>
      <p id="global-search-status" className="global-search-status" role="status">
        {!ready
          ? "Tous les mois, toutes les récurrences et tous vos objectifs."
          : count
            ? `${count} résultat${count > 1 ? "s" : ""}`
            : suggestions.length
              ? `${suggestions.length} suggestion${suggestions.length > 1 ? "s" : ""}`
              : `Rien trouvé pour « ${deferred.trim()} ».`}
      </p>
      {!ready && idlePanel}
      {ready && suggestions.length > 0 && (
        <section aria-label="Suggestions" className="global-search-suggestions">
          <h3>Suggestions</h3>
          <ul>
            {suggestions.map((s) => (
              <li key={`${s.kind}:${s.text}`}>
                <button type="button" onClick={() => setQuery(s.text)}>
                  <Search size={16} aria-hidden="true" />
                  <span>
                    <strong>
                      {s.text.slice(0, s.start)}
                      <mark>{s.text.slice(s.start, s.start + s.length)}</mark>
                      {s.text.slice(s.start + s.length)}
                    </strong>
                  </span>
                  <small>{suggestionKind(s)}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {results.accounts.length > 0 && (
        <section aria-label="Comptes">
          <h3>Comptes</h3>
          <ul>
            {results.accounts.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => {
                    opened("account", a.id);
                    onAccount(a);
                  }}
                >
                  <span>
                    <strong>{a.name}</strong>
                    <small>{a.bank || "Compte"}</small>
                  </span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {results.goals.length > 0 && (
        <section aria-label="Objectifs">
          <h3>Objectifs</h3>
          <ul>
            {results.goals.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => {
                    opened("goal", g.id);
                    onGoal(g);
                  }}
                >
                  <span>
                    <strong>{g.name}</strong>
                    <small>
                      {m(g.saved)} sur {m(g.target)}
                    </small>
                  </span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {results.rules.length > 0 && (
        <section aria-label="Récurrences">
          <h3>Récurrences</h3>
          <ul>
            {results.rules.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => {
                    opened("rule", r.id);
                    onRule(r);
                  }}
                >
                  <span>
                    <strong>{r.label}</strong>
                    <small>
                      {rhythmLabel(r)}
                      {r.active ? "" : " · en pause"} · {accountName(r.accountId)}
                    </small>
                  </span>
                  <b className={r.amount > 0 ? "positive" : ""}>{m(r.amount, true)}</b>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {results.transactions.length > 0 && (
        <section aria-label="Opérations">
          <h3>Opérations</h3>
          <ul>
            {results.transactions.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    opened("transaction", t.id);
                    onTransaction(t);
                  }}
                >
                  <span>
                    <strong>{t.label}</strong>
                    <small>
                      {shortDate(t.date)}
                      {t.date.slice(0, 4) !== today.slice(0, 4) ? ` ${t.date.slice(0, 4)}` : ""} · {t.category}
                    </small>
                  </span>
                  <b className={t.amount > 0 ? "positive" : ""}>{m(t.amount, true)}</b>
                </button>
              </li>
            ))}
          </ul>
          {results.moreTransactions > 0 && (
            <p className="global-search-more">
              Et {results.moreTransactions} opération{results.moreTransactions > 1 ? "s" : ""} plus ancienne
              {results.moreTransactions > 1 ? "s" : ""} : précisez la recherche.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
