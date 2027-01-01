"use client";
import { textAmount } from "./download-file";
import { useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { captureSuggestions } from "../lib/capture-suggestions";
import { normalize } from "../lib/merchants";
import { parseAmount } from "../lib/csv";
import { ArrowLeftRight, Check, Star } from "lucide-react";
import { longDate, shiftDate, type Budget } from "../lib/budget";
import type { Favorite } from "../lib/capture";
import QuickHabits, { HabitIcon } from "./quick-habits";
import { habits as frequentHabits } from "../lib/habits";
import { useCompactViewport } from "./browser-preferences";
import { useFormDraftStore } from "./form-drafts";
import QuickPhrase from "./quick-phrase";
import OperationBalancePreview, { OperationContextSummary } from "./operation-balance-preview";
import FormOptions from "./form-options";
import RepeatPicker from "./repeat-picker";
import SubmitButton from "./submit-button";
import MerchantFields from "./merchant-fields";
import { ValidatedForm, FormField, revealFormControl } from "./validated-form";
import { ErrorMessage } from "./interface-feedback";

type Props = {
  preferredAccountLocked?: boolean;
  notice?: ReactNode;
  offline?: boolean;
  budget: Budget;
  today: string;
  draftKey: string;
  direction: string;
  accountId: string;
  date: string;
  amount?: number;
  note?: string;
  label?: string;
  category?: string;
  merchantId?: string;
  customIconUrl?: string;
  /** Opened from a habit or a favourite: only the amount is left to give. */
  fromHabit?: boolean;
  hidden: boolean;
  saving: boolean;
  saved?: boolean;
  error: string;
  onDirection: (value: string) => void;
  onReset: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  onTransfer: () => void;
  /** « Simuler »: is this purchase affordable? (records nothing) */
  onSimulate?: () => void;
  onFavorite: (favorite: Favorite, context: { accountId: string; date: string }) => void;
  onFavorites: () => void;
  /** Back from a habit to the whole list. */
  onOtherOperation: () => void;
  /** Other things to add from the same sheet (récurrence, objectif, compte, import). */
  onOther?: (target: "rule" | "goal" | "account" | "import") => void;
};
/** Same validated write and in-memory drafts as the full editor, with a short capture path. */
export default function QuickOperationForm(p: Props) {
  const [amountError, setAmountError] = useState("");
  const [appliedLabel, setAppliedLabel] = useState("");
  const drafts = useFormDraftStore(),
    compact = useCompactViewport();
  // A draft may hold another account or date than the habit: show every field again.
  const [allFields, setAllFields] = useState(() => !p.fromHabit || !!drafts?.get(p.draftKey));
  const short = !allFields && !p.error;
  const income = p.direction === "income";
  const habits = p.fromHabit ? [] : frequentHabits(p.budget, p.today, income ? "income" : "expense");
  const habit = {
    id: "",
    label: p.label ?? "",
    category: p.category ?? "",
    merchantId: p.merchantId,
    customIconUrl: p.customIconUrl,
    direction: income ? ("income" as const) : ("expense" as const),
  };
  const day =
    p.date === p.today ? "Aujourd’hui" : p.date === shiftDate(p.today, -1) ? "Hier" : `Le ${longDate(p.date)}`;
  const hasFavorites = !!p.budget.settings.capture?.favorites?.length;
  // « Changer le compte, la date… »: straight to them, in the open options.
  function showAll(event: MouseEvent<HTMLButtonElement>) {
    const account = event.currentTarget.form?.elements.namedItem("account");
    setAllFields(true);
    requestAnimationFrame(() => {
      if (account instanceof HTMLElement) revealFormControl(account);
    });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = parseAmount(String(new FormData(event.currentTarget).get("amount") ?? ""));
    if (value === null || value <= 0) {
      setAmountError("Indiquez un montant supérieur à zéro, dans la limite autorisée.");
      event.currentTarget.querySelector<HTMLInputElement>('input[name="amount"]')?.focus();
      return;
    }
    setAmountError("");
    p.onSubmit(event);
  }
  const context = (
    <>
      <div className="capture-context-grid">
        <FormField label="Compte">
          <select name="account" defaultValue={p.accountId}>
            {p.budget.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Date">
          <input name="date" type="date" min="2000-01-01" max="2100-12-31" defaultValue={p.date} required />
        </FormField>
      </div>
      <RepeatPicker allowNone today={p.today} disabled={p.offline} />
      <OperationBalancePreview
        budget={p.budget}
        today={p.today}
        hidden={p.hidden}
        accountId={p.accountId}
        amount={p.amount}
        date={p.date}
        direction={p.direction}
      />
      <FormOptions title="Saisie en une phrase et favoris">
        <QuickPhrase
          budget={p.budget}
          direction={p.direction}
          hidden={p.hidden}
          saving={p.saving}
          onUse={p.onFavorite}
        />
        <section className="capture-shortcuts" aria-label="Favoris de saisie">
          <div>
            <span>Favoris</span>
            <button type="button" className="text-button" disabled={p.saving} onClick={p.onFavorites}>
              {hasFavorites ? "Gérer" : "Créer mes favoris"}
              <Star size={14} />
            </button>
          </div>
        </section>
      </FormOptions>
    </>
  );
  const details = (
    <>
      <FormField label="Une note ? (facultatif)">
        <textarea
          className="resize-none"
          style={{ resize: "none", minHeight: 120 }}
          name="note"
          defaultValue={p.note}
          rows={3}
          maxLength={1000}
          placeholder="Un détail à garder en tête"
        />
      </FormField>
      <label className="bank-import-confirm">
        <input type="checkbox" name="saveFavorite" disabled={p.offline} />
        <span>Ajouter cette opération à mes favoris</span>
      </label>
      {(p.onOther || p.onSimulate) && (
        <nav className="capture-others" aria-label="Ajouter autre chose">
          <span>Autre chose</span>
          {p.onSimulate && (
            <button type="button" disabled={p.saving} aria-haspopup="dialog" onClick={p.onSimulate}>
              Simuler un achat
            </button>
          )}
          {p.onOther &&
            (
              [
                ["rule", "Récurrence"],
                ["goal", "Objectif"],
                ["account", "Compte"],
                ["import", "Import CSV"],
              ] as const
            ).map(([target, label]) => (
              <button key={target} type="button" disabled={p.saving} onClick={() => p.onOther?.(target)}>
                {label}
              </button>
            ))}
        </nav>
      )}
    </>
  );
  return (
    <ValidatedForm
      className="quick-operation-form"
      draftKey={p.draftKey}
      onReset={() => {
        setAmountError("");
        p.onReset();
      }}
      onSubmit={submit}
    >
      <div className="capture-body">
        {p.notice && <div className="capture-notice">{p.notice}</div>}
        <div hidden={short}>
          <div className="capture-type-picker" role="group" aria-label="Type d’opération">
            {[
              { value: "expense", label: "Dépense" },
              { value: "income", label: "Revenu" },
            ].map((type) => (
              <label key={type.value}>
                <input
                  type="radio"
                  name="direction"
                  value={type.value}
                  checked={p.direction === type.value}
                  onChange={() => p.onDirection(type.value)}
                  disabled={p.saving}
                />
                <span>{type.label}</span>
              </label>
            ))}
            <button
              type="button"
              disabled={p.saving}
              aria-haspopup="dialog"
              aria-label="Virement entre comptes"
              onClick={p.onTransfer}
            >
              <ArrowLeftRight size={15} />
              <span>Virement</span>
            </button>
          </div>
          {habits.length > 0 && (
            <QuickHabits habits={habits} hidden={p.hidden} saving={p.saving} onUse={p.onFavorite} />
          )}
        </div>
        {short && (
          <div className="habit-heading">
            <HabitIcon habit={habit} size={28} />
          </div>
        )}
        <div className="capture-amount" data-short={short || undefined}>
          {habits.length > 0 && <h3>{income ? "Autre revenu" : "Autre dépense"}</h3>}
          <FormField label="Montant" error={amountError || undefined}>
            <span className="amount-input">
              <input
                name="amount"
                type="text"
                inputMode="decimal"
                pattern={String.raw`[0-9\s\u00a0\u202f]+([.,][0-9]{1,2})?`}
                autoComplete="off"
                maxLength={24}
                defaultValue={p.amount === undefined ? "" : textAmount(p.amount)}
                required
                placeholder="0,00"
                onChange={() => setAmountError("")}
                // On a phone the keyboard would hide the habits: it opens with the amount.
                autoFocus={!(compact && habits.length)}
                onFocus={(e) => e.currentTarget.select()}
              />
              <span>€</span>
            </span>
          </FormField>
        </div>

        {short && (
          <div className="habit-summary">
            <p>
              {[p.category, p.budget.accounts.find((a) => a.id === p.accountId)?.name, day].filter(Boolean).join(" · ")}
            </p>
            <button type="button" className="secondary" disabled={p.saving} onClick={showAll}>
              Changer le compte, la date…
            </button>
          </div>
        )}
        <div hidden={short}>
          <MerchantFields
            compact
            categoryChips
            suggestions={(label, apply) => {
              const normalized = normalize(label);
              if (normalized.length < 2 || normalized === appliedLabel) return null;
              const suggestions = captureSuggestions(p.budget, p.today, {
                query: label,
                direction: p.direction,
                completion: true,
              });
              return (
                suggestions.length > 0 && (
                  <div className="capture-completions" role="group" aria-label="Libellés déjà utilisés">
                    {suggestions.map(({ favorite }) => (
                      <button
                        type="button"
                        className="secondary compact"
                        key={favorite.id}
                        disabled={p.saving}
                        onClick={(event) => {
                          const form = event.currentTarget.form,
                            account = form?.elements.namedItem("account");
                          apply(favorite);
                          setAppliedLabel(normalize(favorite.label));
                          if (!p.preferredAccountLocked && account instanceof HTMLSelectElement && favorite.accountId) {
                            const date = form?.elements.namedItem("date");
                            const target = p.budget.accounts.find((a) => a.id === favorite.accountId);
                            if (target && date instanceof HTMLInputElement && date.value >= target.openingDate) {
                              account.value = target.id;
                              account.dispatchEvent(new Event("change", { bubbles: true }));
                            }
                          }
                          form?.querySelector<HTMLInputElement>('input[name="label"]')?.focus({ preventScroll: true });
                        }}
                      >
                        <strong>{favorite.label}</strong>
                        <small>
                          {favorite.category}
                          {!p.preferredAccountLocked &&
                            ` · ${p.budget.accounts.find((a) => a.id === favorite.accountId)?.name}`}
                        </small>
                      </button>
                    ))}
                  </div>
                )
              );
            }}
            remember={!p.offline}
            categoryRules={p.budget.settings.categoryRules}
            initialLabel={p.label}
            initialCategory={p.category}
            initialMerchantId={p.merchantId}
            initialCustomIconUrl={p.customIconUrl}
            direction={p.direction}
            optionsLead={context}
            extraDetails={details}
            optionsTitle={
              <OperationContextSummary
                budget={p.budget}
                today={p.today}
                hidden={p.hidden}
                accountId={p.accountId}
                amount={p.amount}
                date={p.date}
                direction={p.direction}
              />
            }
          />
        </div>
        {p.error && <ErrorMessage>{p.error}</ErrorMessage>}
      </div>
      <div className="capture-footer form-actions">
        <SubmitButton
          busy={p.saving && !p.saved}
          icon={<Check size={16} />}
          className={p.saved ? "primary is-saved" : "primary"}
          disabled={p.saved}
        >
          <span aria-live="polite">{p.saved ? "Enregistrée" : "Enregistrer l’opération"}</span>
        </SubmitButton>
        {short ? (
          <button type="button" className="secondary" disabled={p.saving} onClick={p.onOtherOperation}>
            {income ? "Un autre revenu" : "Une autre dépense"}
          </button>
        ) : (
          <button type="submit" name="afterSave" value="continue" className="secondary" disabled={p.saving}>
            Enregistrer et continuer
          </button>
        )}
        <button type="button" className="text-button operation-cancel" disabled={p.saving} onClick={p.onCancel}>
          Annuler
        </button>
      </div>
    </ValidatedForm>
  );
}
