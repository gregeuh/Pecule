"use client";
import { useRef, useState } from "react";
import { Plus, ArrowLeft, ArrowRight, Check, LoaderCircle } from "lucide-react";
import {
  emptyBudget,
  colors,
  todayISO,
  money,
  overview,
  type Budget,
  type Account,
  type Rule,
  type Goal,
} from "../lib/budget";
import { parseAmount } from "../lib/csv";
import { ValidatedForm, FormField } from "./validated-form";
const steps = ["Vos comptes", "Votre salaire", "Vos charges", "Votre épargne", "Récapitulatif"];
/** One question per step, said by Pécule (the « onboarding façon Duolingo » of the video). */
const questions = [
  "Bonjour ! Combien avez-vous sur vos comptes, là, aujourd’hui ?",
  "Quand tombe votre paie, et combien touchez-vous ?",
  "Quelles charges reviennent chaque mois ?",
  "Vous mettez de côté pour un projet ?",
  "C’est prêt ! Voici votre point de départ.",
];
const id = () => crypto.randomUUID();
export default function BudgetSetup({
  name,
  onSave,
  onDone,
}: {
  name: string;
  onSave: (b: Budget, message: string, real: boolean) => Promise<boolean>;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0),
    [budget, setBudget] = useState(() => emptyBudget(name)),
    [count, setCount] = useState(1),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [timing, setTiming] = useState<Rule["timing"]>("last-business-day");
  const lock = useRef(false),
    today = todayISO();
  const reset = (next: number) => {
    setError("");
    setStep(next);
    setCount(
      next === 0
        ? Math.max(1, budget.accounts.length)
        : next === 2
          ? Math.max(1, budget.rules.filter((r) => r.amount < 0).length)
          : next === 3
            ? Math.max(1, budget.goals.length)
            : 1,
    );
  };
  async function submit(form: HTMLFormElement) {
    const data = new FormData(form),
      v = (key: string) => String(data.get(key) ?? "").trim(),
      amount = (key: string) => parseAmount(v(key));
    let next = structuredClone(budget);
    setError("");
    if (step === 0) {
      const accounts: Account[] = [];
      for (let i = 0; i < count; i++) {
        const balance = amount(`balance:${i}`);
        if (balance === null) {
          setError("Indiquez un solde valide pour chaque compte.");
          return;
        }
        accounts.push({
          id: budget.accounts[i]?.id ?? id(),
          name: v(`account:${i}`),
          bank: v(`bank:${i}`),
          type: v(`type:${i}`) as Account["type"],
          openingBalance: balance,
          openingDate: today,
          color: colors[i % colors.length],
        });
      }
      next = { ...next, name: v("name"), accounts };
    }
    if (step === 1) {
      const salary = amount("salary");
      if (salary === null || salary <= 0) {
        setError("Indiquez un salaire net positif, ou choisissez « Passer cette étape ».");
        return;
      }
      const rule: Rule = {
        id: id(),
        label: "Mon salaire",
        amount: salary,
        accountId: v("account"),
        category: "Salaire",
        startDate: v("date"),
        endDate: "",
        frequency: "monthly",
        timing: v("timing") as Rule["timing"],
        day: Number(v("day")),
        active: true,
        holidays: "FR",
        excludedDates: [],
      };
      next.rules = [...next.rules.filter((r) => r.amount < 0), rule];
    }
    if (step === 2) {
      const rules: Rule[] = [];
      for (let i = 0; i < count; i++) {
        const label = v(`label:${i}`);
        if (!label) continue;
        const n = amount(`amount:${i}`);
        if (n === null || n <= 0) {
          setError("Indiquez un montant positif pour chaque charge.");
          return;
        }
        rules.push({
          id: id(),
          label,
          amount: -n,
          accountId: v(`account:${i}`),
          category: v(`category:${i}`),
          startDate: v(`date:${i}`),
          endDate: "",
          frequency: "monthly",
          timing: "date",
          day: Number(v(`day:${i}`)),
          active: true,
          holidays: "FR",
          excludedDates: [],
        });
      }
      next.rules = [...next.rules.filter((r) => r.amount > 0), ...rules];
    }
    if (step === 3) {
      const goals: Goal[] = [];
      for (let i = 0; i < count; i++) {
        const name = v(`goal:${i}`);
        if (!name) continue;
        const target = amount(`target:${i}`),
          monthly = amount(`monthly:${i}`),
          saved = amount(`saved:${i}`);
        if (target === null || target <= 0 || monthly === null || monthly < 0 || saved === null || saved < 0) {
          setError("Vérifiez les montants de vos objectifs.");
          return;
        }
        goals.push({
          id: id(),
          name,
          target,
          monthly,
          saved,
          color: colors[(i + 2) % colors.length],
          icon: "sparkles",
          deadline: "",
        });
      }
      next.goals = goals;
    }
    if (step < 4) {
      setBudget(next);
      reset(step + 1);
      return;
    }
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (await onSave(next, "Votre budget est prêt. Bienvenue dans Pécule !", true)) onDone();
      else setError("L’enregistrement a échoué. Vos choix sont conservés : réessayez.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const current = budget.accounts.filter((a) => a.type !== "savings"),
    summary = overview(budget, today);
  return (
    <div className="budget-setup">
      <div
        className="setup-progress"
        role="progressbar"
        aria-label="Création de votre budget"
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={step + 1}
        aria-valuetext={`Étape ${step + 1} sur ${steps.length} : ${steps[step]}`}
      >
        <span style={{ width: `${((step + 1) / steps.length) * 100}%` }} data-done={step === 4 || undefined} />
      </div>
      <h3 className="sr-only">{steps[step]}</h3>
      <div className="setup-coach" key={`coach-${step}`}>
        <span className="setup-coach-face" aria-hidden="true">
          p.
        </span>
        <p>{questions[step]}</p>
      </div>
      <ValidatedForm
        key={step}
        onSubmit={(e) => {
          e.preventDefault();
          void submit(e.currentTarget);
        }}
      >
        {step === 0 && (
          <>
            <p className="form-intro">
              Indiquez les soldes affichés par votre banque aujourd’hui. N’ajoutez pas une seconde fois les opérations
              déjà incluses dans ces montants.
            </p>
            <FormField label="Votre prénom">
              <input name="name" defaultValue={budget.name} maxLength={60} required autoComplete="given-name" />
            </FormField>
            {Array.from({ length: count }, (_, i) => (
              <fieldset className="setup-section" key={i}>
                <legend>Compte {i + 1}</legend>
                <FormField label="Nom du compte">
                  <input
                    name={`account:${i}`}
                    required
                    maxLength={120}
                    defaultValue={budget.accounts[i]?.name ?? (i === 0 ? "Mon compte courant" : "")}
                  />
                </FormField>
                <FormField label="Banque (facultatif)">
                  <input name={`bank:${i}`} maxLength={120} defaultValue={budget.accounts[i]?.bank} />
                </FormField>
                <div className="form-grid">
                  <FormField label="Type de compte">
                    <select name={`type:${i}`} defaultValue={budget.accounts[i]?.type ?? "current"}>
                      <option value="current">Compte courant</option>
                      <option value="savings">Épargne</option>
                      <option value="cash">Espèces</option>
                    </select>
                  </FormField>
                  <FormField label="Solde aujourd’hui (€)">
                    <input
                      type="number"
                      step="0.01"
                      min="-1000000000"
                      max="1000000000"
                      name={`balance:${i}`}
                      required
                      defaultValue={(budget.accounts[i]?.openingBalance ?? 0) / 100}
                    />
                  </FormField>
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              className="text-button"
              onClick={(e) => {
                const form = e.currentTarget.form!;
                const data = new FormData(form);
                const accounts = Array.from({ length: count }, (_, i) => ({
                  id: budget.accounts[i]?.id ?? id(),
                  name: String(data.get(`account:${i}`) ?? ""),
                  bank: String(data.get(`bank:${i}`) ?? ""),
                  type: String(data.get(`type:${i}`)) as Account["type"],
                  openingBalance: parseAmount(String(data.get(`balance:${i}`))) ?? 0,
                  openingDate: today,
                  color: colors[i % colors.length],
                }));
                setBudget({ ...budget, name: String(data.get("name") ?? ""), accounts });
                setCount(count + 1);
              }}
              disabled={count >= 50}
            >
              <Plus size={16} />
              Ajouter un compte
            </button>
          </>
        )}
        {step === 1 && (
          <>
            <p className="form-intro">
              Votre prochaine paie sert de repère au disponible. Elle n’est pas ajoutée à votre argent avant sa date
              prévue.
            </p>
            {!current.length ? (
              <p className="info-callout">
                Ajoutez un compte courant à l’étape précédente pour enregistrer votre salaire.
              </p>
            ) : (
              <>
                <FormField label="Salaire mensuel net (€)">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="1000000000"
                    name="salary"
                    required
                    defaultValue={
                      budget.rules.find((r) => r.category === "Salaire")?.amount
                        ? budget.rules.find((r) => r.category === "Salaire")!.amount / 100
                        : undefined
                    }
                  />
                </FormField>
                <FormField label="Compte de réception">
                  <select name="account">
                    {current.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Prochaine paie">
                  <input
                    type="date"
                    name="date"
                    required
                    min={today}
                    max="2100-12-31"
                    defaultValue={budget.rules.find((r) => r.category === "Salaire")?.startDate ?? today}
                  />
                </FormField>
                <input type="hidden" name="timing" value={timing} />
                <div className="setup-choices" role="group" aria-label="Date habituelle">
                  {(
                    [
                      ["last-business-day", "À la fin du mois", "le dernier jour ouvré"],
                      ["date", "Toujours le même jour", "je choisis le jour"],
                    ] as const
                  ).map(([value, label, hint]) => (
                    <button type="button" key={value} aria-pressed={timing === value} onClick={() => setTiming(value)}>
                      <span>{label}</span>
                      <small>{hint}</small>
                    </button>
                  ))}
                </div>
                {timing === "date" ? (
                  <FormField label="Jour du mois">
                    <input type="number" name="day" min="1" max="31" required defaultValue={28} />
                  </FormField>
                ) : (
                  <input type="hidden" name="day" value="28" />
                )}
              </>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <p className="form-intro">
              Ajoutez les charges qui reviennent chaque mois. Leur prochaine date doit correspondre à une échéance
              encore à payer.
            </p>
            {Array.from({ length: count }, (_, i) => (
              <fieldset className="setup-section" key={i}>
                <legend>Charge {i + 1}</legend>
                <FormField label="Libellé">
                  <input
                    name={`label:${i}`}
                    maxLength={120}
                    placeholder="Loyer, assurance, abonnement…"
                    defaultValue={budget.rules.filter((r) => r.amount < 0)[i]?.label}
                  />
                </FormField>
                <div className="form-grid">
                  <FormField label="Montant mensuel (€)">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max="1000000000"
                      name={`amount:${i}`}
                      defaultValue={
                        Math.abs(budget.rules.filter((r) => r.amount < 0)[i]?.amount ?? 0) / 100 || undefined
                      }
                    />
                  </FormField>
                  <FormField label="Jour du mois">
                    <input type="number" min="1" max="31" name={`day:${i}`} defaultValue={1} />
                  </FormField>
                </div>
                <FormField label="Prochaine échéance">
                  <input type="date" name={`date:${i}`} min={today} max="2100-12-31" defaultValue={today} />
                </FormField>
                <FormField label="Compte">
                  <select name={`account:${i}`}>
                    {budget.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Catégorie">
                  <select name={`category:${i}`}>
                    <option>Logement</option>
                    <option>Abonnements</option>
                    <option>Télécommunications</option>
                    <option>Énergie</option>
                    <option>Assurances</option>
                    <option>Dettes</option>
                    <option>Autres</option>
                  </select>
                </FormField>
              </fieldset>
            ))}
            <button type="button" className="text-button" onClick={() => setCount(count + 1)} disabled={count >= 50}>
              <Plus size={16} />
              Ajouter une charge
            </button>
          </>
        )}
        {step === 3 && (
          <>
            <p className="form-intro">
              Les objectifs suivent vos projets. Une réserve mensuelle réduit votre disponible, sans réaliser de
              virement bancaire.
            </p>
            {Array.from({ length: count }, (_, i) => (
              <fieldset className="setup-section" key={i}>
                <legend>Objectif {i + 1}</legend>
                <FormField label="Votre projet">
                  <input
                    name={`goal:${i}`}
                    maxLength={120}
                    placeholder="Voyage, sécurité, achat…"
                    defaultValue={budget.goals[i]?.name}
                  />
                </FormField>
                <FormField label="Montant à atteindre (€)">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="1000000000"
                    name={`target:${i}`}
                    defaultValue={budget.goals[i]?.target ? budget.goals[i].target / 100 : undefined}
                  />
                </FormField>
                <div className="form-grid">
                  <FormField label="Déjà mis de côté (€)">
                    <input
                      type="number"
                      min="0"
                      max="1000000000"
                      step="0.01"
                      name={`saved:${i}`}
                      defaultValue={(budget.goals[i]?.saved ?? 0) / 100}
                    />
                  </FormField>
                  <FormField label="Réserve mensuelle (€)">
                    <input
                      type="number"
                      min="0"
                      max="1000000000"
                      step="0.01"
                      name={`monthly:${i}`}
                      defaultValue={(budget.goals[i]?.monthly ?? 0) / 100}
                    />
                  </FormField>
                </div>
              </fieldset>
            ))}
            <button type="button" className="text-button" onClick={() => setCount(count + 1)} disabled={count >= 50}>
              <Plus size={16} />
              Ajouter un objectif
            </button>
          </>
        )}
        {step === 4 && (
          <div className="calculation-detail">
            <div className="setup-reward" role="status">
              <span>Disponible estimé aujourd’hui</span>
              <strong>{money(summary.available)}</strong>
              <small>Vous pourrez tout ajuster dans votre espace.</small>
            </div>
            <div>
              <span>Vos comptes</span>
              <strong>{budget.accounts.length}</strong>
            </div>
            <div>
              <span>Sur les comptes courants</span>
              <strong>{money(summary.total)}</strong>
            </div>
            <div>
              <span>Récurrences</span>
              <strong>{budget.rules.length}</strong>
            </div>
            <div>
              <span>Objectifs d’épargne</span>
              <strong>{budget.goals.length}</strong>
            </div>
            <p className="field-hint">Ce montant dépend des soldes et échéances que vous venez d’indiquer.</p>
          </div>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          {step > 0 && (
            <button type="button" className="secondary" disabled={busy} onClick={() => reset(step - 1)}>
              <ArrowLeft size={16} />
              Retour
            </button>
          )}
          {step > 0 && step < 4 && (
            <button type="button" className="text-button" onClick={() => reset(step + 1)}>
              Passer cette étape
            </button>
          )}
          <button type="submit" className="primary" disabled={busy || (step === 1 && !current.length)}>
            {busy ? (
              <LoaderCircle size={17} className="spin" />
            ) : step === 4 ? (
              <Check size={17} />
            ) : (
              <ArrowRight size={17} />
            )}{" "}
            {step === 4 ? "Créer mon espace personnel" : "Continuer"}
          </button>
        </div>
      </ValidatedForm>
    </div>
  );
}
