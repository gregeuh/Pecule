"use client";
import { useCallback } from "react";
import { money, parseDate, shortDate } from "../lib/budget";
import { piggyMood } from "../lib/piggy";
import { daysLeftLabel, payPeriod } from "../lib/pay-period";
import AnimatedAmount from "./animated-amount";
import Piggy from "./piggy";

/** Top of the home: what is left to spend, with the piggy bank. Opens the explanation of the calculation. */
export default function HomeHero({
  recent = null,
  available,
  daily,
  until,
  untilPayday,
  today,
  nextPayday,
  tone,
  hidden,
  savedCents,
  budgetKey,
  onOpen,
  pausedFor,
}: {
  available: number;
  daily: number;
  until: string;
  untilPayday: boolean;
  today: string;
  /** The next pay date when the calculation runs until the pay, else null (end of the month). */
  nextPayday: string | null;
  tone: "comfort" | "attention" | "negative" | null;
  hidden: boolean;
  savedCents: number;
  budgetKey: string;
  onOpen: () => void;
  /** « 3 semaines » when nothing was recorded for that long: the figure needs checking. */
  pausedFor?: string;
  /** Amount of the operation just captured, shown for a few seconds instead of the daily figure. */
  recent?: number | null;
}) {
  const format = useCallback((cents: number) => (hidden ? "•••• €" : money(cents)), [hidden]);
  const label = untilPayday
    ? "Ce qu’il vous reste jusqu’à la paie"
    : `Ce qu’il vous reste jusqu’au ${shortDate(until)}`;
  const perDay = hidden ? "•••• €" : money(Math.floor(daily / 100) * 100, false);
  const period = payPeriod(today, untilPayday ? nextPayday : null);
  // « lundi 30 » this month, « jeudi 31 décembre » when it falls in the next one.
  const endDay = parseDate(period.end).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    ...(period.end.slice(0, 7) === today.slice(0, 7) ? {} : { month: "long" }),
  });
  const periodLeft = `${untilPayday ? "Paie" : "Fin du mois"} ${endDay}`;
  const periodRight = daysLeftLabel(period.daysLeft);
  const state = tone === "negative" ? "négatif" : tone === "attention" ? "attention" : tone ? "tout va bien" : "";
  return (
    <button
      type="button"
      className="home-hero glass"
      data-tone={tone ?? undefined}
      onClick={onOpen}
      aria-label={`${label} : ${format(available)}, ${perDay} par jour${state && !pausedFor ? `, ${state}` : ""}. ${pausedFor ? `À vérifier : rien de noté depuis ${pausedFor}. ` : ""}${periodLeft}, ${periodRight}. Comprendre le calcul`}
    >
      <span className="home-hero-text">
        <span className="home-hero-label">{label}</span>
        <strong className="home-hero-amount" data-long={format(available).length >= 12}>
          <AnimatedAmount cents={available} hidden={hidden} format={format} split />
        </strong>
        {/* Where today sits between the last pay and the next one (or the 1st and the end of the month). */}
        <span className="home-hero-period" aria-hidden="true">
          <span className="home-hero-track">
            <span style={{ width: `${Math.round(period.progress * 100)}%` }} />
          </span>
          <span className="home-hero-period-text">
            <span>{periodLeft}</span>
            <b>{periodRight}</b>
          </span>
        </span>
        {recent !== null && !hidden ? (
          <span className="home-hero-pill home-hero-recent" key={recent}>
            {money(recent, true, true)} à l’instant · {perDay} par jour
          </span>
        ) : pausedFor ? (
          <span className="home-hero-pill home-hero-paused">À vérifier : rien de noté depuis {pausedFor}</span>
        ) : (
          <span className="home-hero-pill">
            {perDay} par jour{state ? ` · ${state}` : ""}
          </span>
        )}
      </span>
      <Piggy mood={piggyMood(tone)} savedCents={savedCents} budgetKey={budgetKey} hidden={hidden} />
    </button>
  );
}
