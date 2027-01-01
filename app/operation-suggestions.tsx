"use client";
import { captureSuggestions } from "../lib/capture-suggestions";
import { money, type Budget } from "../lib/budget";
import type { Favorite } from "../lib/capture";
import { MerchantIcon } from "./merchant-fields";
import CategoryIcon from "./category-icon";
export default function OperationSuggestions({
  budget,
  today,
  hidden,
  saving,
  accountId,
  direction,
  onUse,
}: {
  budget: Budget;
  today: string;
  hidden: boolean;
  saving: boolean;
  accountId?: string;
  direction?: string;
  onUse: (favorite: Favorite) => void;
}) {
  const suggestions = captureSuggestions(budget, today, { accountId, direction });
  return (
    <section className="operation-suggestions" aria-label="Suggestions d’opérations" hidden={!suggestions.length}>
      <div className="suggestion-heading">
        <h3>Vos habitudes</h3>
        <span>À vérifier avant d’enregistrer</span>
      </div>
      <div className="suggestion-list">
        {suggestions.map(({ favorite: f, count }) => (
          <button type="button" key={f.id} disabled={saving} onClick={() => onUse(f)}>
            <MerchantIcon
              label={f.label}
              merchantId={f.merchantId}
              customIconUrl={f.customIconUrl}
              fallback={<CategoryIcon category={f.category} size={16} />}
            />
            <span>
              <strong>{f.label}</strong>
              <small>
                {budget.accounts.find((a) => a.id === f.accountId)?.name} · {count} saisie{count > 1 ? "s" : ""}
              </small>
            </span>
            <b>{hidden ? "•••• €" : money(f.amount!)}</b>
          </button>
        ))}
      </div>
    </section>
  );
}
