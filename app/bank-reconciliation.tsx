"use client";
import EmptyState from "./empty-state";
import { Search } from "lucide-react";
import AnimatedDetails from "./animated-details";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  confirmReconciliation,
  latestReconciliation,
  ledgerFingerprint,
  reconciliationHints,
  reconciliationRows,
} from "../lib/bank-reconciliation";
import { accountBalance, money, shortDate, type Budget, type Transaction, longDate } from "../lib/budget";
import { parseBankAmount } from "../lib/bank-import";
import { FormField, ValidatedForm } from "./validated-form";
export type ReconciliationDraft = { date: string; balance: string; checked: string[]; query: string };
type Props = {
  budget: Budget;
  accountId: string;
  today: string;
  hidden: boolean;
  saving: boolean;
  serverError: string;
  initialDraft?: ReconciliationDraft;
  onDraftChange: (id: string, draft: ReconciliationDraft) => void;
  save: (b: Budget, message: string) => Promise<boolean>;
  onDone: () => void;
  onEdit: (t: Transaction) => void;
  onAdd: (date: string, amount: number) => void;
  onEditAccount: () => void;
  onImport: () => void;
  onTransfers: () => void;
};
export default function BankReconciliation({
  budget,
  accountId,
  today,
  hidden,
  saving,
  serverError,
  initialDraft,
  onDraftChange,
  save,
  onDone,
  onEdit,
  onAdd,
  onEditAccount,
  onTransfers,
  onImport,
}: Props) {
  const account = budget.accounts.find((a) => a.id === accountId)!,
    last = latestReconciliation(account);
  const [date, setDate] = useState(initialDraft?.date ?? today),
    [balance, setBalance] = useState(initialDraft?.balance ?? ""),
    [checked, setChecked] = useState<Set<string>>(() => new Set(initialDraft?.checked ?? [])),
    [query, setQuery] = useState(initialDraft?.query ?? ""),
    [page, setPage] = useState(0),
    [error, setError] = useState(""),
    [status, setStatus] = useState<"checking" | "valid" | "changed" | "none">(last ? "checking" : "none"),
    [confirmed, setConfirmed] = useState(false),
    [historyPage, setHistoryPage] = useState(0),
    [working, setWorking] = useState(false);
  const lock = useRef(false),
    feedback = useRef<HTMLParagraphElement>(null),
    initial = useRef(!!initialDraft),
    m = (n: number, signed = false) => (hidden ? "•••• €" : money(n, true, signed));
  useEffect(() => {
    onDraftChange(accountId, { date, balance, checked: [...checked], query });
  }, [onDraftChange, accountId, date, balance, checked, query]);
  useEffect(() => {
    let active = true;
    if (!last) return;
    void ledgerFingerprint(budget, accountId, last.date)
      .then((fingerprint) => {
        if (!active) return;
        const valid =
          fingerprint === last.fingerprint && accountBalance(budget, accountId, last.date) === last.bankBalance;
        setStatus(valid ? "valid" : "changed");
        if (valid && !initial.current) {
          const ids = reconciliationRows(budget, accountId, last.date).map((t) => t.id);
          setChecked(new Set(ids));
          initial.current = true;
        }
      })
      .catch(() => {
        if (active) setStatus("changed");
      });
    return () => {
      active = false;
    };
  }, [budget, accountId, last]);
  const result = useMemo(() => {
    try {
      return { rows: reconciliationRows(budget, accountId, date), error: "" };
    } catch (cause) {
      return { rows: [], error: cause instanceof Error ? cause.message : "Date invalide." };
    }
  }, [budget, accountId, date]);
  const bank = parseBankAmount(balance),
    ledger = result.error ? null : accountBalance(budget, accountId, date),
    difference = bank !== null && ledger !== null ? bank - ledger : null;
  const pointed =
      account.openingBalance + result.rows.filter((t) => checked.has(t.id)).reduce((sum, t) => sum + t.amount, 0),
    remaining = result.rows.filter((t) => !checked.has(t.id)).length;
  const hints = useMemo(() => reconciliationHints(result.rows, difference ?? 0), [result.rows, difference]);
  const filtered = result.rows.filter((t) =>
      (t.label + " " + t.note + " " + (t.importRef ?? ""))
        .toLocaleLowerCase("fr")
        .includes(query.toLocaleLowerCase("fr")),
    ),
    safePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 40) - 1)),
    visible = filtered.slice(safePage * 40, (safePage + 1) * 40),
    history = [...(account.reconciliations ?? [])].reverse();
  function fail(message: string) {
    setError(message);
    requestAnimationFrame(() => feedback.current?.focus());
  }
  function changed() {
    initial.current = true;
    setConfirmed(false);
    setPage(0);
    setError("");
  }
  return (
    <div className="bank-tools" aria-busy={saving || working}>
      <fieldset className="bank-tools-fields" disabled={saving || working} aria-label="Rapprochement bancaire">
        <p>
          Comparez le solde comptabilisé de votre banque à celui de Pécule, à la même date, hors paiements en attente.
          Pointez les opérations réellement présentes sur votre relevé.
        </p>
        {last && (
          <p className="info-callout" role="status">
            Rapprochement enregistré au {shortDate(last.date)} : {m(last.bankBalance)}.{" "}
            {status === "checking"
              ? "Vérification de l’historique…"
              : status === "valid"
                ? "Les écritures de cette vérification sont inchangées."
                : "Des écritures ou la référence ont changé depuis : vérifiez de nouveau cette période."}
          </p>
        )}
        <ValidatedForm
          onSubmit={async (e) => {
            e.preventDefault();
            if (lock.current) return;
            if (result.error) return fail(result.error);
            if (bank === null) return fail("Indiquez un solde bancaire valide.");
            if (!confirmed) return fail("Confirmez la vérification de votre relevé.");
            lock.current = true;
            setWorking(true);
            setError("");
            try {
              const next = await confirmReconciliation(budget, accountId, date, bank, checked);
              if (await save(next, `Rapprochement de ${account.name} enregistré.`)) onDone();
            } catch (cause) {
              fail(cause instanceof Error ? cause.message : "Impossible d’enregistrer ce rapprochement.");
            } finally {
              lock.current = false;
              setWorking(false);
            }
          }}
        >
          <div className="form-grid">
            <FormField label="Date du solde bancaire">
              <input
                name="reconcile-date"
                type="date"
                required
                min={account.openingDate}
                max={today}
                value={date}
                disabled={saving}
                onChange={(e) => {
                  setDate(e.target.value);
                  changed();
                }}
              />
            </FormField>
            <FormField
              label="Solde comptabilisé par la banque"
              hint={
                balance.trim() && bank === null
                  ? "Indiquez un montant en euros, par exemple 1 234,56 ou −50,00."
                  : undefined
              }
            >
              <span className="amount-input">
                <input
                  name="reconcile-balance"
                  inputMode="decimal"
                  maxLength={24}
                  required
                  value={balance}
                  disabled={saving}
                  placeholder="0,00"
                  onChange={(e) => {
                    setBalance(e.target.value);
                    changed();
                  }}
                />
                <span>€</span>
              </span>
            </FormField>
          </div>
          <dl className="bank-tools-summary" aria-live="polite">
            <div>
              <dt>Solde Pécule à cette date</dt>
              <dd>{ledger === null ? "—" : m(ledger)}</dd>
            </div>
            <div>
              <dt>Écart banque − Pécule</dt>
              <dd>
                {difference === null
                  ? "Saisissez le solde bancaire"
                  : difference === 0
                    ? "Aucun écart"
                    : m(difference, true)}
              </dd>
            </div>
            <div>
              <dt>Solde des opérations pointées</dt>
              <dd>{m(pointed)}</dd>
            </div>
          </dl>
          <p className="field-hint">
            Référence du compte : {m(account.openingBalance)} au {longDate(account.openingDate)}. L’historique déjà
            inclus dans cette référence n’est pas recompté. Les opérations postérieures à la date choisie sont exclues.
          </p>
          {difference !== null && difference !== 0 && (
            <div className="bank-tools-actions">
              <button type="button" className="secondary" onClick={() => onAdd(date, difference)}>
                Ajouter une opération manquante
              </button>
              <button type="button" className="text-button" onClick={onEditAccount}>
                Vérifier le solde de référence
              </button>
              <button type="button" className="secondary" onClick={onImport}>
                Importer un CSV
              </button>
            </div>
          )}
          <label className="field">
            <span>Rechercher dans cette période</span>
            <span className="search-input">
              <input
                name="reconcile-query"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Libellé, note ou référence…"
              />
              {query && (
                <button
                  type="button"
                  className="text-button"
                  aria-label="Effacer la recherche du rapprochement"
                  onClick={(e) => {
                    setQuery("");
                    setPage(0);
                    e.currentTarget.parentElement?.querySelector("input")?.focus();
                  }}
                >
                  Effacer
                </button>
              )}
            </span>
          </label>
          <div className="bank-tools-actions">
            <button
              type="button"
              className="secondary compact"
              disabled={saving || !visible.length}
              onClick={() => {
                initial.current = true;
                setChecked((previous) => new Set([...previous, ...visible.map((t) => t.id)]));
                setConfirmed(false);
              }}
            >
              Pointer les {visible.length} lignes affichées
            </button>
            <button
              type="button"
              className="text-button"
              disabled={saving || !checked.size}
              onClick={() => {
                initial.current = true;
                setChecked(new Set());
                setConfirmed(false);
              }}
            >
              Tout dépointer
            </button>
          </div>
          <p role="status">
            {remaining} opération{remaining > 1 ? "s" : ""} à vérifier sur {result.rows.length}. {filtered.length}{" "}
            résultat{filtered.length > 1 ? "s" : ""} pour la recherche.
          </p>
          <ul className="bank-tools-list">
            {visible.map((t) => (
              <li key={t.id}>
                <label className="bank-tools-check">
                  <input
                    type="checkbox"
                    checked={checked.has(t.id)}
                    disabled={saving}
                    onChange={(e) => {
                      initial.current = true;
                      const selected = e.target.checked;
                      setChecked((previous) => {
                        const next = new Set(previous);
                        if (selected) next.add(t.id);
                        else next.delete(t.id);
                        return next;
                      });
                      setConfirmed(false);
                    }}
                  />
                  <span>
                    <strong>{t.label}</strong>
                    <small>
                      {shortDate(t.date)} · {m(t.amount, true)}
                    </small>
                    {t.importRef && <small>Référence : {t.importRef}</small>}
                    {(hints.get(t.id) ?? []).map((hint) => (
                      <small key={hint}>{hint}</small>
                    ))}
                    {t.transferId && <small>Virement entre vos comptes</small>}
                  </span>
                </label>
                <button type="button" className="text-button" disabled={saving} onClick={() => onEdit(t)}>
                  Examiner
                </button>
              </li>
            ))}
          </ul>
          {!result.rows.length && !result.error && (
            <EmptyState
              title="Aucune opération pour cette période"
              description="Aucune opération après la référence. Vérifiez le solde de départ et la date choisie."
            />
          )}
          {!!result.rows.length && !filtered.length && (
            <EmptyState
              illustrated={false}
              icon={Search}
              title="Aucun résultat"
              description="Essayez un autre libellé ou retirez la recherche pour retrouver les opérations."
              action={
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setQuery("");
                    setPage(0);
                  }}
                >
                  Effacer la recherche
                </button>
              }
            />
          )}
          <div className="bank-tools-pages">
            <button
              type="button"
              className="secondary compact"
              disabled={!safePage}
              onClick={() => setPage(safePage - 1)}
            >
              Précédent
            </button>
            <span>
              Page {safePage + 1} / {Math.max(1, Math.ceil(filtered.length / 40))}
            </span>
            <button
              type="button"
              className="secondary compact"
              disabled={(safePage + 1) * 40 >= filtered.length}
              onClick={() => setPage(safePage + 1)}
            >
              Suivant
            </button>
          </div>
          {result.error && (
            <p className="form-error" role="alert">
              {result.error}
            </p>
          )}
          <label className="bank-tools-check">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={saving || difference !== 0 || remaining > 0}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            J’ai vérifié le solde de référence et toutes les opérations de cette période sur mon relevé.
          </label>
          <button
            type="submit"
            className="primary"
            disabled={saving || difference !== 0 || remaining > 0 || !confirmed || !!result.error}
          >
            Confirmer le rapprochement
          </button>
        </ValidatedForm>
        <button type="button" className="text-button" disabled={saving} onClick={onTransfers}>
          Examiner les virements entre mes comptes
        </button>
        {(error || serverError) && (
          <p className="form-error" role="alert" tabIndex={-1} ref={feedback}>
            {error || serverError}
          </p>
        )}
        {!!history.length && (
          <AnimatedDetails>
            <summary>Historique des vérifications ({history.length}, 50 dernières conservées)</summary>
            <ul className="bank-tools-list">
              {history.slice(historyPage * 8, (historyPage + 1) * 8).map((record, index) => (
                <li key={`${record.confirmedAt}:${index}`}>
                  <span>
                    <strong>
                      {shortDate(record.date)} · {m(record.bankBalance)}
                    </strong>
                    <small>
                      Confirmé le {new Date(record.confirmedAt).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
            {history.length > 8 && (
              <div className="bank-tools-pages">
                <button
                  type="button"
                  className="secondary compact"
                  disabled={!historyPage}
                  onClick={() => setHistoryPage(historyPage - 1)}
                >
                  Vérifications précédentes
                </button>
                <span>
                  Page {historyPage + 1} / {Math.ceil(history.length / 8)}
                </span>
                <button
                  type="button"
                  className="secondary compact"
                  disabled={(historyPage + 1) * 8 >= history.length}
                  onClick={() => setHistoryPage(historyPage + 1)}
                >
                  Vérifications suivantes
                </button>
              </div>
            )}
          </AnimatedDetails>
        )}
      </fieldset>
    </div>
  );
}
