import { daysBetween, dateISO } from "./budget.ts";

/** « Ouvrir avec mes derniers chiffres »: on unless this device said no. */
const KEY = "pecule-open-last";
export function opensWithLast() {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return false;
  }
}
export function setOpensWithLast(on: boolean) {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "0");
  } catch {}
}

/** « Chiffres d’hier à 21 h 40 »: when the figures on screen were last confirmed by the server. */
export function figuresFrom(savedAt: string, now = new Date()) {
  const at = new Date(savedAt);
  const time = `${at.getHours()} h ${String(at.getMinutes()).padStart(2, "0")}`;
  const days = daysBetween(dateISO(at), dateISO(now));
  if (days <= 0) return `Chiffres de ${time}`;
  if (days === 1) return `Chiffres d’hier à ${time}`;
  return `Chiffres du ${at.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} à ${time}`;
}
