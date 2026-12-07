"use client";
import { rhythmLabel } from "../lib/rhythm";
import { useState } from "react";
import { Check, ChevronRight, Copy, Pencil, Repeat2 } from "lucide-react";
import { classifySuggestion } from "../lib/category-rules";
import { parseDate, type Budget, type Rule, type Transaction } from "../lib/budget";
import { bankLabelOf } from "../lib/readable-label";
import { transactionRecurrence } from "../lib/transaction-recurrence";
import BankLinkDetails from "./bank-link-details";
import CategoryIcon from "./category-icon";
import { MerchantIcon } from "./merchant-fields";

/**
 * « Le détail de l'opération »: a card to read (icon, amount, name, date and account), then its details and
 * actions. The form only opens on « Modifier ».
 */
export default function OperationSummary({
  item,
  budget: b,
  today,
  busy,
  m,
  onEdit,
  onDuplicate,
  onDelete,
  onRule,
  onAlwaysClassify,
}: {
  item: Transaction;
  budget: Budget;
  today: string;
  busy: boolean;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRule: (target: { item: Rule } | { proposal: Omit<Rule, "id"> }) => void;
  /** « Oui, toujours »: remember this category for the name and sort the others. */
  onAlwaysClassify?: () => void;
}) {
  const account = b.accounts.find((a) => a.id === item.accountId)?.name;
  const day = parseDate(item.date).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(item.date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
  const bankLabel = bankLabelOf(item);
  const linked = b.rules.find((r) => r.id === item.ruleId);
  const proposal = linked ? null : transactionRecurrence(item, b, today);
  const suggestion = onAlwaysClassify ? classifySuggestion(b, item) : null;
  const [dismissed, setDismissed] = useState(() => (suggestion ? isDismissed(suggestion.key, item.category) : false));
  const verified = verifiedLabel(item);
  return (
    <div className="operation-summary">
      <div className="operation-summary-head">
        <MerchantIcon
          label={item.label}
          merchantId={item.merchantId}
          customIconUrl={item.customIconUrl}
          fallback={<CategoryIcon category={item.category} size={30} />}
        />
        <strong className="operation-summary-amount" data-income={item.amount > 0 || undefined}>
          {m(item.amount, true, true)}
        </strong>
        <p className="operation-summary-label">{item.label}</p>
        <p className="operation-summary-meta">
          {day.charAt(0).toUpperCase() + day.slice(1)}
          {account ? ` · ${account}` : ""}
        </p>
        {verified && (
          <span className="operation-verified">
            <Check size={15} strokeWidth={2.6} aria-hidden="true" />
            {verified}
          </span>
        )}
      </div>

      <button type="button" className="primary operation-summary-edit" disabled={busy} onClick={onEdit}>
        <Pencil size={16} aria-hidden="true" />
        Modifier
      </button>

      <div className="ios-plate">
        <div className="ios-row static">
          <span className="ios-label">Catégorie</span>
          <span className="ios-value">{item.category}</span>
        </div>
        {bankLabel && bankLabel !== item.label && (
          <div className="ios-row static">
            <span className="ios-label">Libellé de la banque</span>
            <span className="ios-value">
              <code>{bankLabel}</code>
            </span>
          </div>
        )}
        {item.note && (
          <div className="ios-row static">
            <span className="ios-label">Note</span>
            <span className="ios-value">{item.note}</span>
          </div>
        )}
        {linked && (
          <button type="button" className="ios-row" disabled={busy} onClick={() => onRule({ item: linked })}>
            <span className="ios-label">Récurrence</span>
            <span className="ios-value">{rhythmLabel(linked)}</span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      {suggestion && !dismissed && (
        <section className="classify-suggestion" aria-label="Toujours classer">
          <p className="classify-suggestion-title">
            Toujours classer « {suggestion.title} » en {item.category} ?
          </p>
          <p className="classify-suggestion-detail">
            {suggestion.others > 0
              ? `${suggestion.others === 1 ? "L’autre opération déjà là" : `Les ${suggestion.others} autres opérations déjà là`} et les prochaines iront dans ${item.category}.`
              : `Les prochaines iront directement dans ${item.category}.`}
          </p>
          <div className="classify-suggestion-actions">
            <button type="button" className="primary" disabled={busy} onClick={onAlwaysClassify}>
              Oui, toujours
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                dismiss(suggestion.key, item.category);
                setDismissed(true);
              }}
            >
              Juste celle-ci
            </button>
          </div>
        </section>
      )}

      <div className="ios-plate">
        <button type="button" className="ios-row ios-row-action" disabled={busy} onClick={onDuplicate}>
          <Copy size={18} aria-hidden="true" />
          <span className="ios-label">Dupliquer</span>
        </button>
        {proposal && (
          <button type="button" className="ios-row ios-row-action" disabled={busy} onClick={() => onRule({ proposal })}>
            <Repeat2 size={18} aria-hidden="true" />
            <span className="ios-label">Créer une récurrence</span>
          </button>
        )}
      </div>

      <BankLinkDetails transaction={item} />
      {item.ruleId && (
        <p className="field-hint">
          Une modification concerne uniquement cette échéance. La récurrence reste inchangée.
        </p>
      )}

      <div className="ios-plate">
        <button
          type="button"
          className="ios-row ios-row-danger"
          aria-label="Supprimer cette opération"
          disabled={busy}
          onClick={onDelete}
        >
          Supprimer l’opération
        </button>
      </div>
    </div>
  );
}

/** « Vérifiée sur le relevé »: the operation came from a bank statement, or a statement line was matched to it. */
function verifiedLabel(item: Transaction) {
  const link = item.bankLinks?.map((l) => l.date).sort()[0];
  if (link)
    return `Vérifiée sur le relevé du ${parseDate(link).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`;
  return item.importBatch ? "Vient de votre relevé bancaire" : null;
}

/** « Juste celle-ci » is remembered on this device for the name and category, so the question is not asked again. */
const DISMISSED = "pecule-classify-dismissed";
function isDismissed(key: string, category: string) {
  try {
    return (JSON.parse(localStorage.getItem(DISMISSED) ?? "[]") as string[]).includes(`${key}|${category}`);
  } catch {
    return false;
  }
}
function dismiss(key: string, category: string) {
  try {
    const list = (JSON.parse(localStorage.getItem(DISMISSED) ?? "[]") as string[]).filter(
      (k) => k !== `${key}|${category}`,
    );
    localStorage.setItem(DISMISSED, JSON.stringify([...list, `${key}|${category}`].slice(-100)));
  } catch {}
}
