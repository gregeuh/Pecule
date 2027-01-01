"use client";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { CalendarCheck, Check, CircleCheck, FileUp } from "lucide-react";
import { money, shiftDate, shortDate, type Budget } from "../lib/budget";
import { monthName, monthReview, type MonthReview } from "../lib/month-review";
import { pointAccounts, reminderSunday, statementsToImport, thingsToCheck } from "../lib/month-point";
import type { PriceChange } from "../lib/price-change";
import CategoryIcon from "./category-icon";
import { PriceCard } from "./month-assist";
import { usePriceLater } from "./price-later";

/** « Me le rappeler dimanche »: the card waits for that day on this device (`month|day`). */
const LATER_KEY = "pecule-point-later";
const listeners = new Set<() => void>();
/** Used alone when the browser refuses local storage. */
let laterHere = "";
const readLater = () => {
  try {
    return localStorage.getItem(LATER_KEY) ?? laterHere;
  } catch {
    return laterHere;
  }
};
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** « de décembre », « d’avril ». */
export const ofMonth = (month: string) => {
  const name = monthName(month);
  return /^[aeiouyéèêâôûh]/i.test(name) ? `d’${name}` : `de ${name}`;
};

/** Home card, once a month: the statement, what deserves a look and the month's review behind one button. */
export function MonthPointCard({
  budget,
  today,
  review,
  onStart,
}: {
  budget: Budget;
  today: string;
  review: MonthReview;
  onStart: () => void;
}) {
  const later = useSyncExternalStore(subscribe, readLater, () => "");
  const price = usePriceLater(today);
  const [month, day] = later.split("|");
  if (month === review.month && day > today) return null;
  const statements = statementsToImport(budget, review.month).length,
    { total } = thingsToCheck(budget, today, price.waits);
  const before = [
    ...(statements ? [`${statements > 1 ? `${statements} relevés` : "un relevé"} à importer`] : []),
    ...(total ? [`${total} chose${total > 1 ? "s" : ""} à vérifier`] : []),
  ];
  const sunday = reminderSunday(today);
  return (
    <section className="month-assist-card month-point-card" aria-labelledby="month-point-title">
      <div className="month-assist-heading">
        <span className="month-assist-icon" aria-hidden="true">
          <CalendarCheck size={19} />
        </span>
        <div>
          <h2 id="month-point-title">Votre point {ofMonth(review.month)}</h2>
          <p>
            {before.length ? `${upper(before.join(", "))}, puis le bilan.` : "Rien à vérifier : le bilan vous attend."}{" "}
            Une fois par mois suffit.
          </p>
        </div>
      </div>
      <div className="month-assist-actions">
        <button type="button" className="primary" onClick={onStart}>
          Commencer
        </button>
        <button
          type="button"
          className="month-assist-later"
          onClick={() => {
            const until = `${review.month}|${sunday ?? shiftDate(today, 31)}`;
            try {
              localStorage.setItem(LATER_KEY, until);
            } catch {
              laterHere = until;
            }
            listeners.forEach((notify) => notify());
          }}
        >
          {sunday ? "Me le rappeler dimanche" : "Pas ce mois-ci"}
        </button>
      </div>
    </section>
  );
}

const STEPS = ["Le relevé", "À vérifier", "Le bilan"];

/** « Point de décembre »: three steps, each of which can be passed; only the last one settles the month. */
export default function MonthPointSheet({
  budget: b,
  today,
  month,
  step,
  onStep,
  hidden,
  busy,
  checks,
  onImport,
  onPriceUpdate,
  onPriceDismiss,
  onFullReview,
  onDone,
}: {
  budget: Budget;
  today: string;
  month: string;
  step: 1 | 2 | 3;
  onStep: (step: 1 | 2 | 3) => void;
  hidden: boolean;
  busy: boolean;
  /** Recurrences in double, payments counted twice, missing from the statement. */
  checks: ReactNode;
  onImport: (accountId: string) => void;
  onPriceUpdate: (change: PriceChange) => void;
  onPriceDismiss: (change: PriceChange) => void;
  onFullReview: () => void;
  onDone: () => void;
}) {
  const price = usePriceLater(today);
  const [moved, setMoved] = useState(false);
  const go = (next: 1 | 2 | 3) => {
    setMoved(true);
    onStep(next);
  };
  const title = (text: ReactNode) => (
    // A new step takes the focus, so a screen reader starts from its title.
    <h3
      key={step}
      className="month-point-title"
      tabIndex={-1}
      ref={moved ? (node) => node?.focus({ preventScroll: true }) : null}
    >
      {text}
    </h3>
  );
  const progress = (
    <ol className="month-point-steps" aria-label={`Étape ${step} sur ${STEPS.length}`}>
      {STEPS.map((name, i) => (
        <li key={name} data-done={i < step || undefined} aria-current={i + 1 === step ? "step" : undefined}>
          <span className="sr-only">{name}</span>
        </li>
      ))}
    </ol>
  );
  const m = (cents: number, signed = false) => (hidden ? "•••• €" : money(cents, false, signed));

  if (step === 1) {
    const accounts = pointAccounts(b, month),
      waiting = accounts.filter((a) => !a.complete),
      ready = accounts.length > 0 && !waiting.length,
      byHand = !accounts.some((a) => a.until);
    return (
      <div className="month-point">
        {progress}
        {title(ready ? "Votre relevé est déjà là" : "Importez votre relevé")}
        <p className="month-point-intro">
          {ready
            ? `Pécule a déjà les opérations ${ofMonth(month)}.`
            : `Le fichier CSV de votre banque, pour le mois ${ofMonth(month)}. Pécule ajoute ce qui manque et reconnaît ce que vous avez déjà noté.`}
        </p>
        {accounts.length > 0 && (
          <ul className="month-point-box">
            {accounts.map(({ account, until, complete }) => (
              <li key={account.id}>
                <span>
                  <strong>{account.name}</strong>
                  <small>{until ? `Relevé jusqu’au ${shortDate(until)}` : "Aucun relevé importé"}</small>
                </span>
                {complete ? (
                  <Check size={20} aria-label="À jour" />
                ) : (
                  waiting.length > 1 && (
                    <button
                      type="button"
                      className="secondary"
                      disabled={busy}
                      aria-label={`Importer le relevé de ${account.name}`}
                      onClick={() => onImport(account.id)}
                    >
                      Importer
                    </button>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="month-point-actions">
          {waiting.length === 1 && (
            <button type="button" className="primary" disabled={busy} onClick={() => onImport(waiting[0].account.id)}>
              <FileUp size={18} aria-hidden="true" />
              Importer mon relevé
            </button>
          )}
          <button type="button" className={waiting.length === 1 ? "text-button" : "primary"} onClick={() => go(2)}>
            {!waiting.length ? "Continuer" : byHand ? "Passer, je note tout à la main" : "Continuer sans importer"}
          </button>
        </div>
      </div>
    );
  }

  if (step === 2) {
    const { prices, checks: count, total } = thingsToCheck(b, today, price.waits);
    return (
      <div className="month-point">
        {progress}
        {title(total ? `${total} chose${total > 1 ? "s" : ""} à vérifier` : "Tout est en ordre")}
        {!total && (
          <p className="month-point-clear">
            <CircleCheck size={22} aria-hidden="true" />
            Aucun doublon, aucun prix qui a changé.
          </p>
        )}
        {/* Kept mounted once empty: it says what was just corrected. */}
        {checks}
        {prices.map((c) => (
          <PriceCard
            key={c.key}
            change={c}
            busy={busy}
            onUpdate={() => onPriceUpdate(c)}
            onDismiss={() => onPriceDismiss(c)}
            onLater={() => price.wait(c.key)}
          />
        ))}
        {total > 0 && (
          <p className="month-point-intro">
            {count ? "Rien ne change sans votre accord." : "Tout le reste est en ordre."}
          </p>
        )}
        <div className="month-point-actions">
          <button type="button" className="primary" onClick={() => go(3)}>
            {total ? "Continuer vers le bilan" : "Voir le bilan"}
          </button>
          <button type="button" className="text-button" onClick={() => go(1)}>
            Revenir au relevé
          </button>
        </div>
      </div>
    );
  }

  const r = monthReview(b, month);
  const lines = [
    { label: "Dépensé", value: m(r.spent) },
    ...(r.comparable ? [{ label: `Par rapport à ${monthName(r.previousMonth)}`, value: m(r.difference, true) }] : []),
    ...(r.saved > 0 ? [{ label: "Mis de côté", value: m(r.saved) }] : []),
    { label: `Il restait ${r.leftLabel}`, value: m(r.left) },
  ];
  const top = r.categories.slice(0, 3);
  return (
    <div className="month-point">
      {progress}
      {title(r.title)}
      <p className="month-point-intro">{hidden ? "Montants masqués." : r.sentence}</p>
      <dl className="month-point-box">
        {lines.map((line) => (
          <div key={line.label}>
            <dt>{line.label}</dt>
            <dd>{line.value}</dd>
          </div>
        ))}
      </dl>
      {top.length > 0 && (
        <section aria-labelledby="month-point-top">
          <h4 id="month-point-top">Où c’est parti</h4>
          <ul className="month-point-box">
            {top.map((c) => (
              <li key={c.category}>
                <CategoryIcon category={c.category} />
                <span>
                  <strong>{c.category}</strong>
                </span>
                <b>{m(c.amount)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="month-point-actions">
        <button type="button" className="primary" disabled={busy} onClick={onDone}>
          <Check size={18} aria-hidden="true" />
          C’est fait pour {monthName(month)}
        </button>
        <button type="button" className="text-button" onClick={onFullReview}>
          Voir le bilan complet
        </button>
      </div>
    </div>
  );
}
