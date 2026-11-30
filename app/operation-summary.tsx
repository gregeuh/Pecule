"use client";
import { ChevronRight, Copy, Pencil, Repeat2 } from "lucide-react";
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
            <span className="ios-value">{linked.label}</span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        )}
      </div>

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
        <p className="field-hint">Une modification concerne uniquement cette échéance. La récurrence reste inchangée.</p>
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
