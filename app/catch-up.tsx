"use client";
import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, Plus, Undo2, X } from "lucide-react";
import { accountBalance, longDate, money, shiftDate, type Budget } from "../lib/budget";
import { parseBankAmount } from "../lib/bank-import";
import {
  caughtUpByStatement,
  everydayAccounts,
  recordCatchUp,
  UNRECORDED,
  UNRECORDED_INCOME,
  type CatchUp,
  type KnownPurchase,
  type Pause,
} from "../lib/catch-up";
import { textAmount } from "./download-file";
import CategoryIcon from "./category-icon";
import { ErrorMessage } from "./interface-feedback";
import SubmitButton from "./submit-button";
import { FormField, ValidatedForm } from "./validated-form";

/** « Plus tard » : the card waits a week on this device, the home keeps saying what is out of date. */
const LATER_KEY = "pecule-pause-later";
const listeners = new Set<() => void>();
/** Used alone when the browser refuses local storage. */
let laterHere = "";
const readLater = () => {
  try {
    return localStorage.getItem(LATER_KEY) ?? laterHere;
  } catch {
    return laterHere;
  }
};
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

/** Home card after a pause: start again from the real balance, or from the next statement. */
export function PauseCard({
  budget,
  today,
  busy,
  onBalance,
  onImport,
}: {
  budget: Budget;
  today: string;
  busy: boolean;
  onBalance: () => void;
  onImport: () => void;
}) {
  const later = useSyncExternalStore(subscribe, readLater, () => "");
  if (later && later <= today && today < shiftDate(later, 7)) return null;
  const imported = everydayAccounts(budget, today).every((a) => caughtUpByStatement(budget, a.id));
  return (
    <section className="month-assist-card pause-card" aria-labelledby="pause-title">
      <div className="month-assist-heading">
        <span className="month-assist-icon" aria-hidden="true">
          <Undo2 size={19} />
        </span>
        <div>
          <h2 id="pause-title">On reprend sans tout ressaisir ?</h2>
          <p>
            {imported
              ? "Importez votre dernier relevé : Pécule retrouve ce qui manque."
              : "Regardez le solde de votre compte dans votre banque. Pécule s’occupe de l’écart."}
          </p>
        </div>
      </div>
      <div className="month-assist-actions">
        <button type="button" className="primary" disabled={busy} onClick={imported ? onImport : onBalance}>
          {imported ? "Importer mon relevé" : "Donner mon vrai solde"}
        </button>
        <button
          type="button"
          className="month-assist-later"
          onClick={() => {
            laterHere = today;
            try {
              localStorage.setItem(LATER_KEY, today);
            } catch {}
            listeners.forEach((notify) => notify());
          }}
        >
          Plus tard
        </button>
      </div>
    </section>
  );
}

const remembered = [
  { label: "Courses", category: "Alimentation" },
  { label: "Essence", category: "Transport" },
  { label: "Restaurants", category: "Restaurants" },
];
type Entry = { value: string; negative: boolean };

/** Two steps: the real balance, then one line for what was not recorded (and the purchases one remembers). */
export default function CatchUpSheet({
  budget: b,
  today,
  pause,
  hidden,
  saving,
  serverError,
  makeId,
  save,
  onImport,
  onDone,
}: {
  budget: Budget;
  today: string;
  pause: Pause | undefined;
  hidden: boolean;
  saving: boolean;
  serverError: string;
  makeId: () => string;
  save: (budget: Budget, message: string) => Promise<boolean>;
  onImport: (accountId: string) => void;
  onDone: () => void;
}) {
  const everyday = everydayAccounts(b, today);
  const accounts = everyday.filter((a) => !caughtUpByStatement(b, a.id)),
    imported = everyday.filter((a) => caughtUpByStatement(b, a.id));
  const now = (id: string) => accountBalance(b, id, today);
  const [entries, setEntries] = useState<Record<string, Entry>>(() =>
    Object.fromEntries(accounts.map((a) => [a.id, { value: "", negative: now(a.id) < 0 }])),
  );
  const [step, setStep] = useState<"balance" | "gap">("balance");
  const [known, setKnown] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const m = (n: number, signed = false) => (hidden ? "•••• €" : money(n, true, signed));
  const balanceOf = (id: string) => {
    const entry = entries[id];
    const amount = entry ? parseBankAmount(entry.value) : null;
    return amount === null ? null : entry.negative ? -Math.abs(amount) : amount;
  };
  const filled = accounts.flatMap((a) => {
    const balance = balanceOf(a.id);
    return balance === null ? [] : [{ account: a, balance, gap: balance - now(a.id) }];
  });
  const gaps = filled.filter((f) => f.gap);
  const main = [...gaps].sort((x, y) => x.gap - y.gap).find((f) => f.gap < 0);
  const purchases: KnownPurchase[] = remembered.flatMap((r) => {
    const amount = known[r.label] ? parseBankAmount(known[r.label]) : null;
    return amount && amount > 0 ? [{ ...r, amount }] : [];
  });
  const total = purchases.reduce((s, p) => s + p.amount, 0);
  const rest = main ? main.gap + total : 0;

  const finish = async () => {
    const list: CatchUp[] = filled.map((f) => ({
      accountId: f.account.id,
      balance: f.balance,
      known: f === main ? purchases : [],
    }));
    try {
      const next = recordCatchUp(b, list, today, makeId);
      if (await save(next, "Votre solde est à jour. On repart d’ici.")) onDone();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer ce solde.");
    }
  };
  const focusField = (name: string) =>
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`.catch-up input[name="${name}"]`)?.focus());

  if (step === "gap")
    return (
      <ValidatedForm
        key="gap"
        className="catch-up"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          const wrong = remembered.find((r) => known[r.label]?.trim() && !purchases.some((p) => p.label === r.label));
          if (wrong) {
            setError(`Indiquez un montant valide pour « ${wrong.label} », ou retirez-le.`);
            return focusField(wrong.label);
          }
          void finish();
        }}
      >
        <h3 className="catch-up-title" tabIndex={-1} ref={(node) => node?.focus({ preventScroll: true })}>
          {gaps.length === 1 ? `${m(Math.abs(gaps[0].gap))} non notés` : `${gaps.length} comptes à remettre à jour`}
        </h3>
        {pause && (
          <p className="catch-up-hint">
            Depuis le {longDate(pause.since)}.
            {pause.counted.length > 0 &&
              ` Déjà compté : ${pause.counted.slice(0, 3).join(", ")}${pause.counted.length > 3 ? "…" : ""}.`}
          </p>
        )}
        <ul className="catch-up-list">
          {gaps.map(({ account, gap }) => {
            const line = main?.account.id === account.id ? rest : gap;
            return (
              <li key={account.id}>
                <CategoryIcon category={gap < 0 ? "Autres" : "Autres revenus"} size={18} />
                <span>
                  <strong>{gap < 0 ? UNRECORDED : UNRECORDED_INCOME}</strong>
                  <small>{gaps.length > 1 ? account.name : "Une seule ligne, datée d’aujourd’hui"}</small>
                </span>
                <b aria-live="polite">{line > 0 && gap < 0 ? "Trop élevé" : m(line, true)}</b>
              </li>
            );
          })}
        </ul>
        {main && (
          <section aria-labelledby="catch-up-known">
            <h4 id="catch-up-known">Vous vous souvenez d’un gros achat ? (facultatif)</h4>
            <ul className="catch-up-list">
              {remembered.map((r) => {
                const open = known[r.label] !== undefined;
                const remove = () =>
                  setKnown((previous) => {
                    const next = { ...previous };
                    delete next[r.label];
                    return next;
                  });
                return (
                  <li key={r.label}>
                    <CategoryIcon category={r.category} size={18} />
                    <span>
                      <strong>{r.label}</strong>
                      <small>Déduit de l’écart</small>
                    </span>
                    {open ? (
                      <>
                        <input
                          name={r.label}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          maxLength={24}
                          placeholder="0,00"
                          aria-label={`Montant pour ${r.label}`}
                          value={known[r.label]}
                          disabled={saving}
                          onChange={(e) => {
                            const value = e.target.value;
                            setError("");
                            setKnown((previous) => ({ ...previous, [r.label]: value }));
                          }}
                        />
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Retirer ${r.label}`}
                          disabled={saving}
                          onClick={remove}
                        >
                          <X size={18} />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="secondary"
                        aria-label={`Ajouter ${r.label}`}
                        disabled={saving}
                        onClick={() => {
                          setKnown((previous) => ({ ...previous, [r.label]: "" }));
                          focusField(r.label);
                        }}
                      >
                        <Plus size={16} aria-hidden="true" />
                        Ajouter
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {(error || serverError) && <ErrorMessage>{error || serverError}</ErrorMessage>}
        <SubmitButton busy={saving} icon={<Check size={18} />} className="primary full-width">
          C’est bon, on repart
        </SubmitButton>
        <button type="button" className="text-button" disabled={saving} onClick={() => setStep("balance")}>
          Corriger le solde
        </button>
      </ValidatedForm>
    );

  return (
    <ValidatedForm
      key="balance"
      className="catch-up"
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        const wrong = accounts.find((a) => entries[a.id].value.trim() && balanceOf(a.id) === null);
        if (wrong || !filled.length) {
          setError("Indiquez le solde affiché par votre banque, par exemple 1 250,00.");
          return focusField(`balance-${(wrong ?? accounts[0]).id}`);
        }
        if (gaps.length) setStep("gap");
        else void finish();
      }}
    >
      {accounts.length > 1 && <p className="catch-up-hint">Laissez vide un compte que vous ne voulez pas vérifier.</p>}
      {accounts.map((a) => {
        const entry = entries[a.id],
          balance = balanceOf(a.id);
        const update = (value: Partial<Entry>) => {
          setError("");
          setEntries((previous) => ({ ...previous, [a.id]: { ...previous[a.id], ...value } }));
        };
        return (
          <section key={a.id} className="catch-up-account">
            <h3>{a.name}</h3>
            <div className="capture-amount">
              <FormField label={a.type === "cash" ? "Ce que vous avez en espèces" : "Solde affiché par votre banque"}>
                <span className="amount-input">
                  <input
                    name={`balance-${a.id}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={24}
                    placeholder="0,00"
                    required={accounts.length === 1}
                    value={entry.value}
                    disabled={saving}
                    onChange={(e) => update({ value: e.target.value })}
                  />
                  <span>€</span>
                </span>
              </FormField>
            </div>
            {a.type !== "cash" && (
              <label className="bank-import-confirm">
                <input
                  type="checkbox"
                  checked={entry.negative}
                  disabled={saving}
                  onChange={(e) =>
                    update({
                      negative: e.target.checked,
                      // A minus sign typed on a computer and the box say the same thing: keep only the box.
                      ...(balance !== null && balance < 0 ? { value: textAmount(Math.abs(balance)) } : {}),
                    })
                  }
                />
                <span>Ce compte est à découvert</span>
              </label>
            )}
            <dl className="catch-up-compare">
              <div>
                <dt>Solde dans Pécule</dt>
                <dd>{m(now(a.id))}</dd>
              </div>
              <div>
                <dt>Écart à expliquer</dt>
                <dd aria-live="polite">{balance === null ? "…" : m(balance - now(a.id), true)}</dd>
              </div>
            </dl>
          </section>
        );
      })}
      {imported.map((a) => (
        <section key={a.id} className="catch-up-account">
          <h3>{a.name}</h3>
          <p className="catch-up-hint">
            Ce compte suit vos relevés : importez le dernier, rien ne sera compté deux fois.
          </p>
          <button type="button" className="secondary" disabled={saving} onClick={() => onImport(a.id)}>
            Importer mon relevé
          </button>
        </section>
      ))}
      {(error || serverError) && <ErrorMessage>{error || serverError}</ErrorMessage>}
      {accounts.length > 0 && (
        <SubmitButton busy={saving} icon={<ArrowRight size={18} />} className="primary full-width">
          Continuer
        </SubmitButton>
      )}
    </ValidatedForm>
  );
}
