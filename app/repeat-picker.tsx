"use client";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Repeat2 } from "lucide-react";
import { longDate, parseDate, type Rule } from "../lib/budget";
import { MAX_INTERVAL, intervalOf, nextAfter, rhythmLabel, type Rhythm } from "../lib/rhythm";

const presets: { value: string; rhythm?: Rhythm }[] = [
  { value: "weekly:1", rhythm: { frequency: "weekly" } },
  { value: "weekly:4", rhythm: { frequency: "weekly", interval: 4 } },
  { value: "monthly:1", rhythm: { frequency: "monthly" } },
  { value: "monthly:3", rhythm: { frequency: "monthly", interval: 3 } },
  { value: "yearly:1", rhythm: { frequency: "yearly" } },
];
const units: { value: Rule["frequency"]; one: string; many: string }[] = [
  { value: "weekly", one: "semaine", many: "semaines" },
  { value: "monthly", one: "mois", many: "mois" },
  { value: "yearly", one: "an", many: "ans" },
];

/** The rhythm chosen in a form holding a RepeatPicker; null for « Non ». */
export function repeatFromForm(form: FormData): Rhythm | null {
  const choice = String(form.get("repeat") ?? "none");
  if (choice === "none") return null;
  if (choice === "custom") {
    const frequency = String(form.get("repeatUnit") ?? "monthly") as Rule["frequency"];
    const n = Number(form.get("repeatCount"));
    return {
      frequency: units.some((u) => u.value === frequency) ? frequency : "monthly",
      interval: intervalOf({ frequency, interval: Number.isFinite(n) ? n : 1 }),
    };
  }
  const [frequency, n] = choice.split(":");
  return { frequency: frequency as Rule["frequency"], interval: intervalOf({ frequency: "monthly", interval: +n }) };
}

/** « 4 janvier », or « 7 décembre 2027 » in another year. */
export const whenNext = (date: string, today: string) =>
  date.slice(0, 4) === today.slice(0, 4) || date.slice(0, 7) <= `${+today.slice(0, 4) + 1}-02`
    ? longDate(date)
    : `${longDate(date)} ${date.slice(0, 4)}`;

/** « le lundi », « le 7 », « le 7 décembre »: the day a rhythm keeps from its first date. */
function dayPart(r: Rhythm, date: string) {
  const d = parseDate(date);
  if (r.frequency === "weekly") return `le ${d.toLocaleDateString("fr-FR", { weekday: "long" })}`;
  if (r.frequency === "yearly") return `le ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;
  return `le ${d.getDate()}`;
}

/**
 * « Répéter »: ready-made rhythms (every week, every 4 weeks, every month, every 3 months, every year) and « Autre… »
 * for every N weeks, months or years. Plain radios and fields, so drafts keep the choice.
 */
export default function RepeatPicker({
  initial,
  allowNone = false,
  today,
  legend = "Répéter",
  disabled,
}: {
  initial?: Rhythm;
  /** Offers « Non » first and selects it: an operation is recorded once unless asked. */
  allowNone?: boolean;
  /** With a date field named `date` in the form, shows when the next payment comes. */
  today?: string;
  legend?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLFieldSetElement>(null);
  const initialValue = !initial
    ? allowNone
      ? "none"
      : "monthly:1"
    : (presets.find((p) => p.rhythm!.frequency === initial.frequency && intervalOf(p.rhythm!) === intervalOf(initial))
        ?.value ?? "custom");
  const [view, setView] = useState({
    choice: initialValue,
    unit: initial?.frequency ?? "monthly",
    count: initialValue === "custom" ? intervalOf(initial!) : 2,
    date: "",
  });
  useEffect(() => {
    const form = ref.current?.form ?? ref.current?.closest("form");
    if (!form) return;
    const read = () => {
      const f = new FormData(form);
      setView({
        choice: String(f.get("repeat") ?? "none"),
        unit: String(f.get("repeatUnit") ?? "monthly") as Rule["frequency"],
        count: Math.min(MAX_INTERVAL, Math.max(1, Number(f.get("repeatCount")) || 1)),
        date: String(f.get("date") ?? ""),
      });
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    // A restored draft sets values without events.
    const late = setTimeout(read, 0);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
      clearTimeout(late);
    };
  }, []);
  const rhythm =
    view.choice === "none"
      ? null
      : view.choice === "custom"
        ? { frequency: view.unit, interval: view.count }
        : presets.find((p) => p.value === view.choice)?.rhythm;
  const next = rhythm && today && view.date ? nextAfter(view.date, rhythm, today) : "";
  const setCount = (n: number) => {
    const input = ref.current?.querySelector<HTMLInputElement>('input[name="repeatCount"]');
    if (!input) return;
    input.value = String(Math.min(MAX_INTERVAL, Math.max(1, n)));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const options = [
    ...(allowNone ? [{ value: "none", label: "Non" }] : []),
    ...presets.map((p) => ({ value: p.value, label: rhythmLabel(p.rhythm!) })),
    { value: "custom", label: "Autre…" },
  ];
  return (
    <fieldset className="repeat-picker" ref={ref} disabled={disabled}>
      <legend>
        <Repeat2 size={16} aria-hidden="true" />
        {legend}
      </legend>
      <div className="repeat-choices">
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name="repeat" value={o.value} defaultChecked={o.value === initialValue} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      <div className="repeat-custom" hidden={view.choice !== "custom"}>
        <span>{view.unit === "weekly" ? "Toutes les" : "Tous les"}</span>
        <button
          type="button"
          aria-label="Un de moins"
          onClick={() => setCount(view.count - 1)}
          disabled={view.count <= 1}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <input
          name="repeatCount"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_INTERVAL}
          defaultValue={view.count}
          aria-label="Intervalle"
        />
        <button
          type="button"
          aria-label="Un de plus"
          onClick={() => setCount(view.count + 1)}
          disabled={view.count >= MAX_INTERVAL}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
        <span className="repeat-units" role="radiogroup" aria-label="Unité">
          {units.map((u) => (
            <label key={u.value}>
              <input type="radio" name="repeatUnit" value={u.value} defaultChecked={u.value === view.unit} />
              <span>{view.count > 1 ? u.many : u.one}</span>
            </label>
          ))}
        </span>
      </div>
      {rhythm && next && (
        <p className="repeat-next" aria-live="polite">
          <strong>
            {rhythmLabel(rhythm)}, {dayPart(rhythm, view.date)}
          </strong>
          <span>
            Prochaine le {whenNext(next, today!)}. Pécule l’ajoute tout seul à vos prévisions, comme vos autres
            récurrences.
          </span>
        </p>
      )}
    </fieldset>
  );
}
