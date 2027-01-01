"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { figuresFrom } from "../lib/open-last";

/**
 * Says the home shows the last known figures while the fresh ones arrive. Nothing appears when they arrive within
 * 400 ms; otherwise the line turns into « À jour », then folds away.
 */
export default function FiguresPill({ since, failed }: { since: string | null; failed: boolean }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (since && !shown) {
      const timer = setTimeout(() => setShown(true), 400);
      return () => clearTimeout(timer);
    }
    if (!since && shown) {
      const timer = setTimeout(() => setShown(false), 1600);
      return () => clearTimeout(timer);
    }
  }, [since, shown]);
  return (
    <div className="figures-pill" role="status" data-open={shown || undefined}>
      <div>
        {shown && (
          <p data-fresh={!since || undefined}>
            {since ? <i aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
            {since ? `${figuresFrom(since)}, ${failed ? "mise à jour impossible" : "mise à jour…"}` : "À jour"}
          </p>
        )}
      </div>
    </div>
  );
}
