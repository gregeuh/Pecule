"use client";
import { money } from "../lib/budget";
import type { Favorite } from "../lib/capture";
import CategoryIcon from "./category-icon";
import { MerchantIcon } from "./merchant-fields";

export function HabitIcon({ habit, size }: { habit: Favorite; size: number }) {
  return (
    <MerchantIcon
      label={habit.label}
      merchantId={habit.merchantId}
      customIconUrl={habit.customIconUrl}
      fallback={<CategoryIcon category={habit.category} size={size} />}
    />
  );
}
/** « Vos habitudes »: one tap, then the amount. Each keeps its account, category and logo. */
export default function QuickHabits({
  habits,
  hidden,
  saving,
  onUse,
}: {
  habits: Favorite[];
  hidden: boolean;
  saving: boolean;
  onUse: (habit: Favorite, context: { accountId: string; date: string }) => void;
}) {
  return (
    <section className="quick-habits" aria-labelledby="quick-habits-title">
      <h3 id="quick-habits-title">Vos habitudes</h3>
      <div>
        {habits.map((h) => (
          <button
            type="button"
            key={h.id}
            disabled={saving}
            onClick={(event) => {
              const values = new FormData(event.currentTarget.form ?? undefined);
              onUse(h, { accountId: String(values.get("account") ?? ""), date: String(values.get("date") ?? "") });
            }}
          >
            <HabitIcon habit={h} size={20} />
            <span>
              <strong>{h.label}</strong>
              <span>{h.amount === undefined ? "montant libre" : hidden ? "•••• €" : money(h.amount)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
