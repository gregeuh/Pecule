"use client";
import { useSyncExternalStore } from "react";
import { shiftDate } from "../lib/budget";

/** « Plus tard » on a price change: hidden for a week, per change, on this device. */
const KEY = "pecule-price-later";
const listeners = new Set<() => void>();
/** Used alone when the browser refuses local storage. */
let here = "{}";
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? here;
  } catch {
    return here;
  }
};
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};
const parse = (raw: string): Record<string, string> => {
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
};

export function usePriceLater(today: string) {
  const until = parse(useSyncExternalStore(subscribe, read, () => "{}"));
  return {
    waits: (key: string) => until[key] >= today,
    wait: (key: string) => {
      // Expired entries are dropped so the list stays small.
      const next = Object.fromEntries(Object.entries(until).filter(([, day]) => day >= today));
      next[key] = shiftDate(today, 7);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        here = JSON.stringify(next);
      }
      listeners.forEach((notify) => notify());
    },
  };
}
