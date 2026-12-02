"use client";
import { useRef, useState } from "react";
import { Check, ChevronRight, Plus, Star, Upload, Wallet } from "lucide-react";
import { money, shortDate, shiftDate, type Budget, type Transaction, longDate } from "../lib/budget";
import {
  captureAccount,
  lastReview,
  recentReviewDays,
  reviewState,
  markDailyReview,
  type Favorite,
} from "../lib/capture";
import { FormField, ValidatedForm } from "./validated-form";
import { ErrorMessage } from "./interface-feedback";
import OperationSuggestions from "./operation-suggestions";
import CategoryIcon from "./category-icon";
import { MerchantIcon } from "./merchant-fields";
export function CaptureRoutine({
  budget: b,
  today,
  hidden,
  saving,
  onAdd,
  onFavorite,
  onFavorites,
  onReview,
  onCatchup,
  onReminders,
}: {
  budget: Budget;
  today: string;
  hidden: boolean;
  saving: boolean;
  onAdd: () => void;
  onFavorite: (f: Favorite) => void;
  onFavorites: () => void;
  onReview: () => void;
  onCatchup: () => void;
  onReminders: () => void;
}) {
  const state = reviewState(b, today),
    last = lastReview(b),
    favorites = b.settings.capture?.favorites ?? [];
  return (
    <section className="clarte-card capture-routine" aria-label="Votre saisie quotidienne">
      <div className="clarte-section-title">
        <h2>{state === "checked" ? "Votre journée est vérifiée." : "Un moment pour votre budget."}</h2>
        {state === "checked" && <Check size={18} />}
      </div>
      <p className="capture-status">
        {state === "changed"
          ? "Des données ont changé depuis votre vérification."
          : last
            ? `Dernière journée passée en revue : ${longDate(last.date)}.`
            : "Un petit point régulier suffit pour garder le fil."}
      </p>
      <div className="capture-actions">
        <button
          type="button"
          className="primary"
          disabled={saving || !b.accounts.length}
          onClick={onAdd}
          title="Nouvelle opération · raccourci clavier N"
        >
          <Plus size={16} />
          Noter une opération
        </button>
        <button type="button" className="secondary" disabled={saving} onClick={onReview}>
          {state === "checked" ? "Revoir ma journée" : "Faire le point"}
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="capture-favorites">
        <div>
          <h3>Vos favoris</h3>
          <button type="button" className="text-button" onClick={onFavorites}>
            Gérer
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
                disabled={saving || !captureAccount(b, f.accountId)}
                onClick={() => onFavorite(f)}
              >
                <MerchantIcon
                  label={f.label}
                  merchantId={f.merchantId}
                  customIconUrl={f.customIconUrl}
                  fallback={<CategoryIcon category={f.category} size={16} />}
                />
                <span>
                  {f.label}
                  {f.amount !== undefined && <small>{hidden ? "•••• €" : money(f.amount)}</small>}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="text-button" onClick={onFavorites}>
            <Star size={15} />
            Créer mes raccourcis d’achats fréquents
          </button>
        )}
      </div>
      <OperationSuggestions budget={b} today={today} hidden={hidden} saving={saving} onUse={onFavorite} />
      <div className="capture-links">
        <button type="button" className="text-button" onClick={onCatchup}>
          Rattraper mes dépenses
        </button>
        <button type="button" className="text-button" onClick={onReminders}>
          Mon rappel quotidien
        </button>
      </div>
    </section>
  );
}
export function DailyReview({
  budget: b,
  today,
  hidden,
  saving,
  serverError,
  initialDate,
  onAdd,
  onEdit,
  onImport,
  onReconcile,
  save,
}: {
  budget: Budget;
  today: string;
  hidden: boolean;
  saving: boolean;
  serverError: string;
  initialDate?: string;
  onAdd: (date: string) => void;
  onEdit: (item: Transaction) => void;
  onImport: () => void;
  onReconcile: (id: string) => void;
  save: (b: Budget, message: string) => Promise<boolean>;
}) {
  const [date, setDate] = useState(initialDate ?? today),
    [confirmed, setConfirmed] = useState(false),
    [error, setError] = useState("");
  const days = recentReviewDays(b, today),
    rows = b.transactions.filter((t) => t.date === date).sort((a, b) => a.label.localeCompare(b.label)),
    state = reviewState(b, date),
    [page, setPage] = useState(0),
    [working, setWorking] = useState(false),
    lock = useRef(false),
    safePage = Math.min(page, Math.max(0, Math.ceil(rows.length / 30) - 1));
  async function finish(kind: "checked" | "nothing") {
    if (lock.current) return;
    lock.current = true;
    setWorking(true);
    try {
      setError("");
      if (
        await save(
          markDailyReview(b, date, kind, today),
          date === today ? "Votre journée est vérifiée." : `Saisie du ${shortDate(date)} vérifiée.`,
        )
      )
        setConfirmed(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de vérifier cette journée.");
    } finally {
      lock.current = false;
      setWorking(false);
    }
  }
  return (
    <div className="daily-review">
      <p>
        Retrouvez les achats oubliés, puis indiquez quand votre saisie est complète. Vous pouvez revenir sur les jours
        précédents.
      </p>
      <div className="review-week" aria-label="Vos sept derniers jours">
        {days.map((d) => (
          <button
            type="button"
            key={d.date}
            className={d.date === date ? "selected" : ""}
            aria-pressed={d.date === date}
            onClick={() => {
              setDate(d.date);
              setConfirmed(false);
              setPage(0);
            }}
          >
            <span>{shortDate(d.date)}</span>
            <small>{d.state === "checked" ? "Vérifiée" : d.state === "changed" ? "À revoir" : "À vérifier"}</small>
          </button>
        ))}
      </div>
      <FormField label="Journée à vérifier">
        <input
          type="date"
          name="reviewDate"
          min="2000-01-01"
          max={today}
          value={date}
          onChange={(e) => {
            if (e.target.value) {
              setDate(e.target.value);
              setConfirmed(false);
              setPage(0);
            }
          }}
        />
      </FormField>
      <p className="review-state" role="status">
        {state === "checked"
          ? "Saisie vérifiée pour cette journée."
          : state === "changed"
            ? "La saisie a changé depuis votre dernier passage."
            : "Cette journée n’a pas encore été vérifiée."}
      </p>
      <div className="capture-actions">
        <button type="button" className="primary" disabled={saving || !b.accounts.length} onClick={() => onAdd(date)}>
          <Plus size={16} />
          Ajouter à cette journée
        </button>
        <button type="button" className="secondary" onClick={onImport}>
          <Upload size={16} />
          Importer un relevé
        </button>
      </div>
      <h3>
        {rows.length} opération{rows.length > 1 ? "s" : ""} enregistrée{rows.length > 1 ? "s" : ""}
      </h3>
      {!rows.length && (
        <p className="field-hint">
          Aucune opération enregistrée. Vérifiez votre banque ou vos tickets avant de terminer.
        </p>
      )}
      <ul className="review-rows">
        {rows.slice(safePage * 30, (safePage + 1) * 30).map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => onEdit(t)}>
              <span>
                <strong>{t.label}</strong>
                <small>
                  {b.accounts.find((a) => a.id === t.accountId)?.name} · {t.category}
                </small>
              </span>
              <b>{hidden ? "•••• €" : money(t.amount, true, true)}</b>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {rows.length > 30 && (
        <div className="capture-actions">
          <button type="button" className="secondary" disabled={!safePage} onClick={() => setPage(safePage - 1)}>
            Précédent
          </button>
          <span>
            {safePage + 1} / {Math.ceil(rows.length / 30)}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={(safePage + 1) * 30 >= rows.length}
            onClick={() => setPage(safePage + 1)}
          >
            Suivant
          </button>
        </div>
      )}
      <div className="review-accounts">
        <h3>Et les soldes ?</h3>
        <p className="field-hint">
          Comparer à votre banque permet de repérer un oubli. Cette revue ne remplace pas un rapprochement bancaire.
        </p>
        {b.accounts.map((a) => (
          <button type="button" className="secondary" key={a.id} disabled={saving} onClick={() => onReconcile(a.id)}>
            <Wallet size={15} />
            {a.name}
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
      <ValidatedForm
        onSubmit={(e) => {
          e.preventDefault();
          if (confirmed) void finish(rows.length ? "checked" : "nothing");
        }}
      >
        <label className="bank-import-confirm">
          <input
            type="checkbox"
            name="reviewConfirmed"
            checked={confirmed}
            disabled={saving}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          <span>J’ai vérifié mes achats et tout est saisi pour cette journée.</span>
        </label>
        <button type="submit" className="primary full-width" disabled={saving || working || !confirmed}>
          <Check size={17} />
          {rows.length ? "Valider cette journée" : "Rien à ajouter pour cette journée"}
        </button>
      </ValidatedForm>
      {(error || serverError) && <ErrorMessage>{error || serverError}</ErrorMessage>}
    </div>
  );
}
export function catchupDate(b: Budget, today: string) {
  return recentReviewDays(b, today).find((d) => d.state !== "checked")?.date ?? shiftDate(today, -1);
}
