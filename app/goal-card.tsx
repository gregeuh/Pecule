"use client";
import { Plus } from "lucide-react";
import type { Goal } from "../lib/budget";
import { goalProgress } from "../lib/budget-presentation";
import { goalForecast } from "../lib/goal-forecast";
import { walletColor } from "../lib/wallet-presentation";

/**
 * One goal as a card (maquette 7): a ring with its percentage, the name, how much is saved, and one sentence
 * saying when it will be ready (or how late it runs). `onGive` adds « Mettre de côté ».
 */
export default function GoalCard({
  goal: g,
  today,
  hidden,
  m,
  onOpen,
  onGive,
}: {
  goal: Goal;
  today: string;
  hidden: boolean;
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  onOpen: () => void;
  onGive?: () => void;
}) {
  const { share, percent } = goalProgress(g.saved, g.target);
  const forecast = goalForecast(g, today);
  const circle = 2 * Math.PI * 27;
  return (
    <li className="goal-card goal-row goal-tile">
      <div className="goal-tile-top">
        <svg className="goal-tile-ring" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="none" strokeWidth="7" className="goal-tile-track" />
          {g.target > 0 && (
            <circle
              cx="32"
              cy="32"
              r="27"
              fill="none"
              strokeWidth="7"
              strokeLinecap="round"
              stroke={walletColor(g.color)}
              strokeDasharray={`${(hidden ? 0 : share / 100) * circle} ${circle}`}
              transform="rotate(-90 32 32)"
            />
          )}
          <text x="32" y="37" textAnchor="middle">
            {hidden || g.target <= 0 ? "•" : `${percent} %`}
          </text>
        </svg>
        {onGive && (
          <button
            type="button"
            className="secondary compact goal-row-give"
            aria-label={`Mettre de côté pour ${g.name}`}
            onClick={onGive}
          >
            <Plus size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <button type="button" className="goal-row-open" aria-haspopup="dialog" onClick={onOpen}>
        <strong>{g.name}</strong>
        <small>{g.target > 0 ? `${m(g.saved, false)} sur ${m(g.target, false)}` : m(g.saved, false)}</small>
        <span className="goal-forecast" data-tone={forecast.tone}>
          {hidden ? "Montants masqués" : forecast.text}
        </span>
      </button>
    </li>
  );
}
