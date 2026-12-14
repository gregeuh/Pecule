"use client";
import { textAmount } from "./download-file";
import { useState, type FormEvent, type ReactNode } from "react";
import { captureSuggestions } from "../lib/capture-suggestions";
import { normalize } from "../lib/merchants";
import { parseAmount } from "../lib/csv";
import { ArrowLeftRight, Check, Star, ShoppingBag } from "lucide-react";
import { type Budget, money } from "../lib/budget";
import type { Favorite } from "../lib/capture";
import OperationSuggestions from "./operation-suggestions";
import QuickPhrase from "./quick-phrase";
import OperationBalancePreview from "./operation-balance-preview";
import FormOptions from "./form-options";
import RepeatPicker from "./repeat-picker";
import SubmitButton from "./submit-button";
import MerchantFields, { MerchantIcon } from "./merchant-fields";
import CategoryIcon from "./category-icon";
import { ValidatedForm, FormField } from "./validated-form";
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
  /** Other things to add from the same sheet (récurrence, objectif, compte, import). */
  onOther?: (target: "rule" | "goal" | "account" | "import") => void;
};
/** Same validated write and in-memory drafts as the full editor, with a short capture path. */
export default function QuickOperationForm(p: Props) {
  const [amountError, setAmountError] = useState("");
  const [appliedLabel, setAppliedLabel] = useState("");
  const favorites = p.budget.settings.capture?.favorites ?? [];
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
      <FormOptions title="Suggestions et favoris">
        <OperationSuggestions
          budget={p.budget}
          today={p.today}
          hidden={p.hidden}
          saving={p.saving}
          accountId={p.accountId}
          direction={p.direction}
          inForm
          onUse={(f, context) => p.onFavorite(f, context!)}
        />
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
              {favorites.length ? "Gérer" : "Créer mes favoris"}
              <Star size={14} />
            </button>
          </div>
          {favorites.length ? (
            <div className="favorite-shortcuts">
              {favorites.slice(0, 6).map((f) => (
                <button
                  type="button"
                  className="secondary"
                  key={f.id}
                  disabled={p.saving}
                  onClick={(event) => {
                    const form = event.currentTarget.form;
                    if (!form) return;
                    const values = new FormData(form);
                    p.onFavorite(f, {
                      accountId: String(values.get("account") ?? p.accountId),
                      date: String(values.get("date") ?? p.date),
                    });
                  }}
                >
                  <MerchantIcon
                    label={f.label}
                    merchantId={f.merchantId}
                    customIconUrl={f.customIconUrl}
                    fallback={<CategoryIcon category={f.category} size={16} />}
                  />
                  <span>
                    {f.label}
                    {f.amount !== undefined && <small>{p.hidden ? "•••• €" : money(f.amount)}</small>}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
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
          {p.onSimulate && (
            <button
              type="button"
              disabled={p.saving}
              aria-haspopup="dialog"
              aria-label="Simuler un achat"
              onClick={p.onSimulate}
            >
              <ShoppingBag size={15} />
              <span>Simuler</span>
            </button>
          )}
        </div>
        <div className="capture-amount">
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
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
              />
              <span>€</span>
            </span>
          </FormField>
        </div>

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
          afterLabel={context}
          extraDetails={details}
          optionsTitle="Catégorie, logo et note"
        />
        {p.error && <ErrorMessage>{p.error}</ErrorMessage>}
        {p.onOther && (
          <nav className="capture-others" aria-label="Ajouter autre chose">
            <span>Autre chose</span>
            {(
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
        <button type="submit" name="afterSave" value="continue" className="secondary" disabled={p.saving}>
          Enregistrer et continuer
        </button>
        <button type="button" className="text-button operation-cancel" disabled={p.saving} onClick={p.onCancel}>
          Annuler
        </button>
      </div>
    </ValidatedForm>
  );
}
