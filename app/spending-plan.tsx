"use client";
import InfoNote from "./info-note";
import { inputAmount } from "./download-file";
import AnimatedDetails from "./animated-details";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Home, Sparkles, ShieldCheck, ChevronLeft, ChevronRight, Check, LoaderCircle, ArrowRight } from "lucide-react";
import { spendingPlan, categoryGroup, groupNames, defaultGroups, type PlanGroup } from "../lib/spending-plan";
import { money, parseDate, dateISO, type Budget } from "../lib/budget";
import { parseAmount } from "../lib/csv";
const envelopes = [
  { group: "needs" as const, percent: 50, icon: Home, hint: "Logement, courses, santé, transport" },
  { group: "wants" as const, percent: 30, icon: Sparkles, hint: "Restaurants, sorties, abonnements" },
  {
    group: "savings" as const,
    percent: 20,
    icon: ShieldCheck,
    hint: "Livret, objectifs, dettes",
  },
];
type Props = {
  budget: Budget;
  today: string;
  month: string;
  setMonth: (s: string) => void;
  hidden: boolean;
  saving: boolean;
  onSave: (b: Budget, message: string) => Promise<boolean>;
  onOperations: () => void;
};
export default function SpendingPlan(p: Props) {
  const summary = useMemo(() => spendingPlan(p.budget, p.month, p.today), [p.budget, p.month, p.today]);
  const m = (cents: number) => (p.hidden ? "•••• €" : money(cents));
  function move(n: number) {
    const date = parseDate(p.month + "-01"),
      next = dateISO(new Date(date.getFullYear(), date.getMonth() + n, 1, 12)).slice(0, 7);
    if (next >= "2000-01" && next <= "2100-12") p.setMonth(next);
  }
  return (
    <div className="spending-plan">
      <div className="month-control">
        <button
          type="button"
          className="icon-button"
          disabled={p.month === "2000-01"}
          aria-label="Mois précédent du budget"
          onClick={() => move(-1)}
        >
          <ChevronLeft size={19} />
        </button>
        <strong>{parseDate(p.month + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</strong>
        <button
          type="button"
          className="icon-button"
          disabled={p.month === "2100-12"}
          aria-label="Mois suivant du budget"
          onClick={() => move(1)}
        >
          <ChevronRight size={19} />
        </button>
      </div>
      <section className="card plan-reference">
        <div className="plan-income">
          <span>{summary.manual ? "Revenu mensuel de référence" : "Revenus du mois"}</span>
          <strong>{m(summary.reference)}</strong>
        </div>
        {/* One bar shared 50 / 30 / 20; each part fills with what is already spent or set aside. */}
        <div className="plan-split" aria-hidden="true">
          {envelopes.map(({ group, percent }) => {
            const target = summary.targets[group],
              used = summary.actual.amounts[group];
            return (
              <span key={group} className={`plan-split-part plan-${group}`} style={{ flexGrow: percent }}>
                <span style={{ width: `${target ? Math.min(100, Math.max(0, (used / target) * 100)) : 0}%` }} />
              </span>
            );
          })}
        </div>
        <small>
          {summary.manual
            ? "Montant net défini dans votre répartition."
            : `${m(summary.actualIncome)} reçus + ${m(summary.plannedIncome)} attendus ce mois-ci. La barre est partagée en 50 / 30 / 20.`}
        </small>
      </section>
      {!summary.reference && (
        <div className="info-callout">
          <Home size={22} />
          <div>
            <strong>Définissez votre point de départ.</strong>
            <p>
              Ajoutez un revenu ou renseignez votre revenu net dans « Ajuster ma répartition ». Le solde de vos comptes
              n’est pas un revenu.
            </p>
          </div>
        </div>
      )}
      <div className="plan-envelopes">
        {envelopes.map(({ group, percent, icon: Icon, hint }) => {
          const actual = summary.actual.amounts[group],
            planned = summary.planned.amounts[group],
            target = summary.targets[group],
            remaining = target - actual - planned,
            progress = target ? Math.min(100, Math.max(0, (actual / target) * 100)) : 0;
          const over = group !== "savings" && remaining < 0;
          return (
            <section key={group} className={`plan-envelope plan-${group}`}>
              <div className="plan-envelope-row">
                <span className="plan-envelope-icon" aria-hidden="true">
                  <Icon size={17} strokeWidth={2.2} />
                </span>
                <span className="plan-envelope-name">
                  <h2>
                    {groupNames[group]} <span>· {percent} %</span>
                  </h2>
                  <small>{hint}</small>
                </span>
                <span className="plan-envelope-figures">
                  <strong>{m(actual)}</strong>
                  <small>sur {m(target)}</small>
                </span>
              </div>
              <div
                className="plan-meter"
                role="meter"
                aria-label={`${groupNames[group]} : part du repère atteinte`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                aria-valuetext={`${m(actual)} sur un repère de ${m(target)}`}
              >
                <span style={{ width: `${progress}%` }} />
              </div>
              {summary.reference > 0 && (
                <p className={`plan-status ${over ? "plan-over" : group === "savings" && actual < target ? "plan-todo" : ""}`}>
                  {group === "savings"
                    ? actual >= target
                      ? "Repère atteint pour ce mois."
                      : `${m(Math.max(0, target - actual))} à mettre de côté pour atteindre votre repère.`
                    : over
                      ? `${m(-remaining)} au-delà du repère, échéances à venir incluses.`
                      : `Encore ${m(remaining)} de marge, échéances à venir déduites.`}
                  {planned > 0 && group !== "savings" ? ` ${m(planned)} à venir.` : ""}
                </p>
              )}
            </section>
          );
        })}
      </div>
      {summary.actual.unassignedCount + summary.planned.unassignedCount > 0 && (
        <section className="card plan-unassigned">
          <div>
            <h2>Il reste des dépenses à répartir.</h2>
            <p>
              {summary.actual.unassignedCount + summary.planned.unassignedCount} opération(s) ·{" "}
              {m(summary.actual.amounts.unassigned)} enregistrés et {m(summary.planned.amounts.unassigned)} à venir.
              Attribuez leur catégorie à une enveloppe ci-dessous, ou corrigez les opérations.
            </p>
          </div>
          <button type="button" className="secondary" onClick={p.onOperations}>
            Voir les opérations <ArrowRight size={16} />
          </button>
        </section>
      )}
      <PlanSettings
        key={JSON.stringify(p.budget.settings.spendingPlan ?? null)}
        {...p}
        categories={summary.categories}
      />
      <section className="plan-explanation">
        <InfoNote title="Ce que cette vue compte">
          <p>
            Les montants enregistrés incluent les récurrences arrivées à échéance. Les paiements futurs restent dans « À
            venir ». Les virements entre comptes courants sont exclus ; les versements vers l’épargne comptent une seule
            fois, diminués des retraits. Une réserve d’objectif ou le solde initial d’un livret ne sont pas de l’épargne
            nouvellement mise de côté.
          </p>
          <p>
            Les crédits dans une catégorie de dépense diminuent son montant net. Les remboursements identifiés ne
            gonflent pas le revenu de référence. Vérifiez les opérations par rapport à votre banque.
          </p>
          <a
            href="https://files.consumerfinance.gov/f/documents/201606_cfpb_rules-to-live-by_my-spending-rule-to-live-by.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            La méthode 50/30/20 · source CFPB (en anglais)
          </a>
        </InfoNote>
      </section>
    </div>
  );
}
function PlanSettings({ budget, categories, saving, onSave }: Props & { categories: string[] }) {
  const [mode, setMode] = useState(budget.settings.spendingPlan?.monthlyIncome == null ? "auto" : "manual"),
    [error, setError] = useState("");
  const incomeRef = useRef<HTMLInputElement>(null),
    lock = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    setError("");
    const form = new FormData(event.currentTarget),
      monthlyIncome = mode === "manual" ? parseAmount(String(form.get("monthly-income"))) : null;
    if (mode === "manual" && (monthlyIncome === null || monthlyIncome < 0)) {
      setError("Indiquez un revenu mensuel net positif ou nul.");
      incomeRef.current?.focus();
      return;
    }
    const groups: Record<string, PlanGroup> = Object.assign(
      Object.create(null),
      budget.settings.spendingPlan?.groups ?? {},
    );
    for (const category of categories) {
      const group = String(form.get(`group:${category}`)) as PlanGroup;
      if (group === (Object.hasOwn(defaultGroups, category) ? defaultGroups[category] : "unassigned"))
        delete groups[category];
      else groups[category] = group;
    }
    if (Object.keys(groups).length > 100) {
      setError("Vous pouvez personnaliser jusqu’à 100 catégories.");
      return;
    }
    lock.current = true;
    try {
      if (
        !(await onSave(
          { ...budget, settings: { ...budget.settings, spendingPlan: { monthlyIncome, groups } } },
          "Votre répartition est enregistrée.",
        ))
      )
        setError("La répartition n’a pas pu être enregistrée. Vos choix restent dans ce formulaire.");
    } finally {
      lock.current = false;
    }
  }
  return (
    <AnimatedDetails className="card plan-settings">
      <summary>
        Ajuster ma répartition <ChevronRight size={18} />
      </summary>
      <p>
        Vous gardez la main sur le revenu de référence et sur la place de chaque catégorie. Ces choix s’appliquent à
        votre budget sur tous vos appareils.
      </p>
      <form onSubmit={submit} noValidate>
        <fieldset className="plan-fields" disabled={saving}>
          <label className="field">
            <span>Base de calcul</span>
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setError("");
              }}
            >
              <option value="auto">Revenus enregistrés et prévus du mois</option>
              <option value="manual">Mon revenu mensuel net habituel</option>
            </select>
          </label>
          {mode === "manual" && (
            <label className="field">
              <span>Revenu mensuel net</span>
              <span className="amount-input">
                <input
                  ref={incomeRef}
                  name="monthly-income"
                  inputMode="decimal"
                  required
                  maxLength={20}
                  aria-invalid={!!error}
                  aria-describedby={error ? "plan-income-error" : undefined}
                  defaultValue={
                    budget.settings.spendingPlan?.monthlyIncome == null
                      ? ""
                      : inputAmount(budget.settings.spendingPlan.monthlyIncome)
                  }
                  placeholder="0,00"
                />
                <span>€</span>
              </span>
            </label>
          )}
          <h3>Chaque catégorie à sa place</h3>
          <div className="plan-category-grid">
            {categories.map((category) => (
              <label className="field" key={category}>
                <span>{category}</span>
                <select name={`group:${category}`} defaultValue={categoryGroup(category, budget)}>
                  {Object.entries(groupNames).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className="form-error" role="alert" id="plan-income-error">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={saving}>
          {saving ? <LoaderCircle size={17} className="spin" /> : <Check size={17} />}Enregistrer ma répartition
        </button>
      </form>
    </AnimatedDetails>
  );
}
