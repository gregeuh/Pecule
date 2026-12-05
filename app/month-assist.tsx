"use client";
import { useId, useState, useSyncExternalStore } from "react";
import FoldButton from "./fold-button";
import { useCollapsed } from "./use-collapsed";
import { AlertTriangle, ArrowUp, CalendarClock, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import { money, shiftDate, shortDate, type Budget, type Transaction } from "../lib/budget";
import { paydaySalary, paydaySavings, tightPeriod, type PaydayPlan } from "../lib/month-assist";
import { bridgeOutstanding, savingsBridge, type SavingsBridge } from "../lib/savings-bridge";
import { monthName, reviewToOffer, type MonthReview } from "../lib/month-review";
import { priceChanges, type PriceChange } from "../lib/price-change";

export type BridgeOwed = NonNullable<ReturnType<typeof bridgeOutstanding>>;

type Tight = NonNullable<ReturnType<typeof tightPeriod>>;

const LATER_KEY = "pecule-payday-later";
/** « Plus tard » on the month's review: remembered for that month only. */
const REVIEW_LATER_KEY = "pecule-review-later";
const readReviewLater = () => {
  try {
    return localStorage.getItem(REVIEW_LATER_KEY) ?? "";
  } catch {
    return "";
  }
};
const readLater = () => {
  try {
    return localStorage.getItem(LATER_KEY) ?? "";
  } catch {
    return "";
  }
};

/** « Plus tard » on a price change: hidden for a week, per change, on this device. */
const PRICE_LATER_KEY = "pecule-price-later";
const readPriceLater = () => {
  try {
    return localStorage.getItem(PRICE_LATER_KEY) ?? "{}";
  } catch {
    return "{}";
  }
};
const parsePriceLater = (raw: string): Record<string, string> => {
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
};

const subscribeNothing = () => () => {};

/** Home helpers: savings on payday, and the planned expenses that can wait when the end of the period is tight. */
export default function MonthAssist({
  budget,
  today,
  hidden,
  busy,
  onPaydaySavings,
  onPostpone,
  onBridge,
  onReview,
  onPriceUpdate,
  onPriceDismiss,
}: {
  budget: Budget;
  today: string;
  hidden: boolean;
  busy: boolean;
  onPaydaySavings: (plan: PaydayPlan | null, owed: BridgeOwed | null) => void;
  onPostpone: (item: Transaction, date: string) => void;
  /** Opens « Combler le mois » (a top-up from savings). */
  onBridge: () => void;
  /** Opens the review of a finished month. */
  onReview: (month: string) => void;
  /** « Mettre à jour la récurrence » with the new price. */
  onPriceUpdate: (change: PriceChange) => void;
  /** « Ce n’est pas le même prélèvement »: never shown again for that payment. */
  onPriceDismiss: (change: PriceChange) => void;
}) {
  const stored = useSyncExternalStore(subscribeNothing, readLater, () => "");
  const [dismissed, setLater] = useState("");
  const [postpone, setPostpone] = useState(false);
  const later = dismissed || stored;
  const storedReview = useSyncExternalStore(subscribeNothing, readReviewLater, () => "");
  const [reviewLater, setReviewLater] = useState("");
  const storedPrice = useSyncExternalStore(subscribeNothing, readPriceLater, () => "{}");
  const [priceLater, setPriceLater] = useState<Record<string, string> | null>(null);
  if (hidden) return null;
  const plan = paydaySavings(budget, today);
  const salary = plan?.salary ?? paydaySalary(budget, today);
  const owed = salary ? bridgeOutstanding(budget, today) : null;
  const tight = tightPeriod(budget, today);
  const bridge = savingsBridge(budget, today);
  const showPayday = salary && (plan || owed) && later !== salary.id;
  const showTight = tight && (!bridge || postpone);
  const offer = reviewToOffer(budget, today);
  const review = offer && (reviewLater || storedReview) !== offer.month ? offer : null;
  const laterUntil = priceLater ?? parsePriceLater(storedPrice);
  const price = priceChanges(budget, today).find((c) => !(laterUntil[c.key] >= today));
  if (!showPayday && !tight && !bridge && !review && !price) return null;
  return (
    <div className="month-assist">
      {price && (
        <PriceCard
          change={price}
          busy={busy}
          onUpdate={() => onPriceUpdate(price)}
          onDismiss={() => onPriceDismiss(price)}
          onLater={() => {
            // Kept for a week; expired entries are dropped so the list stays small.
            const next = Object.fromEntries(Object.entries(laterUntil).filter(([, until]) => until >= today));
            next[price.key] = shiftDate(today, 7);
            setPriceLater(next);
            try {
              localStorage.setItem(PRICE_LATER_KEY, JSON.stringify(next));
            } catch {}
          }}
        />
      )}
      {review && (
        <ReviewCard
          review={review}
          onOpen={() => onReview(review.month)}
          onLater={() => {
            setReviewLater(review.month);
            try {
              localStorage.setItem(REVIEW_LATER_KEY, review.month);
            } catch {}
          }}
        />
      )}
      {bridge && (
        <BridgeCard
          bridge={bridge}
          busy={busy}
          onBridge={onBridge}
          onPostpone={tight && !postpone ? () => setPostpone(true) : undefined}
        />
      )}
      {showPayday && (
        <PaydayCard
          salaryId={salary.id}
          owed={owed}
          plan={plan}
          busy={busy}
          onPaydaySavings={onPaydaySavings}
          onLater={() => {
            setLater(salary.id);
            try {
              localStorage.setItem(LATER_KEY, salary.id);
            } catch {}
          }}
        />
      )}
      {showTight && <TightCard tight={tight} busy={busy} onPostpone={onPostpone} />}
    </div>
  );
}

function PaydayCard({
  salaryId,
  plan,
  owed,
  busy,
  onPaydaySavings,
  onLater,
}: {
  salaryId: string;
  plan: PaydayPlan | null;
  owed: BridgeOwed | null;
  busy: boolean;
  onPaydaySavings: (plan: PaydayPlan | null, owed: BridgeOwed | null) => void;
  onLater: () => void;
}) {
  const body = useId();
  const title = "Votre paie est arrivée";
  const [collapsed, toggle] = useCollapsed("payday", salaryId);
  const total = (plan?.total ?? 0) + (owed?.amount ?? 0);
  return (
    <section className="month-assist-card" data-collapsed={collapsed || undefined} aria-labelledby="payday-title">
      <div className="month-assist-heading">
        <span className="month-assist-icon" aria-hidden="true">
          <PiggyBank size={19} />
        </span>
        <div>
          <h2 id="payday-title">{title}</h2>
          <p>
            {collapsed
              ? `Mettre ${money(total)} de côté ?`
              : owed
                ? `Vous aviez sorti ${money(owed.amount)} du ${owed.source.name}. Les remettre maintenant ?`
                : "Mettre de côté ce que vous aviez prévu pour vos objectifs ?"}
          </p>
        </div>
        <FoldButton collapsed={collapsed} title={title} controls={body} onToggle={toggle} />
      </div>
      <div id={body} hidden={collapsed} className="month-assist-body">
        <ul>
          {owed && (
            <li>
              <span>Remettre sur le {owed.source.name}</span>
              <b>{money(owed.amount)}</b>
            </li>
          )}
          {(plan?.items ?? []).map(({ goal, amount }) => (
            <li key={goal.id}>
              <span>{goal.name}</span>
              <b>{money(amount)}</b>
            </li>
          ))}
        </ul>
        <p className="month-assist-note">
          De {(plan?.from ?? owed!.to).name} vers {(plan?.to ?? owed!.source).name}. Pécule l’enregistre ; le virement
          reste à faire à votre banque.
        </p>
        <div className="month-assist-actions">
          <button type="button" className="primary" disabled={busy} onClick={() => onPaydaySavings(plan, owed)}>
            Mettre {money(total)} de côté
          </button>
          <button type="button" className="month-assist-later" onClick={onLater}>
            Plus tard
          </button>
        </div>
      </div>
    </section>
  );
}

function TightCard({
  tight,
  busy,
  onPostpone,
}: {
  tight: Tight;
  busy: boolean;
  onPostpone: (item: Transaction, date: string) => void;
}) {
  const body = useId();
  const title = tight.tone === "negative" ? "Le disponible passe sous zéro" : "Fin de période serrée";
  const [collapsed, toggle] = useCollapsed(
    "tight",
    `${tight.tone}|${tight.until}|${tight.items.map((t) => t.id).join(",")}`,
  );
  const daily = `${money(Math.floor(tight.daily / 100) * 100, false)} par jour d’ici le ${shortDate(tight.until)}`;
  return (
    <section
      className="month-assist-card"
      data-tone={tight.tone}
      data-collapsed={collapsed || undefined}
      aria-labelledby="tight-title"
    >
      <div className="month-assist-heading">
        <span className="month-assist-icon" aria-hidden="true">
          <CalendarClock size={19} />
        </span>
        <div>
          <h2 id="tight-title">{title}</h2>
          <p>
            {collapsed
              ? `${tight.tone === "negative" ? `Il manque ${money(tight.gap)}` : daily} · ${tight.items.length} dépense${tight.items.length > 1 ? "s" : ""} à décaler`
              : `${
                  tight.tone === "negative"
                    ? `Il manque ${money(tight.gap)} d’ici le ${shortDate(tight.until)} pour garder ${money(tight.threshold, false)} par jour.`
                    : `${daily}, sous votre repère de ${money(tight.threshold, false)}.`
                } Une de ces dépenses peut-elle attendre ?`}
          </p>
        </div>
        <FoldButton collapsed={collapsed} title={title} controls={body} onToggle={toggle} />
      </div>
      <div id={body} hidden={collapsed} className="month-assist-body">
        <ul>
          {tight.items.map((t) => (
            <li key={t.id}>
              <span>
                {t.label}
                <small>{shortDate(t.date)}</small>
              </span>
              <b>{money(t.amount, true, true)}</b>
              <button
                type="button"
                className="month-assist-move"
                disabled={busy}
                aria-label={`Décaler ${t.label} au ${shortDate(tight.moveTo)}`}
                onClick={() => onPostpone(t, tight.moveTo)}
              >
                Au {shortDate(tight.moveTo)}
              </button>
            </li>
          ))}
        </ul>
        <p className="month-assist-note">
          Décaler ne change que la prévision dans Pécule. Si un prélèvement doit vraiment attendre, voyez-le avec
          l’organisme concerné.
        </p>
      </div>
    </section>
  );
}

function BridgeCard({
  bridge,
  busy,
  onBridge,
  onPostpone,
}: {
  bridge: SavingsBridge;
  busy: boolean;
  onBridge: () => void;
  onPostpone?: () => void;
}) {
  const first = bridge.options[0];
  const after = bridge.sourceBalance - first.amount;
  return (
    <section className="month-assist-card savings-bridge-card" aria-labelledby="bridge-title">
      <div className="month-assist-heading">
        <span className="month-assist-icon savings-bridge-icon" aria-hidden="true">
          <ArrowUp size={19} />
        </span>
        <div>
          <h2 id="bridge-title">
            Combler avec votre {bridge.source.name.toLowerCase().startsWith("livret") ? "livret" : "épargne"} ?
          </h2>
          <p>
            Le <b>{shortDate(bridge.lowestDate)}</b>
            {bridge.cause ? `, après « ${bridge.cause} »,` : ","} votre {bridge.account.name} passerait à{" "}
            <b className="savings-bridge-negative">{money(bridge.lowest, false)}</b>. Virer{" "}
            <b>{money(first.amount, false)}</b> depuis le {bridge.source.name}{" "}
            {bridge.firstNegative > bridge.by ? `avant le ${shortDate(bridge.firstNegative)}` : "dès aujourd’hui"}{" "}
            suffit à l’éviter.
          </p>
        </div>
      </div>
      <div className="month-assist-body">
        <p className="savings-bridge-preview">
          <span>{bridge.source.name}</span>
          <span>
            {money(bridge.sourceBalance, false)} → <b>{money(after, false)}</b>
          </span>
        </p>
        <div className="month-assist-actions">
          <button type="button" className="primary" disabled={busy} onClick={onBridge}>
            Prévoir ce virement
          </button>
          {onPostpone && (
            <button type="button" className="month-assist-later" onClick={onPostpone}>
              Plutôt décaler des dépenses
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Carte A : du 1er au 7 du mois, le verdict du mois fini, trois chiffres, et le bilan à un toucher. */
function ReviewCard({ review: r, onOpen, onLater }: { review: MonthReview; onOpen: () => void; onLater: () => void }) {
  const tight = r.verdict === "tight";
  const percent = r.comparable && r.previousSpent > 0 ? Math.round((r.difference / r.previousSpent) * 100) : null;
  const headline = r.verdict === "good" && r.saved > 0 ? `${r.title} : ${money(r.saved, false)} mis de côté` : r.title;
  return (
    <section
      className="month-assist-card month-review-card-home"
      data-verdict={r.verdict}
      aria-labelledby="review-title"
    >
      <div className="month-assist-heading">
        <span className="month-assist-icon month-review-home-icon" aria-hidden="true">
          {tight ? <AlertTriangle size={19} /> : <TrendingUp size={19} />}
        </span>
        <div>
          <p className="month-review-home-kicker">Votre mois de {monthName(r.month)}</p>
          <h2 id="review-title">{headline}</h2>
        </div>
      </div>
      <div className="month-assist-body">
        <div className="month-review-home-figures">
          <span>
            <small>Dépensé</small>
            <b>{money(r.spent, false)}</b>
            {percent !== null && (
              <small data-tone={percent <= 0 ? "good" : "warn"}>
                {percent > 0 ? "+" : "−"}
                {Math.abs(percent)} % vs{" "}
                {new Date(`${r.previousMonth}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "short" })}
              </small>
            )}
          </span>
          <span>
            <small>Épargné</small>
            <b>{money(r.saved, false)}</b>
          </span>
          <span>
            <small>Restait</small>
            <b>{money(r.left, false)}</b>
            <small>{r.leftLabel}</small>
          </span>
        </div>
        <div className="month-assist-actions">
          <button type="button" className="primary" onClick={onOpen}>
            Voir le bilan
          </button>
          <button type="button" className="month-assist-later" onClick={onLater}>
            Plus tard
          </button>
        </div>
      </div>
    </section>
  );
}

/** Maquette 8 · « Ça a augmenté » : a fixed debit was paid at a new price. */
function PriceCard({
  change: c,
  busy,
  onUpdate,
  onLater,
  onDismiss,
}: {
  change: PriceChange;
  busy: boolean;
  onUpdate: () => void;
  onLater: () => void;
  onDismiss: () => void;
}) {
  const up = c.yearly > 0;
  const month = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return (
    <section className="month-assist-card price-change-card" data-tone={up ? "up" : "down"} aria-labelledby="price-title">
      <div className="month-assist-heading">
        <span className="month-assist-icon price-change-icon" aria-hidden="true">
          {up ? <TrendingUp size={19} /> : <TrendingDown size={19} />}
        </span>
        <div>
          <h2 id="price-title">
            {c.rule.label} {up ? "a augmenté" : "a baissé"}
          </h2>
          <p className="price-change-when">Prélevé le {shortDate(c.payment.date)}</p>
        </div>
      </div>
      <div className="month-assist-body">
        <div className="month-review-home-figures price-change-figures">
          <span>
            <small>Avant</small>
            <b>{money(-c.from)}</b>
          </span>
          <span>
            <small>Maintenant</small>
            <b>{money(-c.to)}</b>
          </span>
          <span>
            <small>Sur un an</small>
            <b data-tone={up ? "up" : "down"}>
              {up ? "+" : "−"}
              {money(Math.abs(c.yearly), false)}
            </b>
          </span>
        </div>
        <p className="price-change-note">
          {c.since ? `Ce prix tenait depuis ${month(c.since)}. ` : ""}
          {up
            ? "Une hausse après une offre de bienvenue se renégocie souvent en appelant le service client."
            : "Les prochaines dates de cette récurrence peuvent passer au nouveau prix."}
        </p>
        <div className="month-assist-actions">
          <button type="button" className="primary" disabled={busy} onClick={onUpdate}>
            Mettre à jour la récurrence
          </button>
          <button type="button" className="month-assist-later" onClick={onLater}>
            Me le rappeler dans une semaine
          </button>
          <button type="button" className="month-assist-later price-change-dismiss" disabled={busy} onClick={onDismiss}>
            Ce n’est pas le même prélèvement
          </button>
        </div>
      </div>
    </section>
  );
}
