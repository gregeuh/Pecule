"use client";
import { useLayoutEffect, useRef } from "react";
import { COUNT_UP_MS, countUpValue } from "../lib/count-up";
import { splitAmount } from "../lib/split-amount";

/**
 * An amount that rolls to its value when it appears or changes (700 ms). The rolling lasts less than a screen
 * reader takes to reach it, and callers that are buttons carry the final value in their label.
 * Hidden amounts and reduced motion show the value at once.
 */
export default function AnimatedAmount({
  cents,
  hidden,
  format,
  split = false,
}: {
  cents: number;
  hidden: boolean;
  format: (cents: number) => string;
  /** Show the cents and the € sign smaller than the euros (« 1 191,42 € »). */
  split?: boolean;
}) {
  const visible = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);
  const frame = useRef(0);
  const write = (element: HTMLSpanElement, text: string) => {
    if (!split) {
      element.textContent = text;
      return;
    }
    const [whole, rest] = splitAmount(text);
    (element.firstChild as HTMLElement).textContent = whole;
    (element.lastChild as HTMLElement).textContent = rest;
  };
  useLayoutEffect(() => {
    const element = visible.current;
    if (!element) return;
    cancelAnimationFrame(frame.current);
    const from = shown.current ?? 0;
    if (hidden || from === cents || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = cents;
      write(element, format(cents));
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const progress = (now - start) / COUNT_UP_MS;
      const value = countUpValue(from, cents, progress);
      shown.current = value;
      write(element, format(value));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };
    write(element, format(from));
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- write only depends on split, which never changes
  }, [cents, hidden, format]);
  if (split) {
    const [whole, rest] = splitAmount(format(cents));
    return (
      <span ref={visible} className="animated-amount" data-split="">
        <span>{whole}</span>
        <span className="amount-rest">{rest}</span>
      </span>
    );
  }
  return (
    <span ref={visible} className="animated-amount">
      {format(cents)}
    </span>
  );
}

